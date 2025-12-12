import { logger } from '../utils/logger.js'

export interface PerformanceConfig {
  maxConcurrentRequests: number
  requestTimeoutMs: number
  progressiveLoadingThreshold: number
  compressionEnabled: boolean
}

export interface LoadingStrategy {
  priority: 'high' | 'medium' | 'low'
  batchSize: number
  delayMs: number
}

export interface PerformanceMetrics {
  requestCount: number
  averageResponseTime: number
  successRate: number
  errorCount: number
  lastUpdated: Date
}

export class PerformanceOptimizer {
  private config: PerformanceConfig
  private activeRequests = new Set<string>()
  private requestQueue: Array<{
    id: string
    priority: 'high' | 'medium' | 'low'
    callback: () => Promise<any>
  }> = []
  private metrics: PerformanceMetrics = {
    requestCount: 0,
    averageResponseTime: 0,
    successRate: 100,
    errorCount: 0,
    lastUpdated: new Date(),
  }
  private responseTimes: number[] = []

  constructor(
    config: PerformanceConfig = {
      maxConcurrentRequests: 10,
      requestTimeoutMs: 5000,
      progressiveLoadingThreshold: 100,
      compressionEnabled: true,
    }
  ) {
    this.config = config
  }

  /**
   * Optimize data loading based on connection speed and system load
   */
  async optimizeDataLoading<T>(
    dataLoader: () => Promise<T>,
    strategy: LoadingStrategy = { priority: 'medium', batchSize: 10, delayMs: 0 }
  ): Promise<T> {
    const requestId = this.generateRequestId()

    // Check if we should queue the request due to load
    if (this.shouldQueueRequest(strategy.priority)) {
      return this.queueRequest(requestId, strategy.priority, dataLoader)
    }

    return this.executeRequest(requestId, dataLoader)
  }

  /**
   * Implement progressive loading for slow connections
   */
  async progressiveLoad<T>(
    dataChunks: Array<() => Promise<T>>,
    onChunkLoaded?: (chunk: T, index: number) => void
  ): Promise<T[]> {
    const results: T[] = []

    // For slow connections, load data progressively
    if (this.isSlowConnection()) {
      for (let i = 0; i < dataChunks.length; i++) {
        const startTime = Date.now()
        try {
          const chunk = await this.executeRequest(`progressive-${i}`, dataChunks[i])
          results.push(chunk)

          if (onChunkLoaded) {
            onChunkLoaded(chunk, i)
          }

          // Add delay between chunks for slow connections
          if (i < dataChunks.length - 1) {
            await this.delay(this.calculateProgressiveDelay())
          }
        } catch (error) {
          logger.error(`Progressive loading failed for chunk ${i}:`, error)
          throw error
        }
      }
    } else {
      // For fast connections, load in parallel with batching
      const batchSize = Math.min(this.config.maxConcurrentRequests, dataChunks.length)
      for (let i = 0; i < dataChunks.length; i += batchSize) {
        const batch = dataChunks.slice(i, i + batchSize)
        const batchPromises = batch.map((loader, index) =>
          this.executeRequest(`batch-${i + index}`, loader)
        )

        const batchResults = await Promise.all(batchPromises)
        results.push(...batchResults)

        // Notify for each chunk in the batch
        if (onChunkLoaded) {
          batchResults.forEach((chunk, index) => {
            onChunkLoaded(chunk, i + index)
          })
        }
      }
    }

    return results
  }

  /**
   * Optimize data based on connection speed
   */
  optimizeForConnection<T>(data: T): T {
    if (this.isSlowConnection()) {
      // For slow connections, compress or reduce data
      return this.compressData(data)
    }

    return data
  }

  /**
   * Get current performance metrics
   */
  getPerformanceMetrics(): PerformanceMetrics {
    return { ...this.metrics }
  }

  /**
   * Check if system is under heavy load
   */
  isUnderHeavyLoad(): boolean {
    return this.activeRequests.size >= this.config.maxConcurrentRequests * 0.8
  }

  /**
   * Get optimal batch size based on current performance
   */
  getOptimalBatchSize(): number {
    if (this.isSlowConnection()) {
      return Math.max(1, Math.floor(this.config.maxConcurrentRequests / 4))
    }

    if (this.isUnderHeavyLoad()) {
      return Math.max(1, Math.floor(this.config.maxConcurrentRequests / 2))
    }

    return this.config.maxConcurrentRequests
  }

  /**
   * Clear performance metrics
   */
  clearMetrics(): void {
    this.metrics = {
      requestCount: 0,
      averageResponseTime: 0,
      successRate: 100,
      errorCount: 0,
      lastUpdated: new Date(),
    }
    this.responseTimes = []
  }

  private async executeRequest<T>(requestId: string, loader: () => Promise<T>): Promise<T> {
    this.activeRequests.add(requestId)
    const startTime = Date.now()

    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout')), this.config.requestTimeoutMs)
      })

      const result = await Promise.race([loader(), timeoutPromise])

      const responseTime = Date.now() - startTime
      this.updateMetrics(responseTime, true)

      return result
    } catch (error) {
      const responseTime = Date.now() - startTime
      this.updateMetrics(responseTime, false)
      throw error
    } finally {
      this.activeRequests.delete(requestId)
    }
  }

  private shouldQueueRequest(priority: 'high' | 'medium' | 'low'): boolean {
    if (priority === 'high') {
      return false // High priority requests are never queued
    }

    return this.activeRequests.size >= this.config.maxConcurrentRequests
  }

  private async queueRequest<T>(
    requestId: string,
    priority: 'high' | 'medium' | 'low',
    loader: () => Promise<T>
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      this.requestQueue.push({
        id: requestId,
        priority,
        callback: async () => {
          try {
            const result = await this.executeRequest(requestId, loader)
            resolve(result)
          } catch (error) {
            reject(error)
          }
        },
      })

      // Sort queue by priority
      this.requestQueue.sort((a, b) => {
        const priorityOrder = { high: 0, medium: 1, low: 2 }
        return priorityOrder[a.priority] - priorityOrder[b.priority]
      })

      // Process queue if there's capacity
      setTimeout(() => this.processQueue(), 0)
    })
  }

  private processQueue(): void {
    while (
      this.requestQueue.length > 0 &&
      this.activeRequests.size < this.config.maxConcurrentRequests
    ) {
      const request = this.requestQueue.shift()
      if (request) {
        request.callback().finally(() => {
          // Process more requests when one completes
          setTimeout(() => this.processQueue(), 0)
        })
      }
    }
  }

  private isSlowConnection(): boolean {
    // Consider connection slow if average response time > threshold
    return this.metrics.averageResponseTime > this.config.progressiveLoadingThreshold
  }

  private calculateProgressiveDelay(): number {
    // Increase delay for slower connections
    const baseDelay = 50
    const slownessFactor = Math.max(
      1,
      this.metrics.averageResponseTime / this.config.progressiveLoadingThreshold
    )
    return Math.min(500, baseDelay * slownessFactor)
  }

  private compressData<T>(data: T): T {
    if (!this.config.compressionEnabled) {
      return data
    }

    // Simple compression simulation - in real implementation, this would use actual compression
    if (Array.isArray(data)) {
      // For arrays, limit the size for slow connections
      return data.slice(0, Math.max(1, Math.floor(data.length / 2))) as T
    }

    return data
  }

  private updateMetrics(responseTime: number, success: boolean): void {
    this.metrics.requestCount++
    this.responseTimes.push(responseTime)

    // Keep only last 100 response times for rolling average
    if (this.responseTimes.length > 100) {
      this.responseTimes.shift()
    }

    this.metrics.averageResponseTime =
      this.responseTimes.reduce((a, b) => a + b, 0) / this.responseTimes.length

    if (!success) {
      this.metrics.errorCount++
    }

    this.metrics.successRate =
      ((this.metrics.requestCount - this.metrics.errorCount) / this.metrics.requestCount) * 100
    this.metrics.lastUpdated = new Date()
  }

  private generateRequestId(): string {
    return `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }
}
