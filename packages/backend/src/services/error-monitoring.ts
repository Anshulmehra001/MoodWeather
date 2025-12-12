import { logger } from '../utils/logger.js'
import { CircuitBreakerRegistry } from '../utils/circuit-breaker.js'
import { SystemHealthMonitor } from '../utils/system-health.js'

export interface ErrorMetrics {
  totalErrors: number
  errorsByType: Record<string, number>
  errorsByService: Record<string, number>
  recentErrors: ErrorEvent[]
  errorRate: number // errors per minute
  lastReset: Date
}

export interface ErrorEvent {
  id: string
  timestamp: Date
  type: string
  service: string
  message: string
  stack?: string
  metadata?: Record<string, any>
  severity: 'low' | 'medium' | 'high' | 'critical'
  resolved: boolean
}

export interface AlertRule {
  name: string
  condition: (metrics: ErrorMetrics) => boolean
  message: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  cooldown: number // minutes
  lastTriggered?: Date
}

export class ErrorMonitoringService {
  private static instance: ErrorMonitoringService
  private metrics: ErrorMetrics
  private alertRules: AlertRule[] = []
  private readonly maxRecentErrors = 100
  private readonly metricsResetInterval = 60 * 60 * 1000 // 1 hour

  private constructor() {
    this.metrics = {
      totalErrors: 0,
      errorsByType: {},
      errorsByService: {},
      recentErrors: [],
      errorRate: 0,
      lastReset: new Date(),
    }

    // Set up default alert rules
    this.setupDefaultAlertRules()

    // Reset metrics periodically
    setInterval(() => this.resetMetrics(), this.metricsResetInterval)
  }

  static getInstance(): ErrorMonitoringService {
    if (!ErrorMonitoringService.instance) {
      ErrorMonitoringService.instance = new ErrorMonitoringService()
    }
    return ErrorMonitoringService.instance
  }

  private setupDefaultAlertRules(): void {
    this.alertRules = [
      {
        name: 'High Error Rate',
        condition: (metrics) => metrics.errorRate > 10, // More than 10 errors per minute
        message: 'System experiencing high error rate',
        severity: 'high',
        cooldown: 15, // 15 minutes
      },
      {
        name: 'Critical Service Failure',
        condition: (metrics) => {
          const criticalServices = ['weather-api', 'spotify-api']
          return criticalServices.some((service) => (metrics.errorsByService[service] || 0) > 5)
        },
        message: 'Critical service experiencing multiple failures',
        severity: 'critical',
        cooldown: 5, // 5 minutes
      },
      {
        name: 'Circuit Breaker Open',
        condition: () => {
          const breakers = CircuitBreakerRegistry.getInstance().getAllStats()
          return Object.values(breakers).some((breaker) => breaker.state === 'OPEN')
        },
        message: 'One or more circuit breakers are open',
        severity: 'high',
        cooldown: 10, // 10 minutes
      },
      {
        name: 'System Health Degraded',
        condition: () => {
          const health = SystemHealthMonitor.getInstance().getLastHealthCheck()
          return health?.status === 'unhealthy' || health?.status === 'degraded'
        },
        message: 'System health check indicates degraded performance',
        severity: 'medium',
        cooldown: 20, // 20 minutes
      },
    ]
  }

  recordError(
    type: string,
    service: string,
    message: string,
    error?: Error,
    metadata?: Record<string, any>,
    severity: 'low' | 'medium' | 'high' | 'critical' = 'medium'
  ): void {
    const errorEvent: ErrorEvent = {
      id: `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      type,
      service,
      message,
      stack: error?.stack,
      metadata,
      severity,
      resolved: false,
    }

    // Update metrics
    this.metrics.totalErrors++
    this.metrics.errorsByType[type] = (this.metrics.errorsByType[type] || 0) + 1
    this.metrics.errorsByService[service] = (this.metrics.errorsByService[service] || 0) + 1

    // Add to recent errors (maintain max size)
    this.metrics.recentErrors.unshift(errorEvent)
    if (this.metrics.recentErrors.length > this.maxRecentErrors) {
      this.metrics.recentErrors = this.metrics.recentErrors.slice(0, this.maxRecentErrors)
    }

    // Calculate error rate (errors per minute)
    const oneMinuteAgo = new Date(Date.now() - 60000)
    const recentErrorCount = this.metrics.recentErrors.filter(
      (e) => e.timestamp > oneMinuteAgo
    ).length
    this.metrics.errorRate = recentErrorCount

    // Log the error
    logger.error(`Error recorded: ${service}/${type}`, {
      errorId: errorEvent.id,
      message,
      severity,
      metadata,
      stack: error?.stack,
    })

    // Check alert rules
    this.checkAlertRules()
  }

  private checkAlertRules(): void {
    const now = new Date()

    for (const rule of this.alertRules) {
      // Check cooldown
      if (rule.lastTriggered) {
        const timeSinceLastTrigger = now.getTime() - rule.lastTriggered.getTime()
        const cooldownMs = rule.cooldown * 60 * 1000

        if (timeSinceLastTrigger < cooldownMs) {
          continue // Still in cooldown
        }
      }

      // Check condition
      if (rule.condition(this.metrics)) {
        this.triggerAlert(rule)
        rule.lastTriggered = now
      }
    }
  }

  private triggerAlert(rule: AlertRule): void {
    const alert = {
      rule: rule.name,
      message: rule.message,
      severity: rule.severity,
      timestamp: new Date(),
      metrics: { ...this.metrics },
    }

    logger.error(`ALERT TRIGGERED: ${rule.name}`, alert)

    // Here you could integrate with external alerting systems
    // like PagerDuty, Slack, email notifications, etc.
    this.sendAlert(alert)
  }

  private sendAlert(alert: any): void {
    // Placeholder for external alert integration
    // In a real implementation, you would send to:
    // - Email notifications
    // - Slack webhooks
    // - PagerDuty
    // - SMS alerts
    // - Dashboard notifications

    console.error('🚨 SYSTEM ALERT:', alert)
  }

  resolveError(errorId: string): boolean {
    const error = this.metrics.recentErrors.find((e) => e.id === errorId)
    if (error) {
      error.resolved = true
      logger.info(`Error resolved: ${errorId}`)
      return true
    }
    return false
  }

  getMetrics(): ErrorMetrics {
    return { ...this.metrics }
  }

  getRecentErrors(limit: number = 50): ErrorEvent[] {
    return this.metrics.recentErrors.slice(0, limit)
  }

  getErrorsByService(service: string): ErrorEvent[] {
    return this.metrics.recentErrors.filter((e) => e.service === service)
  }

  getErrorsByType(type: string): ErrorEvent[] {
    return this.metrics.recentErrors.filter((e) => e.type === type)
  }

  getUnresolvedErrors(): ErrorEvent[] {
    return this.metrics.recentErrors.filter((e) => !e.resolved)
  }

  private resetMetrics(): void {
    const oldMetrics = { ...this.metrics }

    this.metrics = {
      totalErrors: 0,
      errorsByType: {},
      errorsByService: {},
      recentErrors: [],
      errorRate: 0,
      lastReset: new Date(),
    }

    logger.info('Error metrics reset', {
      previousPeriod: {
        totalErrors: oldMetrics.totalErrors,
        errorRate: oldMetrics.errorRate,
        duration: new Date().getTime() - oldMetrics.lastReset.getTime(),
      },
    })
  }

  addAlertRule(rule: AlertRule): void {
    this.alertRules.push(rule)
    logger.info(`Alert rule added: ${rule.name}`)
  }

  removeAlertRule(name: string): boolean {
    const index = this.alertRules.findIndex((rule) => rule.name === name)
    if (index !== -1) {
      this.alertRules.splice(index, 1)
      logger.info(`Alert rule removed: ${name}`)
      return true
    }
    return false
  }

  getAlertRules(): AlertRule[] {
    return [...this.alertRules]
  }

  // Integration with existing error handling
  static recordApiError(service: string, error: Error, metadata?: Record<string, any>): void {
    const monitor = ErrorMonitoringService.getInstance()

    let severity: 'low' | 'medium' | 'high' | 'critical' = 'medium'
    let errorType = 'api_error'

    // Determine severity based on error type
    if (error.message.includes('timeout') || error.message.includes('ETIMEDOUT')) {
      severity = 'high'
      errorType = 'timeout_error'
    } else if (error.message.includes('ENOTFOUND') || error.message.includes('ECONNREFUSED')) {
      severity = 'critical'
      errorType = 'connection_error'
    } else if (error.message.includes('401') || error.message.includes('403')) {
      severity = 'high'
      errorType = 'auth_error'
    } else if (error.message.includes('429')) {
      severity = 'medium'
      errorType = 'rate_limit_error'
    } else if (
      error.message.includes('500') ||
      error.message.includes('502') ||
      error.message.includes('503')
    ) {
      severity = 'high'
      errorType = 'server_error'
    }

    monitor.recordError(errorType, service, error.message, error, metadata, severity)
  }

  static recordValidationError(service: string, message: string, data?: any): void {
    const monitor = ErrorMonitoringService.getInstance()
    monitor.recordError('validation_error', service, message, undefined, { data }, 'low')
  }

  static recordSystemError(service: string, error: Error, metadata?: Record<string, any>): void {
    const monitor = ErrorMonitoringService.getInstance()
    monitor.recordError('system_error', service, error.message, error, metadata, 'critical')
  }
}
