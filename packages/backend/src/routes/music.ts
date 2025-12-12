import { Router } from 'express'
import { MusicManager } from '../services/music-manager.js'
import { asyncHandler, AppError } from '../middleware/error-handler.js'
import { apiLimiter } from '../middleware/rate-limiter.js'
import { optionalAuth, AuthenticatedRequest } from '../middleware/auth.js'
import { logger } from '../utils/logger.js'
import { generateRandomMusicData } from '../services/demo-data.js'

const router = Router()

// Apply rate limiting and optional auth to all music routes
router.use(apiLimiter)
router.use(optionalAuth)

// Get all current music data
router.get(
  '/',
  asyncHandler(async (_req: AuthenticatedRequest, res: any) => {
    try {
      // Check if demo mode is enabled
      if (process.env.DEMO_MODE === 'true') {
        const musicData = generateRandomMusicData()
        logger.info(`Retrieved demo music data for ${musicData.length} regions`)

        res.json({
          success: true,
          data: musicData,
          count: musicData.length,
          timestamp: new Date().toISOString(),
          demo: true,
        })
        return
      }

      const musicManager = MusicManager.getInstance()
      const musicDataMap = await musicManager.getAllRegionsMusicData()
      const musicData = Object.values(musicDataMap)

      if (!musicData.length) {
        throw new AppError('No music data available', 503)
      }

      logger.info(`Retrieved music data for ${musicData.length} regions`)

      res.json({
        success: true,
        data: musicData,
        count: musicData.length,
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      logger.error('Error fetching music data:', error)
      if (error instanceof AppError) {
        throw error
      }
      throw new AppError('Failed to fetch music data', 503)
    }
  })
)

// Get list of monitored regions
router.get(
  '/regions',
  asyncHandler(async (_req: AuthenticatedRequest, res: any) => {
    try {
      const musicManager = MusicManager.getInstance()
      const regions = musicManager.getMonitoredRegions()

      res.json({
        success: true,
        data: regions,
        count: regions.length,
      })
    } catch (error) {
      logger.error('Error fetching region list:', error)
      throw new AppError('Failed to fetch region list', 500)
    }
  })
)

// Get music data for a specific region
router.get(
  '/:region',
  asyncHandler(async (req: AuthenticatedRequest, res: any) => {
    const { region } = req.params

    if (!region || typeof region !== 'string') {
      throw new AppError('Valid region is required', 400)
    }

    try {
      const musicManager = MusicManager.getInstance()
      const musicData = await musicManager.getMusicDataByRegion(region)

      if (!musicData) {
        throw new AppError(`Music data not found for region: ${region}`, 404)
      }

      logger.info(`Retrieved music data for region: ${region}`)

      res.json({
        success: true,
        data: musicData,
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      logger.error(`Error fetching music for region ${region}:`, error)
      if (error instanceof AppError) {
        throw error
      }
      throw new AppError(`Failed to fetch music data for region: ${region}`, 503)
    }
  })
)

// Get music trends summary
router.get(
  '/summary/trends',
  asyncHandler(async (_req: AuthenticatedRequest, res: any) => {
    try {
      const musicManager = MusicManager.getInstance()
      const musicDataMap = await musicManager.getAllRegionsMusicData()
      const musicData = Object.values(musicDataMap)

      if (!musicData.length) {
        throw new AppError('No music data available for summary', 503)
      }

      // Calculate summary statistics
      const allTracks = musicData.flatMap((m) => m.topTracks)
      const genreDistribution = allTracks.reduce((acc: Record<string, number>, track) => {
        acc[track.genre] = (acc[track.genre] || 0) + 1
        return acc
      }, {})

      const summary = {
        totalRegions: musicData.length,
        totalTracks: allTracks.length,
        averageMoodScore:
          musicData.reduce((sum, m) => sum + m.averageMoodScore, 0) / musicData.length,
        moodScoreRange: {
          min: Math.min(...musicData.map((m) => m.averageMoodScore)),
          max: Math.max(...musicData.map((m) => m.averageMoodScore)),
        },
        genreDistribution,
        topGenres: Object.entries(genreDistribution)
          .sort(([, a], [, b]) => (b as number) - (a as number))
          .slice(0, 10)
          .map(([genre, count]) => ({ genre, count })),
        averageAudioFeatures: {
          valence:
            allTracks.reduce((sum, t) => sum + t.audioFeatures.valence, 0) / allTracks.length,
          energy: allTracks.reduce((sum, t) => sum + t.audioFeatures.energy, 0) / allTracks.length,
          danceability:
            allTracks.reduce((sum, t) => sum + t.audioFeatures.danceability, 0) / allTracks.length,
          acousticness:
            allTracks.reduce((sum, t) => sum + t.audioFeatures.acousticness, 0) / allTracks.length,
          tempo: allTracks.reduce((sum, t) => sum + t.audioFeatures.tempo, 0) / allTracks.length,
        },
      }

      res.json({
        success: true,
        data: summary,
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      logger.error('Error calculating music summary:', error)
      if (error instanceof AppError) {
        throw error
      }
      throw new AppError('Failed to calculate music summary', 500)
    }
  })
)

// Get mood analysis for a specific region
router.get(
  '/:region/mood',
  asyncHandler(async (req: AuthenticatedRequest, res: any) => {
    const { region } = req.params

    if (!region || typeof region !== 'string') {
      throw new AppError('Valid region is required', 400)
    }

    try {
      const musicManager = MusicManager.getInstance()
      const musicData = await musicManager.getMusicDataByRegion(region)

      if (!musicData) {
        throw new AppError(`Music data not found for region: ${region}`, 404)
      }

      // Calculate detailed mood analysis
      const moodAnalysis = {
        region,
        overallMoodScore: musicData.averageMoodScore,
        trackCount: musicData.topTracks.length,
        moodDistribution: {
          happy: musicData.topTracks.filter((t) => t.audioFeatures.valence > 0.7).length,
          neutral: musicData.topTracks.filter(
            (t) => t.audioFeatures.valence >= 0.3 && t.audioFeatures.valence <= 0.7
          ).length,
          sad: musicData.topTracks.filter((t) => t.audioFeatures.valence < 0.3).length,
        },
        energyDistribution: {
          high: musicData.topTracks.filter((t) => t.audioFeatures.energy > 0.7).length,
          medium: musicData.topTracks.filter(
            (t) => t.audioFeatures.energy >= 0.3 && t.audioFeatures.energy <= 0.7
          ).length,
          low: musicData.topTracks.filter((t) => t.audioFeatures.energy < 0.3).length,
        },
        topMoodTracks: musicData.topTracks
          .sort((a, b) => b.audioFeatures.valence - a.audioFeatures.valence)
          .slice(0, 5)
          .map((t) => ({
            name: t.name,
            artist: t.artist,
            valence: t.audioFeatures.valence,
            energy: t.audioFeatures.energy,
          })),
      }

      res.json({
        success: true,
        data: moodAnalysis,
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      logger.error(`Error analyzing mood for region ${region}:`, error)
      if (error instanceof AppError) {
        throw error
      }
      throw new AppError(`Failed to analyze mood for region: ${region}`, 500)
    }
  })
)

// Health check for music service
router.get(
  '/health/status',
  asyncHandler(async (_req: AuthenticatedRequest, res: any) => {
    try {
      const musicManager = MusicManager.getInstance()
      // Simple health check - if we can get regions, service is healthy
      const regions = musicManager.getMonitoredRegions()
      const isHealthy = regions.length > 0

      res.json({
        success: true,
        data: {
          status: isHealthy ? 'healthy' : 'unhealthy',
          service: 'music',
          timestamp: new Date().toISOString(),
        },
      })
    } catch (error) {
      logger.error('Music service health check failed:', error)
      res.status(503).json({
        success: false,
        data: {
          status: 'unhealthy',
          service: 'music',
          error: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString(),
        },
      })
    }
  })
)

export default router
