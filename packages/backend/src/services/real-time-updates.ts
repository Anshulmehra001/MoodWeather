import { Server as SocketIOServer } from 'socket.io'
import { DataFreshnessManager } from './data-freshness.js'
import { PerformanceOptimizer } from './performance-optimizer.js'
import { getWeatherManager } from './weather-manager.js'
import { MusicManager } from './music-manager.js'
import { CorrelationAnalysisEngine } from './correlation-engine.js'
import { logger } from '../utils/logger.js'
import { weatherRecordsToData, musicDataMapToArray } from '../utils/data-adapters.js'

export interface RealTimeConfig {
  refreshIntervalMs: number
  maxDataAge: number
  enableProgressiveLoading: boolean
  compressionEnabled: boolean
}

export interface DataFreshnessIndicator {
  type: 'weather' | 'music' | 'correlations'
  lastUpdated: Date
  isStale: boolean
  ageMinutes: number
  status: 'fresh' | 'stale' | 'updating' | 'error'
}

export class RealTimeUpdateService {
  private io: SocketIOServer
  private config: RealTimeConfig
  private freshnessManager: DataFreshnessManager
  private performanceOptimizer: PerformanceOptimizer
  private correlationEngine: CorrelationAnalysisEngine
  private updateIntervals = new Map<string, NodeJS.Timeout>()
  private isUpdating = new Set<string>()

  constructor(
    io: SocketIOServer,
    config: RealTimeConfig = {
      refreshIntervalMs: 30 * 60 * 1000, // 30 minutes
      maxDataAge: 30,
      enableProgressiveLoading: true,
      compressionEnabled: true,
    }
  ) {
    this.io = io
    this.config = config
    this.freshnessManager = new DataFreshnessManager({
      maxAgeMinutes: config.maxDataAge,
      refreshIntervalMinutes: config.maxDataAge / 2,
    })
    this.performanceOptimizer = new PerformanceOptimizer({
      maxConcurrentRequests: 10,
      requestTimeoutMs: 30000,
      progressiveLoadingThreshold: 100,
      compressionEnabled: config.compressionEnabled,
    })
    this.correlationEngine = new CorrelationAnalysisEngine()

    this.setupDataSources()
    this.startAutomaticRefresh()
  }

  /**
   * Set up WebSocket connections for live data streaming
   */
  setupWebSocketConnections(): void {
    this.io.on('connection', (socket) => {
      logger.info(`Real-time client connected: ${socket.id}`)

      // Send current data freshness status
      socket.emit('data-freshness', this.getDataFreshnessIndicators())

      // Handle subscription to real-time updates
      socket.on('subscribe-realtime', async (data: { types: string[] }) => {
        try {
          for (const type of data.types) {
            await this.subscribeToUpdates(socket.id, type)
          }
          socket.emit('subscription-confirmed', { types: data.types })
        } catch (error) {
          logger.error(`Failed to subscribe client ${socket.id} to real-time updates:`, error)
          socket.emit('subscription-error', { error: 'Failed to subscribe to updates' })
        }
      })

      // Handle manual refresh requests
      socket.on('request-refresh', async (data: { type: string }) => {
        try {
          await this.forceRefresh(data.type)
          socket.emit('refresh-completed', { type: data.type })
        } catch (error) {
          logger.error(`Failed to refresh ${data.type} for client ${socket.id}:`, error)
          socket.emit('refresh-error', { type: data.type, error: 'Refresh failed' })
        }
      })

      // Handle disconnection
      socket.on('disconnect', () => {
        logger.info(`Real-time client disconnected: ${socket.id}`)
        this.unsubscribeFromUpdates(socket.id)
      })
    })
  }

  /**
   * Implement automatic data refresh based on data age
   */
  private startAutomaticRefresh(): void {
    const refreshInterval = setInterval(async () => {
      try {
        await this.checkAndRefreshStaleData()
      } catch (error) {
        logger.error('Error during automatic refresh:', error)
      }
    }, this.config.refreshIntervalMs)

    this.updateIntervals.set('automatic-refresh', refreshInterval)
  }

  /**
   * Check for stale data and refresh automatically
   */
  private async checkAndRefreshStaleData(): Promise<void> {
    const staleKeys = this.freshnessManager.getStaleDataKeys()

    if (staleKeys.length > 0) {
      logger.info(`Found ${staleKeys.length} stale data sources, refreshing...`)

      // Use progressive loading for slow connections
      if (this.config.enableProgressiveLoading) {
        const refreshTasks = staleKeys.map((key) => () => this.refreshDataSource(key))
        await this.performanceOptimizer.progressiveLoad(refreshTasks, (result, index) => {
          logger.debug(`Refreshed data source: ${staleKeys[index]}`)
        })
      } else {
        // Refresh all at once for fast connections
        await Promise.allSettled(staleKeys.map((key) => this.refreshDataSource(key)))
      }

      // Broadcast freshness updates
      this.broadcastDataFreshnessUpdate()
    }
  }

  /**
   * Force refresh of specific data type
   */
  async forceRefresh(dataType: string): Promise<void> {
    if (this.isUpdating.has(dataType)) {
      logger.warn(`Already updating ${dataType}, skipping duplicate refresh`)
      return
    }

    this.isUpdating.add(dataType)

    try {
      await this.refreshDataSource(dataType)
      this.broadcastDataUpdate(dataType)
      this.broadcastDataFreshnessUpdate()
    } finally {
      this.isUpdating.delete(dataType)
    }
  }

  /**
   * Get current data freshness indicators
   */
  getDataFreshnessIndicators(): DataFreshnessIndicator[] {
    const indicators: DataFreshnessIndicator[] = []
    const dataTypes = ['weather', 'music', 'correlations']

    for (const type of dataTypes) {
      const status = this.freshnessManager.getFreshnessStatus(type)
      indicators.push({
        type: type as 'weather' | 'music' | 'correlations',
        lastUpdated: new Date(Date.now() - status.ageMinutes * 60 * 1000),
        isStale: status.isStale,
        ageMinutes: status.ageMinutes,
        status: this.isUpdating.has(type) ? 'updating' : status.isStale ? 'stale' : 'fresh',
      })
    }

    return indicators
  }

  /**
   * Implement progressive loading for slow connections
   */
  async loadDataProgressively<T>(
    dataLoaders: Array<() => Promise<T>>,
    onProgress?: (loaded: number, total: number) => void
  ): Promise<T[]> {
    return this.performanceOptimizer.progressiveLoad(dataLoaders, (chunk, index) => {
      if (onProgress) {
        onProgress(index + 1, dataLoaders.length)
      }
    })
  }

  /**
   * Create data freshness indicators and status displays
   */
  createDataFreshnessDisplay(): {
    weather: DataFreshnessIndicator
    music: DataFreshnessIndicator
    correlations: DataFreshnessIndicator
    overall: { status: string; lastUpdate: Date }
  } {
    const indicators = this.getDataFreshnessIndicators()
    const weather = indicators.find((i) => i.type === 'weather')!
    const music = indicators.find((i) => i.type === 'music')!
    const correlations = indicators.find((i) => i.type === 'correlations')!

    const allFresh = indicators.every((i) => i.status === 'fresh')
    const anyUpdating = indicators.some((i) => i.status === 'updating')
    const anyStale = indicators.some((i) => i.status === 'stale')

    let overallStatus = 'fresh'
    if (anyUpdating) overallStatus = 'updating'
    else if (anyStale) overallStatus = 'stale'

    const lastUpdate = new Date(Math.max(...indicators.map((i) => i.lastUpdated.getTime())))

    return {
      weather,
      music,
      correlations,
      overall: {
        status: overallStatus,
        lastUpdate,
      },
    }
  }

  /**
   * Stop all real-time updates and clean up resources
   */
  stop(): void {
    // Clear all intervals
    for (const [key, interval] of this.updateIntervals) {
      clearInterval(interval)
      logger.info(`Stopped update interval: ${key}`)
    }
    this.updateIntervals.clear()

    // Clear updating flags
    this.isUpdating.clear()

    logger.info('Real-time update service stopped')
  }

  private setupDataSources(): void {
    // Register weather data source
    this.freshnessManager.registerDataSource('weather', async () => {
      const weatherManager = getWeatherManager()
      const weatherRecords = await weatherManager.getCurrentWeatherData()
      return weatherRecordsToData(weatherRecords)[0] || null
    })

    // Register music data source
    this.freshnessManager.registerDataSource('music', async () => {
      const musicManager = MusicManager.getInstance()
      const musicDataMap = await musicManager.getAllRegionsMusicData()
      const musicArray = musicDataMapToArray(musicDataMap)
      return musicArray[0] || null
    })

    // Register correlations data source
    this.freshnessManager.registerDataSource('correlations', async () => {
      const weatherManager = getWeatherManager()
      const musicManager = MusicManager.getInstance()

      const weatherRecords = await weatherManager.getCurrentWeatherData()
      const musicDataMap = await musicManager.getAllRegionsMusicData()

      const weatherData = weatherRecordsToData(weatherRecords)
      const musicData = musicDataMapToArray(musicDataMap)

      const correlations = await this.correlationEngine.analyzeWeatherMusicCorrelation(
        weatherData,
        musicData
      )
      return correlations[0] || null
    })
  }

  private async subscribeToUpdates(socketId: string, dataType: string): Promise<void> {
    // Get current data and send to client
    const data = await this.freshnessManager.getData(dataType)
    if (data) {
      this.io.to(socketId).emit('data-update', {
        type: dataType,
        data: this.performanceOptimizer.optimizeForConnection(data),
        timestamp: new Date().toISOString(),
      })
    }
  }

  private unsubscribeFromUpdates(socketId: string): void {
    // Clean up any client-specific subscriptions
    logger.debug(`Cleaned up subscriptions for client: ${socketId}`)
  }

  private async refreshDataSource(dataType: string): Promise<void> {
    try {
      await this.freshnessManager.forceRefresh(dataType)
      logger.info(`Successfully refreshed ${dataType} data`)
    } catch (error) {
      logger.error(`Failed to refresh ${dataType} data:`, error)
      throw error
    }
  }

  private broadcastDataUpdate(dataType: string): void {
    this.io.emit('data-updated', {
      type: dataType,
      timestamp: new Date().toISOString(),
    })
  }

  private broadcastDataFreshnessUpdate(): void {
    const indicators = this.getDataFreshnessIndicators()
    this.io.emit('data-freshness', indicators)
  }
}
