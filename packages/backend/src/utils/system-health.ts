import { logger } from './logger.js'
import { CircuitBreakerRegistry } from './circuit-breaker.js'

export interface HealthCheck {
  name: string
  status: 'healthy' | 'unhealthy' | 'degraded'
  message?: string
  lastChecked: Date
  responseTime?: number
  metadata?: Record<string, any>
}

export interface SystemHealth {
  status: 'healthy' | 'unhealthy' | 'degraded'
  timestamp: Date
  uptime: number
  checks: HealthCheck[]
  circuitBreakers: Record<string, any>
  memory: {
    used: number
    total: number
    percentage: number
  }
  version: string
}

export type HealthCheckFunction = () => Promise<Omit<HealthCheck, 'name' | 'lastChecked'>>

export class SystemHealthMonitor {
  private static instance: SystemHealthMonitor
  private healthChecks = new Map<string, HealthCheckFunction>()
  private lastHealthCheck?: SystemHealth
  private startTime = Date.now()

  static getInstance(): SystemHealthMonitor {
    if (!SystemHealthMonitor.instance) {
      SystemHealthMonitor.instance = new SystemHealthMonitor()
    }
    return SystemHealthMonitor.instance
  }

  registerHealthCheck(name: string, checkFunction: HealthCheckFunction): void {
    this.healthChecks.set(name, checkFunction)
    logger.info(`Health check registered: ${name}`)
  }

  async performHealthCheck(): Promise<SystemHealth> {
    const startTime = Date.now()
    const checks: HealthCheck[] = []

    // Run all registered health checks
    for (const [name, checkFunction] of this.healthChecks) {
      try {
        const checkStart = Date.now()
        const result = await Promise.race([
          checkFunction(),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Health check timeout')), 5000)
          ),
        ])
        const responseTime = Date.now() - checkStart

        checks.push({
          name,
          ...result,
          lastChecked: new Date(),
          responseTime,
        })
      } catch (error) {
        checks.push({
          name,
          status: 'unhealthy',
          message: error instanceof Error ? error.message : 'Unknown error',
          lastChecked: new Date(),
        })
      }
    }

    // Get memory usage
    const memoryUsage = process.memoryUsage()
    const memory = {
      used: memoryUsage.heapUsed,
      total: memoryUsage.heapTotal,
      percentage: (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100,
    }

    // Get circuit breaker states
    const circuitBreakers = CircuitBreakerRegistry.getInstance().getAllStats()

    // Determine overall system status
    const overallStatus = this.determineOverallStatus(checks, circuitBreakers)

    const health: SystemHealth = {
      status: overallStatus,
      timestamp: new Date(),
      uptime: Date.now() - this.startTime,
      checks,
      circuitBreakers,
      memory,
      version: process.env.npm_package_version || '1.0.0',
    }

    this.lastHealthCheck = health

    // Log health status changes
    if (overallStatus !== 'healthy') {
      logger.warn('System health degraded', { status: overallStatus, checks: checks.length })
    }

    return health
  }

  private determineOverallStatus(
    checks: HealthCheck[],
    circuitBreakers: Record<string, any>
  ): 'healthy' | 'unhealthy' | 'degraded' {
    // Check if any critical services are unhealthy
    const unhealthyChecks = checks.filter((check) => check.status === 'unhealthy')
    const degradedChecks = checks.filter((check) => check.status === 'degraded')

    // Check if any circuit breakers are open
    const openCircuitBreakers = Object.values(circuitBreakers).filter(
      (breaker: any) => breaker.state === 'OPEN'
    )

    if (unhealthyChecks.length > 0 || openCircuitBreakers.length > 0) {
      return 'unhealthy'
    }

    if (degradedChecks.length > 0) {
      return 'degraded'
    }

    return 'healthy'
  }

  getLastHealthCheck(): SystemHealth | undefined {
    return this.lastHealthCheck
  }

  // Built-in health checks
  static createDatabaseHealthCheck(checkFunction: () => Promise<boolean>): HealthCheckFunction {
    return async () => {
      try {
        const isHealthy = await checkFunction()
        return {
          status: isHealthy ? 'healthy' : 'unhealthy',
          message: isHealthy ? 'Database connection successful' : 'Database connection failed',
        }
      } catch (error) {
        return {
          status: 'unhealthy',
          message: `Database error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        }
      }
    }
  }

  static createApiHealthCheck(
    apiName: string,
    checkFunction: () => Promise<{ status: number; responseTime: number }>
  ): HealthCheckFunction {
    return async () => {
      try {
        const result = await checkFunction()
        const isHealthy = result.status >= 200 && result.status < 300
        const isDegraded = result.responseTime > 5000 // 5 seconds

        return {
          status: isHealthy ? (isDegraded ? 'degraded' : 'healthy') : 'unhealthy',
          message: `${apiName} API ${isHealthy ? 'responding' : 'not responding'} (${result.status})`,
          metadata: {
            statusCode: result.status,
            responseTime: result.responseTime,
          },
        }
      } catch (error) {
        return {
          status: 'unhealthy',
          message: `${apiName} API error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        }
      }
    }
  }

  static createMemoryHealthCheck(thresholdPercentage: number = 90): HealthCheckFunction {
    return async () => {
      const memoryUsage = process.memoryUsage()
      const percentage = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100

      let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy'
      let message = `Memory usage: ${percentage.toFixed(1)}%`

      if (percentage > thresholdPercentage) {
        status = 'unhealthy'
        message += ' (Critical)'
      } else if (percentage > thresholdPercentage * 0.8) {
        status = 'degraded'
        message += ' (High)'
      }

      return {
        status,
        message,
        metadata: {
          heapUsed: memoryUsage.heapUsed,
          heapTotal: memoryUsage.heapTotal,
          percentage,
        },
      }
    }
  }

  static createDiskSpaceHealthCheck(
    path: string = '/',
    thresholdPercentage: number = 90
  ): HealthCheckFunction {
    return async () => {
      try {
        const fs = await import('fs')
        const stats = await fs.promises.statfs(path)
        const total = stats.blocks * stats.bsize
        const free = stats.bavail * stats.bsize
        const used = total - free
        const percentage = (used / total) * 100

        let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy'
        let message = `Disk usage: ${percentage.toFixed(1)}%`

        if (percentage > thresholdPercentage) {
          status = 'unhealthy'
          message += ' (Critical)'
        } else if (percentage > thresholdPercentage * 0.8) {
          status = 'degraded'
          message += ' (High)'
        }

        return {
          status,
          message,
          metadata: {
            total,
            used,
            free,
            percentage,
          },
        }
      } catch (error) {
        return {
          status: 'unhealthy',
          message: `Disk check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        }
      }
    }
  }
}
