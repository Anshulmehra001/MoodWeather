import { logger } from './logger.js'

export enum CircuitState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN',
}

export interface CircuitBreakerOptions {
  failureThreshold: number
  recoveryTimeout: number
  monitoringPeriod: number
  expectedErrors?: string[]
}

export interface CircuitBreakerStats {
  state: CircuitState
  failureCount: number
  successCount: number
  lastFailureTime?: Date
  nextAttemptTime?: Date
}

export class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED
  private failureCount = 0
  private successCount = 0
  private lastFailureTime?: Date
  private nextAttemptTime?: Date
  private readonly options: Required<CircuitBreakerOptions>

  constructor(
    private readonly name: string,
    options: CircuitBreakerOptions
  ) {
    this.options = {
      failureThreshold: options.failureThreshold,
      recoveryTimeout: options.recoveryTimeout,
      monitoringPeriod: options.monitoringPeriod,
      expectedErrors: options.expectedErrors || [],
    }

    logger.info(`Circuit breaker initialized: ${name}`, {
      failureThreshold: this.options.failureThreshold,
      recoveryTimeout: this.options.recoveryTimeout,
    })
  }

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === CircuitState.OPEN) {
      if (this.shouldAttemptReset()) {
        this.state = CircuitState.HALF_OPEN
        logger.info(`Circuit breaker ${this.name} transitioning to HALF_OPEN`)
      } else {
        const error = new Error(`Circuit breaker ${this.name} is OPEN`)
        logger.warn(`Circuit breaker ${this.name} rejected request - circuit is OPEN`)
        throw error
      }
    }

    try {
      const result = await operation()
      this.onSuccess()
      return result
    } catch (error) {
      this.onFailure(error as Error)
      throw error
    }
  }

  private shouldAttemptReset(): boolean {
    return this.nextAttemptTime !== undefined && new Date() >= this.nextAttemptTime
  }

  private onSuccess(): void {
    this.successCount++

    if (this.state === CircuitState.HALF_OPEN) {
      this.reset()
      logger.info(`Circuit breaker ${this.name} reset to CLOSED after successful request`)
    }
  }

  private onFailure(error: Error): void {
    // Check if this is an expected error that shouldn't count as failure
    const isExpectedError = this.options.expectedErrors.some(
      (expectedError) => error.message.includes(expectedError) || error.name === expectedError
    )

    if (isExpectedError) {
      logger.debug(`Circuit breaker ${this.name} ignoring expected error: ${error.message}`)
      return
    }

    this.failureCount++
    this.lastFailureTime = new Date()

    logger.warn(`Circuit breaker ${this.name} recorded failure`, {
      failureCount: this.failureCount,
      threshold: this.options.failureThreshold,
      error: error.message,
    })

    if (this.failureCount >= this.options.failureThreshold) {
      this.trip()
    }
  }

  private trip(): void {
    this.state = CircuitState.OPEN
    this.nextAttemptTime = new Date(Date.now() + this.options.recoveryTimeout)

    logger.error(`Circuit breaker ${this.name} TRIPPED - circuit is now OPEN`, {
      failureCount: this.failureCount,
      nextAttemptTime: this.nextAttemptTime,
    })
  }

  private reset(): void {
    this.state = CircuitState.CLOSED
    this.failureCount = 0
    this.successCount = 0
    this.lastFailureTime = undefined
    this.nextAttemptTime = undefined
  }

  getStats(): CircuitBreakerStats {
    return {
      state: this.state,
      failureCount: this.failureCount,
      successCount: this.successCount,
      lastFailureTime: this.lastFailureTime,
      nextAttemptTime: this.nextAttemptTime,
    }
  }

  forceOpen(): void {
    this.state = CircuitState.OPEN
    this.nextAttemptTime = new Date(Date.now() + this.options.recoveryTimeout)
    logger.warn(`Circuit breaker ${this.name} manually opened`)
  }

  forceClose(): void {
    this.reset()
    logger.info(`Circuit breaker ${this.name} manually closed`)
  }

  isOpen(): boolean {
    return this.state === CircuitState.OPEN
  }

  isClosed(): boolean {
    return this.state === CircuitState.CLOSED
  }

  isHalfOpen(): boolean {
    return this.state === CircuitState.HALF_OPEN
  }
}

// Circuit breaker registry for managing multiple circuit breakers
export class CircuitBreakerRegistry {
  private static instance: CircuitBreakerRegistry
  private breakers = new Map<string, CircuitBreaker>()

  static getInstance(): CircuitBreakerRegistry {
    if (!CircuitBreakerRegistry.instance) {
      CircuitBreakerRegistry.instance = new CircuitBreakerRegistry()
    }
    return CircuitBreakerRegistry.instance
  }

  register(name: string, options: CircuitBreakerOptions): CircuitBreaker {
    if (this.breakers.has(name)) {
      return this.breakers.get(name)!
    }

    const breaker = new CircuitBreaker(name, options)
    this.breakers.set(name, breaker)
    return breaker
  }

  get(name: string): CircuitBreaker | undefined {
    return this.breakers.get(name)
  }

  getAll(): Map<string, CircuitBreaker> {
    return new Map(this.breakers)
  }

  getAllStats(): Record<string, CircuitBreakerStats> {
    const stats: Record<string, CircuitBreakerStats> = {}
    for (const [name, breaker] of this.breakers) {
      stats[name] = breaker.getStats()
    }
    return stats
  }

  remove(name: string): boolean {
    return this.breakers.delete(name)
  }

  clear(): void {
    this.breakers.clear()
  }
}
