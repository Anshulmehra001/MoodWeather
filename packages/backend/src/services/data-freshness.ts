import { WeatherData, MusicData } from 'shared'
import { logger } from '../utils/logger.js'

export interface DataFreshnessConfig {
  maxAgeMinutes: number
  refreshIntervalMinutes: number
}

export interface DataWithTimestamp {
  data: WeatherData | MusicData
  lastUpdated: Date
}

export interface FreshnessStatus {
  isStale: boolean
  ageMinutes: number
  needsRefresh: boolean
}

export class DataFreshnessManager {
  private config: DataFreshnessConfig
  private dataCache = new Map<string, DataWithTimestamp>()
  private refreshCallbacks = new Map<string, () => Promise<WeatherData | MusicData | null>>()

  constructor(config: DataFreshnessConfig = { maxAgeMinutes: 30, refreshIntervalMinutes: 15 }) {
    this.config = config
  }

  /**
   * Register a data source with its refresh callback
   */
  registerDataSource(
    key: string,
    refreshCallback: () => Promise<WeatherData | MusicData | null>
  ): void {
    this.refreshCallbacks.set(key, refreshCallback)
  }

  /**
   * Store data with current timestamp
   */
  storeData(key: string, data: WeatherData | MusicData): void {
    this.dataCache.set(key, {
      data,
      lastUpdated: new Date(),
    })
  }

  /**
   * Get data freshness status
   */
  getFreshnessStatus(key: string): FreshnessStatus {
    const cachedData = this.dataCache.get(key)

    if (!cachedData) {
      return {
        isStale: true,
        ageMinutes: Infinity,
        needsRefresh: true,
      }
    }

    const now = new Date()
    const ageMs = now.getTime() - cachedData.lastUpdated.getTime()
    const ageMinutes = ageMs / (1000 * 60)

    return {
      isStale: ageMinutes > this.config.maxAgeMinutes,
      ageMinutes,
      needsRefresh: ageMinutes > this.config.refreshIntervalMinutes,
    }
  }

  /**
   * Get data, refreshing if stale
   */
  async getData(key: string): Promise<WeatherData | MusicData | null> {
    const freshnessStatus = this.getFreshnessStatus(key)

    // If data is stale or needs refresh, try to refresh it
    if (freshnessStatus.needsRefresh) {
      const refreshCallback = this.refreshCallbacks.get(key)
      if (refreshCallback) {
        try {
          const freshData = await refreshCallback()
          if (freshData) {
            this.storeData(key, freshData)
            logger.info(`Refreshed data for key: ${key}`)
            return freshData
          }
        } catch (error) {
          logger.error(`Failed to refresh data for key: ${key}`, error)
          // Fall back to cached data if refresh fails
        }
      }
    }

    // Return cached data if available
    const cachedData = this.dataCache.get(key)
    return cachedData ? cachedData.data : null
  }

  /**
   * Force refresh data for a specific key
   */
  async forceRefresh(key: string): Promise<WeatherData | MusicData | null> {
    const refreshCallback = this.refreshCallbacks.get(key)
    if (!refreshCallback) {
      throw new Error(`No refresh callback registered for key: ${key}`)
    }

    try {
      const freshData = await refreshCallback()
      if (freshData) {
        this.storeData(key, freshData)
        logger.info(`Force refreshed data for key: ${key}`)
      }
      return freshData
    } catch (error) {
      logger.error(`Failed to force refresh data for key: ${key}`, error)
      throw error
    }
  }

  /**
   * Get all stale data keys
   */
  getStaleDataKeys(): string[] {
    const staleKeys: string[] = []

    for (const [key] of this.dataCache) {
      const status = this.getFreshnessStatus(key)
      if (status.isStale) {
        staleKeys.push(key)
      }
    }

    return staleKeys
  }

  /**
   * Refresh all stale data
   */
  async refreshStaleData(): Promise<void> {
    const staleKeys = this.getStaleDataKeys()

    const refreshPromises = staleKeys.map(async (key) => {
      try {
        await this.forceRefresh(key)
      } catch (error) {
        logger.error(`Failed to refresh stale data for key: ${key}`, error)
      }
    })

    await Promise.allSettled(refreshPromises)
  }

  /**
   * Clear all cached data
   */
  clearCache(): void {
    this.dataCache.clear()
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): {
    totalEntries: number
    staleEntries: number
    freshEntries: number
    averageAgeMinutes: number
  } {
    const now = new Date()
    let totalAge = 0
    let staleCount = 0
    let freshCount = 0

    for (const [key, cachedData] of this.dataCache) {
      const ageMs = now.getTime() - cachedData.lastUpdated.getTime()
      const ageMinutes = ageMs / (1000 * 60)
      totalAge += ageMinutes

      if (ageMinutes > this.config.maxAgeMinutes) {
        staleCount++
      } else {
        freshCount++
      }
    }

    return {
      totalEntries: this.dataCache.size,
      staleEntries: staleCount,
      freshEntries: freshCount,
      averageAgeMinutes: this.dataCache.size > 0 ? totalAge / this.dataCache.size : 0,
    }
  }
}
