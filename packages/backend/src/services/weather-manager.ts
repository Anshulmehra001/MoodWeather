import { WeatherService, CityConfig } from './weather-service.js'
import { WeatherRecord } from '../../../shared/src/types/weather.js'
import { logger } from '../utils/logger.js'

export class WeatherManager {
  private weatherService: WeatherService
  private refreshInterval: NodeJS.Timeout | null = null
  private readonly refreshIntervalMs = 30 * 60 * 1000 // 30 minutes

  constructor(apiKey: string, redisUrl?: string) {
    this.weatherService = new WeatherService(apiKey, redisUrl)
  }

  async initialize(): Promise<void> {
    logger.info('Initializing Weather Manager...')

    // Fetch initial weather data
    try {
      await this.refreshAllWeatherData()
      logger.info('Initial weather data fetch completed')
    } catch (error) {
      logger.error('Failed to fetch initial weather data:', error)
    }

    // Set up automatic refresh
    this.startAutoRefresh()
  }

  private startAutoRefresh(): void {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval)
    }

    this.refreshInterval = setInterval(async () => {
      try {
        logger.info('Auto-refreshing weather data...')
        await this.refreshAllWeatherData()
      } catch (error) {
        logger.error('Auto-refresh failed:', error)
      }
    }, this.refreshIntervalMs)

    logger.info(`Weather auto-refresh started (interval: ${this.refreshIntervalMs / 1000}s)`)
  }

  async refreshAllWeatherData(): Promise<WeatherRecord[]> {
    return this.weatherService.getWeatherForAllCities()
  }

  async getWeatherForCity(cityId: string): Promise<WeatherRecord> {
    return this.weatherService.getWeatherForCity(cityId)
  }

  async getCurrentWeatherData(): Promise<WeatherRecord[]> {
    return this.weatherService.getWeatherForAllCities()
  }

  getCityList(): CityConfig[] {
    return this.weatherService.getCityList()
  }

  async shutdown(): Promise<void> {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval)
      this.refreshInterval = null
    }

    await this.weatherService.disconnect()
    logger.info('Weather Manager shut down')
  }
}

// Singleton instance
let weatherManagerInstance: WeatherManager | null = null

export function createWeatherManager(apiKey: string, redisUrl?: string): WeatherManager {
  if (!weatherManagerInstance) {
    weatherManagerInstance = new WeatherManager(apiKey, redisUrl)
  }
  return weatherManagerInstance
}

export function getWeatherManager(): WeatherManager {
  if (!weatherManagerInstance) {
    throw new Error('Weather Manager not initialized. Call createWeatherManager first.')
  }
  return weatherManagerInstance
}
