import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import { createServer } from 'http'
import { Server } from 'socket.io'
import dotenv from 'dotenv'
import { logger } from './utils/logger.js'
import { productionLogger, requestLogger } from './utils/production-logger.js'
import {
  metricsMiddleware,
  startMetricsReporting,
  getHealthStatus,
} from './middleware/monitoring.js'
import { compressionMiddleware, responseOptimization } from './middleware/compression.js'
import { cacheManager } from './utils/cache-manager.js'
import { createWeatherManager, getWeatherManager } from './services/weather-manager.js'
import { MusicManager } from './services/music-manager.js'
import { SystemHealthMonitor } from './utils/system-health.js'
import { ErrorMonitoringService } from './services/error-monitoring.js'
import { WeatherService } from './services/weather-service.js'
import { MusicService } from './services/music-service.js'

// Import middleware
import { apiLimiter, wsConnectionLimiter } from './middleware/rate-limiter.js'
import { globalErrorHandler, notFoundHandler } from './middleware/error-handler.js'
import { apiKeyAuth } from './middleware/auth.js'

// Import routes
import weatherRoutes from './routes/weather.js'
import musicRoutes from './routes/music.js'
import correlationRoutes from './routes/correlations.js'
import insightsRoutes from './routes/insights.js'
import healthRoutes, { initializeHealthChecks } from './routes/health.js'

// Import WebSocket handlers
import { setupWebSocketHandlers, getConnectionStats } from './websocket/handlers.js'

// Load environment variables
dotenv.config()

const app = express()
const server = createServer(app)
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
})

const PORT = process.env.PORT || 3001

// Middleware
app.use(helmet())

// Production logging and monitoring
if (process.env.NODE_ENV === 'production') {
  app.use(requestLogger)
  app.use(metricsMiddleware)
  app.use(compressionMiddleware)
  app.use(responseOptimization)
}

app.use(
  cors({
    origin:
      process.env.CORS_ORIGIN?.split(',') || process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: process.env.CORS_CREDENTIALS === 'true',
  })
)

// Use production logger in production, regular logger in development
const loggerStream =
  process.env.NODE_ENV === 'production'
    ? { write: (message: string) => productionLogger.info(message.trim()) }
    : { write: (message: string) => logger.info(message.trim()) }

app.use(morgan('combined', { stream: loggerStream }))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// Request ID middleware for tracking
app.use((req, res, next) => {
  req.headers['x-request-id'] =
    req.headers['x-request-id'] ||
    `req_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`
  res.setHeader('X-Request-ID', req.headers['x-request-id'])
  next()
})

// Error monitoring middleware
app.use((req, res, next) => {
  const originalSend = res.send
  res.send = function (data) {
    // Monitor API errors
    if (res.statusCode >= 400) {
      ErrorMonitoringService.recordApiError(
        req.route?.path || req.path,
        new Error(`HTTP ${res.statusCode}: ${req.method} ${req.path}`),
        {
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          userAgent: req.get('User-Agent'),
          ip: req.ip,
        }
      )
    }
    return originalSend.call(this, data)
  }
  next()
})

// Health check endpoint
app.get('/health', (_req, res) => {
  const healthStatus = getHealthStatus()
  const statusCode = healthStatus.status === 'healthy' ? 200 : 503
  res.status(statusCode).json(healthStatus)
})

// Metrics endpoint for Prometheus
app.get('/metrics', (_req, res) => {
  const healthStatus = getHealthStatus()
  const connectionStats = getConnectionStats()

  // Simple Prometheus-style metrics
  const metrics = [
    `# HELP moodweather_requests_total Total number of HTTP requests`,
    `# TYPE moodweather_requests_total counter`,
    `moodweather_requests_total ${healthStatus.requests.total}`,
    ``,
    `# HELP moodweather_request_errors_total Total number of HTTP request errors`,
    `# TYPE moodweather_request_errors_total counter`,
    `moodweather_request_errors_total ${healthStatus.requests.errors}`,
    ``,
    `# HELP moodweather_response_time_ms Average response time in milliseconds`,
    `# TYPE moodweather_response_time_ms gauge`,
    `moodweather_response_time_ms ${healthStatus.requests.averageResponseTime}`,
    ``,
    `# HELP moodweather_memory_usage_bytes Memory usage in bytes`,
    `# TYPE moodweather_memory_usage_bytes gauge`,
    `moodweather_memory_usage_bytes{type="rss"} ${healthStatus.memory.rss * 1024 * 1024}`,
    `moodweather_memory_usage_bytes{type="heap_used"} ${healthStatus.memory.heapUsed * 1024 * 1024}`,
    `moodweather_memory_usage_bytes{type="heap_total"} ${healthStatus.memory.heapTotal * 1024 * 1024}`,
    ``,
    `# HELP moodweather_websocket_connections Current WebSocket connections`,
    `# TYPE moodweather_websocket_connections gauge`,
    `moodweather_websocket_connections ${connectionStats.totalConnections}`,
    ``,
  ].join('\n')

  res.set('Content-Type', 'text/plain')
  res.send(metrics)
})

// API status endpoint with authentication
app.get('/api/status', apiKeyAuth, (_req, res) => {
  const memoryUsage = process.memoryUsage()
  const connectionStats = getConnectionStats()

  res.json({
    success: true,
    data: {
      service: 'moodweather-backend',
      status: 'operational',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      uptime: process.uptime(),
      memory: {
        used: Math.round(memoryUsage.heapUsed / 1024 / 1024),
        total: Math.round(memoryUsage.heapTotal / 1024 / 1024),
        external: Math.round(memoryUsage.external / 1024 / 1024),
      },
      websocket: connectionStats,
    },
  })
})

// Apply global rate limiting to all API routes
app.use('/api', apiLimiter)

// API Routes
app.use('/api/health', healthRoutes)
app.use('/api/weather', weatherRoutes)
app.use('/api/music', musicRoutes)
app.use('/api/correlations', correlationRoutes)
app.use('/api/insights', insightsRoutes)

// WebSocket connection rate limiting
app.use('/socket.io/', wsConnectionLimiter)

// Setup WebSocket handlers
setupWebSocketHandlers(io)

// Error handling middleware (must be last)
app.use(notFoundHandler)
app.use(globalErrorHandler)

// Initialize services
async function initializeServices() {
  try {
    // Check if demo mode is enabled
    const isDemoMode = process.env.DEMO_MODE === 'true'

    if (isDemoMode) {
      logger.info('🎭 Running in DEMO MODE - using mock data, no external APIs required')
      logger.info('✅ Demo services initialized successfully')
      return
    }

    // Initialize Error Monitoring
    const errorMonitor = ErrorMonitoringService.getInstance()
    logger.info('✅ Error monitoring initialized')

    // Initialize Weather Manager (only if not in demo mode)
    const weatherApiKey = process.env.OPENWEATHER_API_KEY
    let weatherService: WeatherService | null = null

    if (!weatherApiKey) {
      logger.warn('OPENWEATHER_API_KEY not found in environment variables')
      // Don't record as error in demo mode
      if (!isDemoMode) {
        ErrorMonitoringService.recordSystemError('weather-service', new Error('Missing API key'))
      }
    } else {
      const redisUrl = process.env.ENABLE_REDIS === 'true' ? process.env.REDIS_URL : undefined
      weatherService = new WeatherService(weatherApiKey, redisUrl)
      const weatherManager = createWeatherManager(weatherApiKey, redisUrl)
      await weatherManager.initialize()
      logger.info('✅ Weather service initialized successfully')
    }

    // Initialize Music Manager (only if not in demo mode)
    const spotifyClientId = process.env.SPOTIFY_CLIENT_ID
    const spotifyClientSecret = process.env.SPOTIFY_CLIENT_SECRET
    let musicService: MusicService | null = null

    if (!spotifyClientId || !spotifyClientSecret) {
      logger.warn('Spotify credentials not found in environment variables')
      // Don't record as error in demo mode
      if (!isDemoMode) {
        ErrorMonitoringService.recordSystemError(
          'music-service',
          new Error('Missing Spotify credentials')
        )
      }
    } else {
      const redisUrl = process.env.ENABLE_REDIS === 'true' ? process.env.REDIS_URL : undefined
      musicService = new MusicService(redisUrl)
      const musicManager = MusicManager.getInstance()
      await musicManager.initialize()
      logger.info('✅ Music service initialized successfully')
    }

    // Initialize health checks
    if (weatherService && musicService) {
      initializeHealthChecks(weatherService, musicService)
      logger.info('✅ Health monitoring initialized')
    }

    // Perform initial health check
    const healthMonitor = SystemHealthMonitor.getInstance()
    const initialHealth = await healthMonitor.performHealthCheck()
    logger.info(`🏥 Initial system health: ${initialHealth.status}`)
  } catch (error) {
    logger.error('❌ Failed to initialize services:', error)
    ErrorMonitoringService.recordSystemError('server', error as Error)
  }
}

server.listen(PORT, async () => {
  const currentLogger = process.env.NODE_ENV === 'production' ? productionLogger : logger

  currentLogger.info(`🚀 MoodWeather Backend server running on port ${PORT}`)
  currentLogger.info(`📊 Environment: ${process.env.NODE_ENV || 'development'}`)

  // Start metrics reporting in production
  if (process.env.NODE_ENV === 'production') {
    startMetricsReporting()
    cacheManager.startCleanup()
    currentLogger.info('📊 Production monitoring started')
  }

  // Initialize services after server starts
  await initializeServices()
})

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  logger.info(`${signal} received, shutting down gracefully...`)
  try {
    // Close server
    server.close(() => {
      logger.info('HTTP server closed')
    })

    // Shutdown services
    const weatherManager = getWeatherManager()
    await weatherManager.shutdown()

    const musicManager = MusicManager.getInstance()
    await musicManager.shutdown()

    logger.info('✅ Graceful shutdown completed')
  } catch (error) {
    logger.error('❌ Error during shutdown:', error)
    ErrorMonitoringService.recordSystemError('server', error as Error)
  }
  process.exit(0)
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'))
process.on('SIGINT', () => gracefulShutdown('SIGINT'))

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error)
  ErrorMonitoringService.recordSystemError('server', error)
  process.exit(1)
})

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason)
  ErrorMonitoringService.recordSystemError('server', new Error(`Unhandled Rejection: ${reason}`))
})

// Export app for testing
export default app
