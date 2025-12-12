import { Router } from 'express'
import { getWeatherManager } from '../services/weather-manager.js'
import { asyncHandler, AppError } from '../middleware/error-handler.js'
import { apiLimiter } from '../middleware/rate-limiter.js'
import { optionalAuth, AuthenticatedRequest } from '../middleware/auth.js'
import { logger } from '../utils/logger.js'
import { generateRandomWeatherData } from '../services/demo-data.js'

const router = Router()

// Apply rate limiting and optional auth to all weather routes
router.use(apiLimiter)
router.use(optionalAuth)

// Get all current weather data
router.get(
  '/',
  asyncHandler(async (_req: AuthenticatedRequest, res: any) => {
    try {
      // Check if demo mode is enabled
      if (process.env.DEMO_MODE === 'true') {
        const weatherData = generateRandomWeatherData()
        logger.info(`Retrieved demo weather data for ${weatherData.length} cities`)

        res.json({
          success: true,
          data: weatherData,
          count: weatherData.length,
          timestamp: new Date().toISOString(),
          demo: true,
        })
        return
      }

      const weatherManager = getWeatherManager()
      const weatherData = await weatherManager.getCurrentWeatherData()

      if (!weatherData.length) {
        throw new AppError('No weather data available', 503)
      }

      logger.info(`Retrieved weather data for ${weatherData.length} cities`)

      res.json({
        success: true,
        data: weatherData,
        count: weatherData.length,
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      logger.error('Error fetching weather data:', error)
      if (error instanceof AppError) {
        throw error
      }
      throw new AppError('Failed to fetch weather data', 503)
    }
  })
)

// Get list of monitored cities
router.get(
  '/cities',
  asyncHandler(async (_req: AuthenticatedRequest, res: any) => {
    try {
      const weatherManager = getWeatherManager()
      const cities = weatherManager.getCityList()

      res.json({
        success: true,
        data: cities,
        count: cities.length,
      })
    } catch (error) {
      logger.error('Error fetching city list:', error)
      throw new AppError('Failed to fetch city list', 500)
    }
  })
)

// Get weather data for a specific city
router.get(
  '/:cityId',
  asyncHandler(async (req: AuthenticatedRequest, res: any) => {
    const { cityId } = req.params

    if (!cityId || typeof cityId !== 'string') {
      throw new AppError('Valid city ID is required', 400)
    }

    try {
      const weatherManager = getWeatherManager()
      const weatherData = await weatherManager.getWeatherForCity(cityId)

      if (!weatherData) {
        throw new AppError(`Weather data not found for city: ${cityId}`, 404)
      }

      logger.info(`Retrieved weather data for city: ${cityId}`)

      res.json({
        success: true,
        data: weatherData,
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      logger.error(`Error fetching weather for city ${cityId}:`, error)
      if (error instanceof AppError) {
        throw error
      }
      throw new AppError(`Failed to fetch weather data for city: ${cityId}`, 503)
    }
  })
)

// Get weather conditions summary
router.get(
  '/summary/conditions',
  asyncHandler(async (_req: AuthenticatedRequest, res: any) => {
    try {
      const weatherManager = getWeatherManager()
      const weatherData = await weatherManager.getCurrentWeatherData()

      if (!weatherData.length) {
        throw new AppError('No weather data available for summary', 503)
      }

      // Calculate summary statistics
      const summary = {
        totalCities: weatherData.length,
        averageTemperature:
          weatherData.reduce((sum, w) => sum + w.weather.temperature, 0) / weatherData.length,
        temperatureRange: {
          min: Math.min(...weatherData.map((w) => w.weather.temperature)),
          max: Math.max(...weatherData.map((w) => w.weather.temperature)),
        },
        conditionDistribution: weatherData.reduce(
          (acc, w) => {
            acc[w.weather.condition] = (acc[w.weather.condition] || 0) + 1
            return acc
          },
          {} as Record<string, number>
        ),
        averageHumidity:
          weatherData.reduce((sum, w) => sum + w.weather.humidity, 0) / weatherData.length,
        averagePressure:
          weatherData.reduce((sum, w) => sum + w.weather.pressure, 0) / weatherData.length,
      }

      res.json({
        success: true,
        data: summary,
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      logger.error('Error calculating weather summary:', error)
      if (error instanceof AppError) {
        throw error
      }
      throw new AppError('Failed to calculate weather summary', 500)
    }
  })
)

// Health check for weather service
router.get(
  '/health/status',
  asyncHandler(async (_req: AuthenticatedRequest, res: any) => {
    try {
      const weatherManager = getWeatherManager()
      // Simple health check - if we can get cities, service is healthy
      const cities = weatherManager.getCityList()
      const isHealthy = cities.length > 0

      res.json({
        success: true,
        data: {
          status: isHealthy ? 'healthy' : 'unhealthy',
          service: 'weather',
          timestamp: new Date().toISOString(),
        },
      })
    } catch (error) {
      logger.error('Weather service health check failed:', error)
      res.status(503).json({
        success: false,
        data: {
          status: 'unhealthy',
          service: 'weather',
          error: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString(),
        },
      })
    }
  })
)

export default router
