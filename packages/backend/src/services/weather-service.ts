import axios, { AxiosInstance } from 'axios'
import { createClient, RedisClientType } from 'redis'
import { WeatherRecord, WeatherCondition } from '../../../shared/src/types/weather.js'
import { WeatherRecordSchema } from '../../../shared/src/schemas/validation.js'
import { logger } from '../utils/logger.js'
import { CircuitBreaker, CircuitBreakerRegistry } from '../utils/circuit-breaker.js'
import { OfflineCache } from './offline-cache.js'

interface OpenWeatherMapResponse {
  coord: {
    lon: number
    lat: number
  }
  weather: Array<{
    id: number
    main: string
    description: string
    icon: string
  }>
  base: string
  main: {
    temp: number
    feels_like: number
    temp_min: number
    temp_max: number
    pressure: number
    humidity: number
  }
  visibility: number
  wind: {
    speed: number
    deg: number
  }
  clouds: {
    all: number
  }
  dt: number
  sys: {
    type: number
    id: number
    country: string
    sunrise: number
    sunset: number
  }
  timezone: number
  id: number
  name: string
  cod: number
}

export interface CityConfig {
  id: string
  name: string
  country: string
  lat: number
  lon: number
}

export class WeatherService {
  private apiClient: AxiosInstance
  private redisClient: RedisClientType | null = null
  private readonly apiKey: string
  private readonly baseUrl = 'https://api.openweathermap.org/data/2.5'
  private readonly rateLimitDelay = 1000 // 1 second between requests
  private lastRequestTime = 0
  private circuitBreaker: CircuitBreaker
  private offlineCache: OfflineCache

  // Major cities for weather monitoring
  private readonly cities: CityConfig[] = [
    { id: 'nyc', name: 'New York', country: 'US', lat: 40.7128, lon: -74.006 },
    { id: 'london', name: 'London', country: 'GB', lat: 51.5074, lon: -0.1278 },
    { id: 'tokyo', name: 'Tokyo', country: 'JP', lat: 35.6762, lon: 139.6503 },
    { id: 'paris', name: 'Paris', country: 'FR', lat: 48.8566, lon: 2.3522 },
    { id: 'sydney', name: 'Sydney', country: 'AU', lat: -33.8688, lon: 151.2093 },
    { id: 'mumbai', name: 'Mumbai', country: 'IN', lat: 19.076, lon: 72.8777 },
    { id: 'sao_paulo', name: 'São Paulo', country: 'BR', lat: -23.5505, lon: -46.6333 },
    { id: 'cairo', name: 'Cairo', country: 'EG', lat: 30.0444, lon: 31.2357 },
    { id: 'moscow', name: 'Moscow', country: 'RU', lat: 55.7558, lon: 37.6176 },
    { id: 'beijing', name: 'Beijing', country: 'CN', lat: 39.9042, lon: 116.4074 },
  ]

  constructor(apiKey: string, redisUrl?: string) {
    this.apiKey = apiKey

    this.apiClient = axios.create({
      baseURL: this.baseUrl,
      timeout: 10000,
      headers: {
        'User-Agent': 'MoodWeather-Dashboard/1.0',
      },
    })

    // Initialize circuit breaker
    this.circuitBreaker = CircuitBreakerRegistry.getInstance().register('weather-api', {
      failureThreshold: 5,
      recoveryTimeout: 60000, // 1 minute
      monitoringPeriod: 30000, // 30 seconds
      expectedErrors: ['ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT'],
    })

    // Initialize offline cache
    this.offlineCache = new OfflineCache({
      redisUrl,
      defaultTtl: 1800, // 30 minutes
      maxMemoryEntries: 1000,
      enablePersistence: true,
    })

    // Initialize Redis client if URL provided
    if (redisUrl) {
      this.initializeRedis(redisUrl)
    }
  }

  private async initializeRedis(redisUrl: string): Promise<void> {
    try {
      this.redisClient = createClient({ url: redisUrl })
      await this.redisClient.connect()
      logger.info('Redis client connected successfully')
    } catch (error) {
      logger.error('Failed to connect to Redis:', error)
      this.redisClient = null
    }
  }

  private async enforceRateLimit(): Promise<void> {
    const now = Date.now()
    const timeSinceLastRequest = now - this.lastRequestTime

    if (timeSinceLastRequest < this.rateLimitDelay) {
      const waitTime = this.rateLimitDelay - timeSinceLastRequest
      await new Promise((resolve) => setTimeout(resolve, waitTime))
    }

    this.lastRequestTime = Date.now()
  }

  private mapWeatherCondition(openWeatherMain: string, description: string): WeatherCondition {
    const main = openWeatherMain.toLowerCase()
    const desc = description.toLowerCase()

    if (main === 'clear') {
      return WeatherCondition.SUNNY
    }
    if (main === 'clouds') {
      return WeatherCondition.CLOUDY
    }
    if (main === 'rain' || main === 'drizzle') {
      return WeatherCondition.RAINY
    }
    if (main === 'thunderstorm') {
      return WeatherCondition.STORMY
    }
    if (main === 'snow') {
      return WeatherCondition.SNOWY
    }
    if (main === 'mist' || main === 'fog' || desc.includes('fog')) {
      return WeatherCondition.FOGGY
    }

    // Default fallback based on description
    if (desc.includes('storm') || desc.includes('thunder')) {
      return WeatherCondition.STORMY
    }
    if (desc.includes('rain') || desc.includes('drizzle')) {
      return WeatherCondition.RAINY
    }
    if (desc.includes('snow')) {
      return WeatherCondition.SNOWY
    }
    if (desc.includes('fog') || desc.includes('mist')) {
      return WeatherCondition.FOGGY
    }

    // Default to cloudy for unknown conditions
    return WeatherCondition.CLOUDY
  }

  private generateCacheKey(cityId: string): string {
    return `weather:${cityId}`
  }

  private async getCachedWeather(cityId: string): Promise<WeatherRecord | null> {
    if (!this.redisClient) return null

    try {
      const cached = await this.redisClient.get(this.generateCacheKey(cityId))
      if (cached) {
        const parsed = JSON.parse(cached)
        // Convert timestamp back to Date object
        parsed.timestamp = new Date(parsed.timestamp)

        // Check if cache is still fresh (30 minutes)
        const cacheAge = Date.now() - parsed.timestamp.getTime()
        if (cacheAge < 30 * 60 * 1000) {
          // 30 minutes
          return parsed as WeatherRecord
        }
      }
    } catch (error) {
      logger.error('Error reading from cache:', error)
    }

    return null
  }

  private async setCachedWeather(cityId: string, weather: WeatherRecord): Promise<void> {
    if (!this.redisClient) return

    try {
      const cacheKey = this.generateCacheKey(cityId)
      const cacheValue = JSON.stringify(weather)
      // Set cache with 1 hour expiration
      await this.redisClient.setEx(cacheKey, 3600, cacheValue)
    } catch (error) {
      logger.error('Error writing to cache:', error)
    }
  }

  private async fetchWeatherFromAPI(city: CityConfig, retryCount = 0): Promise<WeatherRecord> {
    const maxRetries = 3

    return this.circuitBreaker.execute(async () => {
      try {
        await this.enforceRateLimit()

        const response = await this.apiClient.get<OpenWeatherMapResponse>('/weather', {
          params: {
            lat: city.lat,
            lon: city.lon,
            appid: this.apiKey,
            units: 'metric',
          },
        })

        const data = response.data

        const weatherRecord: WeatherRecord = {
          id: `${city.id}_${Date.now()}`,
          cityId: city.id,
          cityName: city.name,
          country: city.country,
          coordinates: {
            lat: data.coord.lat,
            lon: data.coord.lon,
          },
          weather: {
            temperature: data.main.temp,
            humidity: data.main.humidity,
            pressure: data.main.pressure,
            condition: this.mapWeatherCondition(data.weather[0].main, data.weather[0].description),
            windSpeed: data.wind?.speed || 0,
            cloudCover: data.clouds?.all || 0,
          },
          timestamp: new Date(),
        }

        // Validate the weather record
        const validatedRecord = WeatherRecordSchema.parse(weatherRecord)

        // Cache the result in both caches
        await this.setCachedWeather(city.id, validatedRecord)
        await this.offlineCache.cacheWeatherData(city.id, [validatedRecord])

        logger.info(`Successfully fetched weather data for ${city.name}`)
        return validatedRecord
      } catch (error) {
        logger.error(`Error fetching weather for ${city.name}:`, error)

        if (retryCount < maxRetries) {
          const backoffDelay = Math.pow(2, retryCount) * 1000 // Exponential backoff
          logger.info(`Retrying in ${backoffDelay}ms... (attempt ${retryCount + 1}/${maxRetries})`)

          await new Promise((resolve) => setTimeout(resolve, backoffDelay))
          return this.fetchWeatherFromAPI(city, retryCount + 1)
        }

        throw new Error(
          `Failed to fetch weather data for ${city.name} after ${maxRetries} retries: ${error}`
        )
      }
    })
  }

  async getWeatherForCity(cityId: string): Promise<WeatherRecord> {
    // Check cache first
    const cached = await this.getCachedWeather(cityId)
    if (cached) {
      logger.info(`Returning cached weather data for ${cityId}`)
      return cached
    }

    // Find city configuration
    const city = this.cities.find((c) => c.id === cityId)
    if (!city) {
      throw new Error(`City with ID ${cityId} not found`)
    }

    try {
      // Fetch from API
      return await this.fetchWeatherFromAPI(city)
    } catch (error) {
      // If API fails, try offline cache
      logger.warn(`API failed for ${cityId}, checking offline cache`)
      const offlineCached = await this.offlineCache.getCachedWeatherData(cityId)

      if (offlineCached && offlineCached.length > 0) {
        logger.info(`Returning offline cached weather data for ${cityId}`)
        return offlineCached[0]
      }

      // If no cached data available, throw the original error
      throw error
    }
  }

  async getWeatherForAllCities(): Promise<WeatherRecord[]> {
    const results: WeatherRecord[] = []
    const errors: string[] = []

    for (const city of this.cities) {
      try {
        const weather = await this.getWeatherForCity(city.id)
        results.push(weather)
      } catch (error) {
        const errorMsg = `Failed to get weather for ${city.name}: ${error}`
        logger.error(errorMsg)
        errors.push(errorMsg)
      }
    }

    if (results.length === 0 && errors.length > 0) {
      throw new Error(`Failed to fetch weather data for any city: ${errors.join(', ')}`)
    }

    logger.info(
      `Successfully fetched weather data for ${results.length}/${this.cities.length} cities`
    )
    return results
  }

  getCityList(): CityConfig[] {
    return [...this.cities]
  }

  async disconnect(): Promise<void> {
    if (this.redisClient) {
      await this.redisClient.disconnect()
      logger.info('Redis client disconnected')
    }

    await this.offlineCache.disconnect()
  }

  // Health check method for system monitoring
  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy' | 'degraded'; message: string }> {
    try {
      // Test API connectivity with a simple request
      const testCity = this.cities[0]
      await this.circuitBreaker.execute(async () => {
        const response = await this.apiClient.get('/weather', {
          params: {
            lat: testCity.lat,
            lon: testCity.lon,
            appid: this.apiKey,
            units: 'metric',
          },
          timeout: 5000,
        })
        return response.data
      })

      return {
        status: 'healthy',
        message: 'Weather API is responding normally',
      }
    } catch (error) {
      const circuitState = this.circuitBreaker.getStats()

      if (circuitState.state === 'OPEN') {
        return {
          status: 'unhealthy',
          message: 'Weather API circuit breaker is OPEN - service unavailable',
        }
      }

      return {
        status: 'degraded',
        message: `Weather API experiencing issues: ${error instanceof Error ? error.message : 'Unknown error'}`,
      }
    }
  }
}
