import { Router } from 'express'
import { SystemHealthMonitor } from '../utils/system-health.js'
import { CircuitBreakerRegistry } from '../utils/circuit-breaker.js'
import { ErrorMonitoringService } from '../services/error-monitoring.js'
import { WeatherService } from '../services/weather-service.js'
import { MusicService } from '../services/music-service.js'
import { asyncHandler } from '../middleware/error-handler.js'
import { logger } from '../utils/logger.js'

const router = Router()

// Initialize health monitor and register health checks
const healthMonitor = SystemHealthMonitor.getInstance()

// Register health checks for external services
let weatherService: WeatherService | null = null
let musicService: MusicService | null = null

export function initializeHealthChecks(weather: WeatherService, music: MusicService): void {
  weatherService = weather
  musicService = music

  // Weather API health check
  healthMonitor.registerHealthCheck('weather-api', async () => {
    // In demo mode, always return healthy
    if (process.env.DEMO_MODE === 'true') {
      return { status: 'healthy', message: 'Demo mode - using mock data' }
    }

    if (!weatherService) {
      return { status: 'unhealthy', message: 'Weather service not initialized' }
    }
    return weatherService.healthCheck()
  })

  // Music API health check
  healthMonitor.registerHealthCheck('music-api', async () => {
    if (!musicService) {
      return { status: 'unhealthy', message: 'Music service not initialized' }
    }
    return musicService.healthCheck()
  })

  // Memory health check
  healthMonitor.registerHealthCheck('memory', SystemHealthMonitor.createMemoryHealthCheck(85))

  // Disk space health check (if available)
  try {
    healthMonitor.registerHealthCheck(
      'disk',
      SystemHealthMonitor.createDiskSpaceHealthCheck('/', 90)
    )
  } catch (error) {
    logger.warn('Disk space health check not available on this platform')
  }

  logger.info('Health checks initialized')
}

// GET /health - Basic health check
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const health = await healthMonitor.performHealthCheck()

    const statusCode = health.status === 'healthy' ? 200 : health.status === 'degraded' ? 200 : 503

    res.status(statusCode).json({
      status: health.status,
      timestamp: health.timestamp,
      uptime: health.uptime,
      version: health.version,
    })
  })
)

// GET /health/detailed - Detailed health information
router.get(
  '/detailed',
  asyncHandler(async (req, res) => {
    const health = await healthMonitor.performHealthCheck()

    const statusCode = health.status === 'healthy' ? 200 : health.status === 'degraded' ? 200 : 503

    res.status(statusCode).json(health)
  })
)

// GET /health/circuit-breakers - Circuit breaker status
router.get(
  '/circuit-breakers',
  asyncHandler(async (req, res) => {
    const circuitBreakers = CircuitBreakerRegistry.getInstance().getAllStats()

    res.json({
      circuitBreakers,
      timestamp: new Date(),
    })
  })
)

// GET /health/errors - Error monitoring information
router.get(
  '/errors',
  asyncHandler(async (req, res) => {
    const errorMonitor = ErrorMonitoringService.getInstance()
    const metrics = errorMonitor.getMetrics()
    const recentErrors = errorMonitor.getRecentErrors(20)

    res.json({
      metrics,
      recentErrors,
      timestamp: new Date(),
    })
  })
)

// GET /health/errors/unresolved - Unresolved errors
router.get(
  '/errors/unresolved',
  asyncHandler(async (req, res) => {
    const errorMonitor = ErrorMonitoringService.getInstance()
    const unresolvedErrors = errorMonitor.getUnresolvedErrors()

    res.json({
      count: unresolvedErrors.length,
      errors: unresolvedErrors,
      timestamp: new Date(),
    })
  })
)

// POST /health/errors/:errorId/resolve - Mark error as resolved
router.post(
  '/errors/:errorId/resolve',
  asyncHandler(async (req, res) => {
    const { errorId } = req.params
    const errorMonitor = ErrorMonitoringService.getInstance()

    const resolved = errorMonitor.resolveError(errorId)

    if (resolved) {
      res.json({
        success: true,
        message: `Error ${errorId} marked as resolved`,
        timestamp: new Date(),
      })
    } else {
      res.status(404).json({
        success: false,
        error: 'Error not found',
        timestamp: new Date(),
      })
    }
  })
)

// POST /health/circuit-breakers/:name/reset - Reset circuit breaker
router.post(
  '/circuit-breakers/:name/reset',
  asyncHandler(async (req, res) => {
    const { name } = req.params
    const registry = CircuitBreakerRegistry.getInstance()
    const breaker = registry.get(name)

    if (!breaker) {
      return res.status(404).json({
        success: false,
        error: 'Circuit breaker not found',
        timestamp: new Date(),
      })
    }

    breaker.forceClose()

    logger.info(`Circuit breaker ${name} manually reset`)

    res.json({
      success: true,
      message: `Circuit breaker ${name} has been reset`,
      timestamp: new Date(),
    })
  })
)

// GET /health/readiness - Kubernetes readiness probe
router.get(
  '/readiness',
  asyncHandler(async (req, res) => {
    const health = await healthMonitor.performHealthCheck()

    // System is ready if it's healthy or degraded (but not unhealthy)
    const isReady = health.status !== 'unhealthy'

    if (isReady) {
      res.status(200).json({
        status: 'ready',
        timestamp: new Date(),
      })
    } else {
      res.status(503).json({
        status: 'not ready',
        reason: 'System health check failed',
        timestamp: new Date(),
      })
    }
  })
)

// GET /health/liveness - Kubernetes liveness probe
router.get(
  '/liveness',
  asyncHandler(async (req, res) => {
    // Simple liveness check - just verify the process is running
    res.status(200).json({
      status: 'alive',
      uptime: process.uptime(),
      timestamp: new Date(),
    })
  })
)

export default router
