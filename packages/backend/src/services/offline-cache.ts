import { createClient, RedisClientType } from 'redis'
import { logger } from '../utils/logger.js'
import { WeatherRecord } from '../../../shared/src/types/weather.js'
import { MusicRecord } from '../../../shared/src/types/music.js'
import { CorrelationRecord } from '../../../shared/src/types/correlation.js'

export interface CacheEntry<T> {
  data: T
  timestamp: Date
  expiresAt: Date
  version: string
}

export interface OfflineCacheOptions {
  redisUrl?: string
  defaultTtl: number // Time to live in seconds
  maxMemoryEntries: number
  enablePersistence: boolean
}

export class OfflineCache {
  private redisClient: RedisClientType | null = null
  private memoryCache = new Map<string, CacheEntry<any>>()
  private readonly options: OfflineCacheOptions
  private readonly version = '1.0.0'

  constructor(options: OfflineCacheOptions) {
    this.options = options

    if (options.redisUrl) {
      this.initializeRedis(options.redisUrl)
    }

    // Clean up expired memory cache entries periodically
    setInterval(() => this.cleanupMemoryCache(), 60000) // Every minute
  }

  private async initializeRedis(redisUrl: string): Promise<void> {
    try {
      this.redisClient = createClient({ url: redisUrl })

      this.redisClient.on('error', (error) => {
        logger.error('Redis client error:', error)
        this.redisClient = null
      })

      this.redisClient.on('connect', () => {
        logger.info('Redis client connected for offline cache')
      })

      this.redisClient.on('disconnect', () => {
        logger.warn('Redis client disconnected - falling back to memory cache')
      })

      await this.redisClient.connect()
    } catch (error) {
      logger.error('Failed to initialize Redis for offline cache:', error)
      this.redisClient = null
    }
  }

  private generateKey(type: string, identifier: string): string {
    return `offline:${type}:${identifier}`
  }

  private createCacheEntry<T>(data: T, ttlSeconds?: number): CacheEntry<T> {
    const now = new Date()
    const ttl = ttlSeconds || this.options.defaultTtl

    return {
      data,
      timestamp: now,
      expiresAt: new Date(now.getTime() + ttl * 1000),
      version: this.version,
    }
  }

  private isExpired(entry: CacheEntry<any>): boolean {
    return new Date() > entry.expiresAt
  }

  private cleanupMemoryCache(): void {
    const now = new Date()
    let removedCount = 0

    for (const [key, entry] of this.memoryCache) {
      if (now > entry.expiresAt) {
        this.memoryCache.delete(key)
        removedCount++
      }
    }

    // If memory cache is too large, remove oldest entries
    if (this.memoryCache.size > this.options.maxMemoryEntries) {
      const entries = Array.from(this.memoryCache.entries())
      entries.sort((a, b) => a[1].timestamp.getTime() - b[1].timestamp.getTime())

      const toRemove = entries.slice(0, this.memoryCache.size - this.options.maxMemoryEntries)
      toRemove.forEach(([key]) => {
        this.memoryCache.delete(key)
        removedCount++
      })
    }

    if (removedCount > 0) {
      logger.debug(`Cleaned up ${removedCount} expired cache entries`)
    }
  }

  async set<T>(type: string, identifier: string, data: T, ttlSeconds?: number): Promise<void> {
    const key = this.generateKey(type, identifier)
    const entry = this.createCacheEntry(data, ttlSeconds)

    try {
      // Try Redis first
      if (this.redisClient?.isReady) {
        await this.redisClient.setEx(
          key,
          ttlSeconds || this.options.defaultTtl,
          JSON.stringify(entry)
        )
        logger.debug(`Cached ${type}:${identifier} in Redis`)
        return
      }
    } catch (error) {
      logger.warn(`Failed to cache ${type}:${identifier} in Redis:`, error)
    }

    // Fallback to memory cache
    this.memoryCache.set(key, entry)
    logger.debug(`Cached ${type}:${identifier} in memory`)
  }

  async get<T>(type: string, identifier: string): Promise<T | null> {
    const key = this.generateKey(type, identifier)

    try {
      // Try Redis first
      if (this.redisClient?.isReady) {
        const cached = await this.redisClient.get(key)
        if (cached) {
          const entry: CacheEntry<T> = JSON.parse(cached)
          entry.timestamp = new Date(entry.timestamp)
          entry.expiresAt = new Date(entry.expiresAt)

          if (!this.isExpired(entry)) {
            logger.debug(`Cache hit for ${type}:${identifier} from Redis`)
            return entry.data
          } else {
            // Remove expired entry
            await this.redisClient.del(key)
          }
        }
      }
    } catch (error) {
      logger.warn(`Failed to get ${type}:${identifier} from Redis:`, error)
    }

    // Try memory cache
    const memoryEntry = this.memoryCache.get(key)
    if (memoryEntry) {
      if (!this.isExpired(memoryEntry)) {
        logger.debug(`Cache hit for ${type}:${identifier} from memory`)
        return memoryEntry.data
      } else {
        this.memoryCache.delete(key)
      }
    }

    logger.debug(`Cache miss for ${type}:${identifier}`)
    return null
  }

  async delete(type: string, identifier: string): Promise<void> {
    const key = this.generateKey(type, identifier)

    try {
      if (this.redisClient?.isReady) {
        await this.redisClient.del(key)
      }
    } catch (error) {
      logger.warn(`Failed to delete ${type}:${identifier} from Redis:`, error)
    }

    this.memoryCache.delete(key)
    logger.debug(`Deleted cache entry ${type}:${identifier}`)
  }

  async clear(type?: string): Promise<void> {
    try {
      if (this.redisClient?.isReady) {
        if (type) {
          const pattern = this.generateKey(type, '*')
          const keys = await this.redisClient.keys(pattern)
          if (keys.length > 0) {
            await this.redisClient.del(keys)
          }
        } else {
          await this.redisClient.flushAll()
        }
      }
    } catch (error) {
      logger.warn('Failed to clear Redis cache:', error)
    }

    // Clear memory cache
    if (type) {
      const prefix = this.generateKey(type, '')
      for (const key of this.memoryCache.keys()) {
        if (key.startsWith(prefix)) {
          this.memoryCache.delete(key)
        }
      }
    } else {
      this.memoryCache.clear()
    }

    logger.info(`Cleared cache${type ? ` for type: ${type}` : ''}`)
  }

  async getStats(): Promise<{
    memoryEntries: number
    redisConnected: boolean
    totalSize: number
  }> {
    const memoryEntries = this.memoryCache.size
    const redisConnected = this.redisClient?.isReady || false

    // Estimate memory usage
    let totalSize = 0
    for (const entry of this.memoryCache.values()) {
      totalSize += JSON.stringify(entry).length
    }

    return {
      memoryEntries,
      redisConnected,
      totalSize,
    }
  }

  // Specialized methods for different data types
  async cacheWeatherData(
    cityId: string,
    data: WeatherRecord[],
    ttlSeconds?: number
  ): Promise<void> {
    await this.set('weather', cityId, data, ttlSeconds)
  }

  async getCachedWeatherData(cityId: string): Promise<WeatherRecord[] | null> {
    return this.get<WeatherRecord[]>('weather', cityId)
  }

  async cacheMusicData(region: string, data: MusicRecord[], ttlSeconds?: number): Promise<void> {
    await this.set('music', region, data, ttlSeconds)
  }

  async getCachedMusicData(region: string): Promise<MusicRecord[] | null> {
    return this.get<MusicRecord[]>('music', region)
  }

  async cacheCorrelationData(
    key: string,
    data: CorrelationRecord[],
    ttlSeconds?: number
  ): Promise<void> {
    await this.set('correlations', key, data, ttlSeconds)
  }

  async getCachedCorrelationData(key: string): Promise<CorrelationRecord[] | null> {
    return this.get<CorrelationRecord[]>('correlations', key)
  }

  // Cache system state for offline mode
  async cacheSystemState(state: any, ttlSeconds?: number): Promise<void> {
    await this.set('system', 'state', state, ttlSeconds)
  }

  async getCachedSystemState(): Promise<any | null> {
    return this.get('system', 'state')
  }

  async disconnect(): Promise<void> {
    if (this.redisClient) {
      await this.redisClient.disconnect()
      logger.info('Offline cache Redis client disconnected')
    }
  }
}
