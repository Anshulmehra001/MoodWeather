import { Router } from 'express'
import { CorrelationAnalysisEngine } from '../services/correlation-engine.js'
import { getWeatherManager } from '../services/weather-manager.js'
import { MusicManager } from '../services/music-manager.js'
import { asyncHandler, AppError } from '../middleware/error-handler.js'
import { strictLimiter } from '../middleware/rate-limiter.js'
import { optionalAuth, AuthenticatedRequest } from '../middleware/auth.js'
import { logger } from '../utils/logger.js'
import { weatherRecordsToData, musicDataMapToArray } from '../utils/data-adapters.js'
import { createDataStorage } from '../services/data-storage.js'
import { PatternRecognitionEngine } from '../services/pattern-recognition.js'
import {
  demoCorrelationData,
  generateRandomWeatherData,
  generateRandomMusicData,
} from '../services/demo-data.js'

const router = Router()
const correlationEngine = new CorrelationAnalysisEngine()
const dataStorage = createDataStorage()

// Apply rate limiting to all correlation routes
router.use(strictLimiter)
router.use(optionalAuth)

// Get all current correlations
router.get(
  '/',
  asyncHandler(async (_req: AuthenticatedRequest, res: any) => {
    try {
      // Check if demo mode is enabled
      if (process.env.DEMO_MODE === 'true') {
        logger.info('Retrieved demo correlation data')

        res.json({
          success: true,
          data: demoCorrelationData,
          count: demoCorrelationData.length,
          timestamp: new Date().toISOString(),
          demo: true,
        })
        return
      }

      const weatherManager = getWeatherManager()
      const musicManager = MusicManager.getInstance()

      // Get current data
      const weatherRecords = await weatherManager.getCurrentWeatherData()
      const musicDataMap = await musicManager.getAllRegionsMusicData()

      if (!weatherRecords.length || !Object.keys(musicDataMap).length) {
        throw new AppError('Insufficient data for correlation analysis', 400)
      }

      // Convert to correlation engine format
      const weatherData = weatherRecordsToData(weatherRecords)
      const musicData = musicDataMapToArray(musicDataMap)

      // Calculate correlations
      const correlations = await correlationEngine.analyzeWeatherMusicCorrelation(
        weatherData,
        musicData
      )

      // Detect significant correlations
      const significantCorrelations = correlationEngine.detectSignificantCorrelations(correlations)

      logger.info(
        `Calculated ${correlations.length} correlations, ${significantCorrelations.length} significant`
      )

      res.json({
        success: true,
        data: {
          all: correlations,
          significant: significantCorrelations,
          summary: {
            totalCorrelations: correlations.length,
            significantCorrelations: significantCorrelations.length,
            averageCorrelation:
              correlations.length > 0
                ? correlations.reduce((sum, c) => sum + Math.abs(c.correlationCoefficient), 0) /
                  correlations.length
                : 0,
          },
        },
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      logger.error('Error calculating correlations:', error)
      throw new AppError('Failed to calculate correlations', 500)
    }
  })
)

// Get correlations for a specific city
router.get(
  '/city/:cityId',
  asyncHandler(async (req: AuthenticatedRequest, res: any) => {
    const { cityId } = req.params
    const { startDate, endDate } = req.query

    try {
      let dateRange: { start: Date; end: Date } | undefined

      if (startDate && endDate) {
        dateRange = {
          start: new Date(startDate as string),
          end: new Date(endDate as string),
        }

        // Validate date range
        if (isNaN(dateRange.start.getTime()) || isNaN(dateRange.end.getTime())) {
          throw new AppError('Invalid date format. Use ISO 8601 format (YYYY-MM-DD)', 400)
        }

        if (dateRange.start >= dateRange.end) {
          throw new AppError('Start date must be before end date', 400)
        }
      }

      // Get cached correlations
      const correlations = await correlationEngine.getCachedCorrelations(cityId, dateRange)

      if (!correlations.length) {
        // If no cached data, try to calculate fresh correlations
        const weatherManager = getWeatherManager()
        const musicManager = MusicManager.getInstance()

        const weatherRecord = await weatherManager.getWeatherForCity(cityId)
        const cityMusicRecord = await musicManager.getMusicDataByRegion(cityId)

        if (!weatherRecord || !cityMusicRecord) {
          throw new AppError(`No data available for city: ${cityId}`, 404)
        }

        // Convert to correlation engine format
        const weatherData = weatherRecordsToData([weatherRecord])
        const musicData = [cityMusicRecord]

        const freshCorrelations = await correlationEngine.analyzeWeatherMusicCorrelation(
          weatherData,
          musicData
        )

        res.json({
          success: true,
          data: freshCorrelations,
          cached: false,
          timestamp: new Date().toISOString(),
        })
      } else {
        res.json({
          success: true,
          data: correlations,
          cached: true,
          timestamp: new Date().toISOString(),
        })
      }
    } catch (error) {
      logger.error(`Error getting correlations for city ${cityId}:`, error)
      if (error instanceof AppError) {
        throw error
      }
      throw new AppError(`Failed to get correlations for city: ${cityId}`, 500)
    }
  })
)

// Get seasonal patterns for a city
router.get(
  '/seasonal/:cityId',
  asyncHandler(async (req: AuthenticatedRequest, res: any) => {
    const { cityId } = req.params

    try {
      const seasonalPatterns = await correlationEngine.getSeasonalPatternsForCity(cityId)

      if (!seasonalPatterns.length) {
        throw new AppError(`No seasonal patterns found for city: ${cityId}`, 404)
      }

      res.json({
        success: true,
        data: seasonalPatterns,
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      logger.error(`Error getting seasonal patterns for city ${cityId}:`, error)
      if (error instanceof AppError) {
        throw error
      }
      throw new AppError(`Failed to get seasonal patterns for city: ${cityId}`, 500)
    }
  })
)

// Get historical correlation data with date range filtering
router.get(
  '/historical/:cityId',
  asyncHandler(async (req: AuthenticatedRequest, res: any) => {
    const { cityId } = req.params
    const { startDate, endDate } = req.query

    try {
      if (!startDate || !endDate) {
        throw new AppError('Start date and end date are required', 400)
      }

      const dateRange = {
        start: new Date(startDate as string),
        end: new Date(endDate as string),
      }

      // Validate date range
      if (isNaN(dateRange.start.getTime()) || isNaN(dateRange.end.getTime())) {
        throw new AppError('Invalid date format', 400)
      }

      if (dateRange.start >= dateRange.end) {
        throw new AppError('Start date must be before end date', 400)
      }

      const historicalData = await dataStorage.getHistoricalCorrelationData(cityId, dateRange)

      res.json({
        success: true,
        data: historicalData,
        dateRange,
        count: historicalData.length,
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      logger.error(`Error getting historical data for city ${cityId}:`, error)
      if (error instanceof AppError) {
        throw error
      }
      throw new AppError(`Failed to get historical data for city: ${cityId}`, 500)
    }
  })
)

// Get pattern analysis for historical data
router.get(
  '/patterns/:cityId',
  asyncHandler(async (req: AuthenticatedRequest, res: any) => {
    const { cityId } = req.params
    const { startDate, endDate } = req.query

    try {
      if (!startDate || !endDate) {
        throw new AppError('Start date and end date are required', 400)
      }

      const dateRange = {
        start: new Date(startDate as string),
        end: new Date(endDate as string),
      }

      // Get historical correlation data
      const historicalData = await dataStorage.getHistoricalCorrelationData(cityId, dateRange)

      if (historicalData.length === 0) {
        throw new AppError(`No historical data found for city: ${cityId}`, 404)
      }

      // Convert to pattern data format
      const patternData = historicalData.map((record) => ({
        timestamp: record.timeWindow.end,
        value: record.correlationStrength,
        metadata: {
          weatherCondition: record.weatherCondition,
          musicMoodScore: record.musicMoodScore,
          sampleSize: record.sampleSize,
        },
      }))

      // Analyze patterns
      const patternEngine = new PatternRecognitionEngine()
      const patternAnalysis = await patternEngine.analyzePatterns(patternData)

      res.json({
        success: true,
        data: {
          cityId,
          dateRange,
          patternAnalysis,
          dataPoints: historicalData.length,
        },
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      logger.error(`Error analyzing patterns for city ${cityId}:`, error)
      if (error instanceof AppError) {
        throw error
      }
      throw new AppError(`Failed to analyze patterns for city: ${cityId}`, 500)
    }
  })
)

// Export historical data in JSON format
router.get(
  '/export',
  asyncHandler(async (req: AuthenticatedRequest, res: any) => {
    const { dataType, startDate, endDate } = req.query

    try {
      if (!dataType || !startDate || !endDate) {
        throw new AppError('Data type, start date, and end date are required', 400)
      }

      if (!['weather', 'music', 'correlation'].includes(dataType as string)) {
        throw new AppError('Invalid data type. Must be weather, music, or correlation', 400)
      }

      const dateRange = {
        start: new Date(startDate as string),
        end: new Date(endDate as string),
      }

      const exportData = await dataStorage.exportData(dataType as any, dateRange)

      res.setHeader('Content-Type', 'application/json')
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${dataType}-export-${startDate}-${endDate}.json"`
      )
      res.send(exportData)
    } catch (error) {
      logger.error('Error exporting data:', error)
      if (error instanceof AppError) {
        throw error
      }
      throw new AppError('Failed to export data', 500)
    }
  })
)

// Get correlation statistics
router.get(
  '/stats',
  asyncHandler(async (_req: AuthenticatedRequest, res: any) => {
    try {
      const weatherManager = getWeatherManager()
      const musicManager = MusicManager.getInstance()

      const weatherRecords = await weatherManager.getCurrentWeatherData()
      const musicDataMap = await musicManager.getAllRegionsMusicData()

      if (!weatherRecords.length || !Object.keys(musicDataMap).length) {
        throw new AppError('Insufficient data for statistics', 400)
      }

      // Convert to correlation engine format
      const weatherData = weatherRecordsToData(weatherRecords)
      const musicData = musicDataMapToArray(musicDataMap)

      const correlations = await correlationEngine.analyzeWeatherMusicCorrelation(
        weatherData,
        musicData
      )
      const significantCorrelations = correlationEngine.detectSignificantCorrelations(correlations)

      // Calculate statistics
      const stats = {
        totalCities: weatherData.length,
        totalRegions: musicData.length,
        totalCorrelations: correlations.length,
        significantCorrelations: significantCorrelations.length,
        averageCorrelation:
          correlations.length > 0
            ? correlations.reduce((sum, c) => sum + c.correlationCoefficient, 0) /
              correlations.length
            : 0,
        strongestPositiveCorrelation: correlations.reduce(
          (max, c) => (c.correlationCoefficient > max.correlationCoefficient ? c : max),
          correlations[0] || { correlationCoefficient: 0 }
        ),
        strongestNegativeCorrelation: correlations.reduce(
          (min, c) => (c.correlationCoefficient < min.correlationCoefficient ? c : min),
          correlations[0] || { correlationCoefficient: 0 }
        ),
        correlationDistribution: {
          strong: correlations.filter((c) => Math.abs(c.correlationCoefficient) >= 0.7).length,
          moderate: correlations.filter(
            (c) =>
              Math.abs(c.correlationCoefficient) >= 0.4 && Math.abs(c.correlationCoefficient) < 0.7
          ).length,
          weak: correlations.filter((c) => Math.abs(c.correlationCoefficient) < 0.4).length,
        },
      }

      res.json({
        success: true,
        data: stats,
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      logger.error('Error calculating correlation statistics:', error)
      throw new AppError('Failed to calculate correlation statistics', 500)
    }
  })
)

export default router
