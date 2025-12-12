import { MusicService } from './music-service.js'
import { MusicData, MusicRecord } from '../../../shared/src/types/music.js'
import { logger } from '../utils/logger.js'
import cron from 'node-cron'

export class MusicManager {
  private static instance: MusicManager | null = null
  private musicService: MusicService
  private refreshInterval: NodeJS.Timeout | null = null
  private cronJob: cron.ScheduledTask | null = null
  private isInitialized = false

  // Regions to monitor for music trends
  private readonly MONITORED_REGIONS = [
    'global',
    'us',
    'uk',
    'de',
    'fr',
    'es',
    'it',
    'br',
    'mx',
    'ca',
    'au',
    'jp',
    'kr',
    'in',
  ]

  private constructor() {
    this.musicService = new MusicService()
  }

  static getInstance(): MusicManager {
    if (!MusicManager.instance) {
      MusicManager.instance = new MusicManager()
    }
    return MusicManager.instance
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) {
      logger.info('Music manager already initialized')
      return
    }

    try {
      logger.info('Initializing Music Manager...')

      // Initial data fetch for all regions
      await this.refreshAllMusicData()

      // Set up automatic refresh every 30 minutes
      this.setupAutoRefresh()

      this.isInitialized = true
      logger.info('Music Manager initialized successfully')
    } catch (error) {
      logger.error('Failed to initialize Music Manager:', error)
      throw error
    }
  }

  private setupAutoRefresh(): void {
    // Clear existing interval if any
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval)
    }

    if (this.cronJob) {
      this.cronJob.stop()
    }

    // Set up cron job to refresh every 30 minutes
    this.cronJob = cron.schedule('*/30 * * * *', async () => {
      logger.info('Auto-refreshing music data...')
      try {
        await this.refreshAllMusicData()
        logger.info('Auto-refresh completed successfully')
      } catch (error) {
        logger.error('Auto-refresh failed:', error)
      }
    })

    logger.info('Music data auto-refresh scheduled for every 30 minutes')
  }

  private async refreshAllMusicData(): Promise<void> {
    const refreshPromises = this.MONITORED_REGIONS.map(async (region) => {
      try {
        await this.musicService.fetchMusicTrendsByRegion(region)
        logger.debug(`Music data refreshed for region: ${region}`)
      } catch (error) {
        logger.warn(`Failed to refresh music data for region ${region}:`, error)
      }
    })

    await Promise.allSettled(refreshPromises)
  }

  async getMusicDataByRegion(region: string): Promise<MusicData> {
    if (!this.isInitialized) {
      throw new Error('Music manager not initialized')
    }

    return this.musicService.fetchMusicTrendsByRegion(region)
  }

  async createMusicRecord(region: string): Promise<MusicRecord> {
    if (!this.isInitialized) {
      throw new Error('Music manager not initialized')
    }

    return this.musicService.createMusicRecord(region)
  }

  async getAllRegionsMusicData(): Promise<Record<string, MusicData>> {
    if (!this.isInitialized) {
      throw new Error('Music manager not initialized')
    }

    const results: Record<string, MusicData> = {}

    const fetchPromises = this.MONITORED_REGIONS.map(async (region) => {
      try {
        const data = await this.musicService.fetchMusicTrendsByRegion(region)
        results[region] = data
      } catch (error) {
        logger.warn(`Failed to fetch music data for region ${region}:`, error)
      }
    })

    await Promise.allSettled(fetchPromises)
    return results
  }

  getMonitoredRegions(): string[] {
    return [...this.MONITORED_REGIONS]
  }

  getCacheStats(): { size: number } {
    return {
      size: this.musicService.getCacheSize(),
    }
  }

  clearCache(): void {
    this.musicService.clearCache()
    logger.info('Music manager cache cleared')
  }

  async shutdown(): Promise<void> {
    logger.info('Shutting down Music Manager...')

    if (this.refreshInterval) {
      clearInterval(this.refreshInterval)
      this.refreshInterval = null
    }

    if (this.cronJob) {
      this.cronJob.stop()
      this.cronJob = null
    }

    this.isInitialized = false
    logger.info('Music Manager shut down successfully')
  }
}
