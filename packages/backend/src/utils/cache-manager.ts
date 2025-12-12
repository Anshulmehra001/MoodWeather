import Redis from 'ioredis'
import { productionLogger, performanceMonitor } from './production-logger'

// Cache configuration
interface CacheConfig {
  defaultTTL: number
  keyPrefix: string
  maxRetries: number
  retryDelayOnFailover: number
}

class CacheManager {
  private redis: Redis | null = null
  private config: CacheConfig
  private fallbackCache: Map<string, { value: any; expires: number }> = new Map()

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = {
      defaultTTL: parseInt(process.env.CACHE_TTL || '300'),
      keyPrefix: 'moodweather:',
      maxRetries: 3,
      retryDelayOnFailover: 100,
      ...config,
    }

    this.initializeRedis()
  }

  private initializeRedis() {
    try {
      const redisUrl = process.env.REDIS_URL
      if (redisUrl) {
        this.redis = new Redis(redisUrl, {
          maxRetriesPerRequest: this.config.maxRetries,
          retryDelayOnFailover: this.config.retryDelayOnFailover,
          lazyConnect: true,
        })

        this.redis.on('connect', () => {
          productionLogger.info('Redis connected successfully')
        })

        this.redis.on('error', (error) => {
          productionLogger.error('Redis connection error', { error: error.message })
        })

        this.redis.on('close', () => {
          productionLogger.warn('Redis connection closed')
        })
      } else {
        productionLogger.warn('No Redis URL provided, using in-memory fallback cache')
      }
    } catch (error) {
      productionLogger.error('Failed to initialize Redis', { error })
    }
  }

  private getKey(key: string): string {
    return `${this.config.keyPrefix}${key}`
  }

  async get<T>(key: string): Promise<T | null> {
    const fullKey = this.getKey(key)

    try {
      if (this.redis) {
        const value = await this.redis.get(fullKey)
        const hit = value !== null
        performanceMonitor.trackCacheHit(key, hit)

        return value ? JSON.parse(value) : null
      } else {
        // Fallback to in-memory cache
        const cached = this.fallbackCache.get(fullKey)
        if (cached && cached.expires > Date.now()) {
          performanceMonitor.trackCacheHit(key, true)
          return cached.value
        } else {
          this.fallbackCache.delete(fullKey)
          performanceMonitor.trackCacheHit(key, false)
          return null
        }
      }
    } catch (error) {
      productionLogger.error('Cache get error', { key, error })
      return null
    }
  }

  async set<T>(key: string, value: T, ttl?: number): Promise<boolean> {
    const fullKey = this.getKey(key)
    const cacheTTL = ttl || this.config.defaultTTL

    try {
      if (this.redis) {
        await this.redis.setex(fullKey, cacheTTL, JSON.stringify(value))
        return true
      } else {
        // Fallback to in-memory cache
        this.fallbackCache.set(fullKey, {
          value,
          expires: Date.now() + cacheTTL * 1000,
        })
        return true
      }
    } catch (error) {
      productionLogger.error('Cache set error', { key, error })
      return false
    }
  }

  async del(key: string): Promise<boolean> {
    const fullKey = this.getKey(key)

    try {
      if (this.redis) {
        await this.redis.del(fullKey)
        return true
      } else {
        this.fallbackCache.delete(fullKey)
        return true
      }
    } catch (error) {
      productionLogger.error('Cache delete error', { key, error })
      return false
    }
  }

  async exists(key: string): Promise<boolean> {
    const fullKey = this.getKey(key)

    try {
      if (this.redis) {
        const result = await this.redis.exists(fullKey)
        return result === 1
      } else {
        const cached = this.fallbackCache.get(fullKey)
        return cached !== undefined && cached.expires > Date.now()
      }
    } catch (error) {
      productionLogger.error('Cache exists error', { key, error })
      return false
    }
  }

  async flush(): Promise<boolean> {
    try {
      if (this.redis) {
        await this.redis.flushdb()
        return true
      } else {
        this.fallbackCache.clear()
        return true
      }
    } catch (error) {
      productionLogger.error('Cache flush error', { error })
      return false
    }
  }

  // Cache with automatic refresh
  async getOrSet<T>(key: string, fetcher: () => Promise<T>, ttl?: number): Promise<T> {
    const cached = await this.get<T>(key)

    if (cached !== null) {
      return cached
    }

    const value = await fetcher()
    await this.set(key, value, ttl)
    return value
  }

  // Batch operations
  async mget<T>(keys: string[]): Promise<(T | null)[]> {
    const fullKeys = keys.map((key) => this.getKey(key))

    try {
      if (this.redis) {
        const values = await this.redis.mget(...fullKeys)
        return values.map((value) => (value ? JSON.parse(value) : null))
      } else {
        return fullKeys.map((fullKey) => {
          const cached = this.fallbackCache.get(fullKey)
          if (cached && cached.expires > Date.now()) {
            return cached.value
          }
          return null
        })
      }
    } catch (error) {
      productionLogger.error('Cache mget error', { keys, error })
      return keys.map(() => null)
    }
  }

  async mset<T>(keyValuePairs: Array<[string, T]>, ttl?: number): Promise<boolean> {
    const cacheTTL = ttl || this.config.defaultTTL

    try {
      if (this.redis) {
        const pipeline = this.redis.pipeline()
        keyValuePairs.forEach(([key, value]) => {
          const fullKey = this.getKey(key)
          pipeline.setex(fullKey, cacheTTL, JSON.stringify(value))
        })
        await pipeline.exec()
        return true
      } else {
        const expires = Date.now() + cacheTTL * 1000
        keyValuePairs.forEach(([key, value]) => {
          const fullKey = this.getKey(key)
          this.fallbackCache.set(fullKey, { value, expires })
        })
        return true
      }
    } catch (error) {
      productionLogger.error('Cache mset error', { error })
      return false
    }
  }

  // Cleanup expired entries from fallback cache
  private cleanupFallbackCache() {
    const now = Date.now()
    for (const [key, cached] of this.fallbackCache.entries()) {
      if (cached.expires <= now) {
        this.fallbackCache.delete(key)
      }
    }
  }

  // Start periodic cleanup
  startCleanup() {
    setInterval(() => {
      this.cleanupFallbackCache()
    }, 60000) // Cleanup every minute
  }

  async disconnect() {
    if (this.redis) {
      await this.redis.disconnect()
    }
  }
}

export const cacheManager = new CacheManager()

// Cache key generators
export const CacheKeys = {
  weatherData: (cityId: string) => `weather:${cityId}`,
  musicData: (region: string) => `music:${region}`,
  correlation: (cityId: string, timeWindow: string) => `correlation:${cityId}:${timeWindow}`,
  historicalData: (type: string, dateRange: string) => `historical:${type}:${dateRange}`,
  insights: (cityId: string) => `insights:${cityId}`,
  systemHealth: () => 'system:health',
}
