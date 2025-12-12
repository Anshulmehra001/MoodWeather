import { Request, Response, NextFunction } from 'express'
import { productionLogger, performanceMonitor } from '../utils/production-logger'

// System metrics tracking
interface SystemMetrics {
  requestCount: number
  errorCount: number
  averageResponseTime: number
  activeConnections: number
  memoryUsage: NodeJS.MemoryUsage
  uptime: number
}

class MetricsCollector {
  private metrics: SystemMetrics = {
    requestCount: 0,
    errorCount: 0,
    averageResponseTime: 0,
    activeConnections: 0,
    memoryUsage: process.memoryUsage(),
    uptime: 0,
  }

  private responseTimes: number[] = []
  private readonly maxResponseTimeHistory = 1000

  incrementRequestCount() {
    this.metrics.requestCount++
  }

  incrementErrorCount() {
    this.metrics.errorCount++
  }

  addResponseTime(time: number) {
    this.responseTimes.push(time)

    // Keep only recent response times
    if (this.responseTimes.length > this.maxResponseTimeHistory) {
      this.responseTimes.shift()
    }

    // Calculate average
    this.metrics.averageResponseTime =
      this.responseTimes.reduce((sum, time) => sum + time, 0) / this.responseTimes.length
  }

  updateSystemMetrics() {
    this.metrics.memoryUsage = process.memoryUsage()
    this.metrics.uptime = process.uptime()
  }

  getMetrics(): SystemMetrics {
    this.updateSystemMetrics()
    return { ...this.metrics }
  }

  reset() {
    this.metrics.requestCount = 0
    this.metrics.errorCount = 0
    this.responseTimes = []
    this.metrics.averageResponseTime = 0
  }
}

export const metricsCollector = new MetricsCollector()

// Metrics middleware
export const metricsMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now()

  metricsCollector.incrementRequestCount()

  res.on('finish', () => {
    const responseTime = Date.now() - startTime
    metricsCollector.addResponseTime(responseTime)

    if (res.statusCode >= 400) {
      metricsCollector.incrementErrorCount()
    }

    // Log slow requests
    if (responseTime > 1000) {
      productionLogger.warn('Slow Request', {
        method: req.method,
        url: req.url,
        responseTime: `${responseTime}ms`,
        statusCode: res.statusCode,
      })
    }
  })

  next()
}

// Health check endpoint data
export const getHealthStatus = () => {
  const metrics = metricsCollector.getMetrics()
  const memoryUsageMB = {
    rss: Math.round(metrics.memoryUsage.rss / 1024 / 1024),
    heapTotal: Math.round(metrics.memoryUsage.heapTotal / 1024 / 1024),
    heapUsed: Math.round(metrics.memoryUsage.heapUsed / 1024 / 1024),
    external: Math.round(metrics.memoryUsage.external / 1024 / 1024),
  }

  return {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: Math.round(metrics.uptime),
    memory: memoryUsageMB,
    requests: {
      total: metrics.requestCount,
      errors: metrics.errorCount,
      errorRate: metrics.requestCount > 0 ? (metrics.errorCount / metrics.requestCount) * 100 : 0,
      averageResponseTime: Math.round(metrics.averageResponseTime),
    },
    environment: process.env.NODE_ENV,
    version: process.env.npm_package_version || '1.0.0',
  }
}

// Performance monitoring for specific operations
export const monitorOperation = <T>(
  operationName: string,
  operation: () => Promise<T>
): Promise<T> => {
  const startTime = Date.now()

  return operation()
    .then((result) => {
      const duration = Date.now() - startTime
      performanceMonitor.trackApiCall(operationName, duration, true)
      return result
    })
    .catch((error) => {
      const duration = Date.now() - startTime
      performanceMonitor.trackApiCall(operationName, duration, false)
      throw error
    })
}

// Periodic metrics reporting
export const startMetricsReporting = () => {
  if (process.env.METRICS_ENABLED === 'true') {
    setInterval(() => {
      const metrics = metricsCollector.getMetrics()
      productionLogger.info('System Metrics', metrics)
    }, 60000) // Report every minute
  }
}
