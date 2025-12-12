import winston from 'winston'
import path from 'path'

// Production logging configuration
const createProductionLogger = () => {
  const logDir = process.env.LOG_FILE_PATH || './logs'

  // Define log format
  const logFormat = winston.format.combine(
    winston.format.timestamp({
      format: 'YYYY-MM-DD HH:mm:ss',
    }),
    winston.format.errors({ stack: true }),
    winston.format.json(),
    winston.format.printf(({ timestamp, level, message, stack, ...meta }) => {
      return JSON.stringify({
        timestamp,
        level,
        message,
        ...(stack && { stack }),
        ...meta,
      })
    })
  )

  // Create transports
  const transports: winston.transport[] = [
    // Console transport for development
    new winston.transports.Console({
      format: winston.format.combine(winston.format.colorize(), winston.format.simple()),
    }),
  ]

  // Add file transports for production
  if (process.env.NODE_ENV === 'production') {
    transports.push(
      // Error log file
      new winston.transports.File({
        filename: path.join(logDir, 'error.log'),
        level: 'error',
        format: logFormat,
        maxsize: 10485760, // 10MB
        maxFiles: 5,
      }),
      // Combined log file
      new winston.transports.File({
        filename: path.join(logDir, 'combined.log'),
        format: logFormat,
        maxsize: 10485760, // 10MB
        maxFiles: 10,
      })
    )
  }

  return winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: logFormat,
    transports,
    // Handle uncaught exceptions
    exceptionHandlers: [
      new winston.transports.File({
        filename: path.join(logDir, 'exceptions.log'),
      }),
    ],
    // Handle unhandled promise rejections
    rejectionHandlers: [
      new winston.transports.File({
        filename: path.join(logDir, 'rejections.log'),
      }),
    ],
  })
}

export const productionLogger = createProductionLogger()

// Request logging middleware
export const requestLogger = (req: any, res: any, next: any) => {
  const start = Date.now()

  res.on('finish', () => {
    const duration = Date.now() - start
    const logData = {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.get('User-Agent'),
      ip: req.ip || req.connection.remoteAddress,
    }

    if (res.statusCode >= 400) {
      productionLogger.warn('HTTP Request', logData)
    } else {
      productionLogger.info('HTTP Request', logData)
    }
  })

  next()
}

// Performance monitoring
export const performanceMonitor = {
  trackApiCall: (apiName: string, duration: number, success: boolean) => {
    productionLogger.info('API Performance', {
      api: apiName,
      duration: `${duration}ms`,
      success,
      timestamp: new Date().toISOString(),
    })
  },

  trackCorrelationCalculation: (cityCount: number, duration: number) => {
    productionLogger.info('Correlation Calculation', {
      cityCount,
      duration: `${duration}ms`,
      timestamp: new Date().toISOString(),
    })
  },

  trackCacheHit: (cacheKey: string, hit: boolean) => {
    productionLogger.debug('Cache Access', {
      key: cacheKey,
      hit,
      timestamp: new Date().toISOString(),
    })
  },
}

// Error tracking
export const errorTracker = {
  trackError: (error: Error, context?: any) => {
    productionLogger.error('Application Error', {
      message: error.message,
      stack: error.stack,
      context,
      timestamp: new Date().toISOString(),
    })
  },

  trackApiError: (apiName: string, error: Error, statusCode?: number) => {
    productionLogger.error('API Error', {
      api: apiName,
      message: error.message,
      statusCode,
      timestamp: new Date().toISOString(),
    })
  },
}
