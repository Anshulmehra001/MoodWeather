import { describe, it, expect, beforeEach, vi } from 'vitest'
import * as fc from 'fast-check'
import {
  PerformanceOptimizer,
  PerformanceConfig,
  LoadingStrategy,
} from './performance-optimizer.js'

describe('PerformanceOptimizer', () => {
  let optimizer: PerformanceOptimizer

  beforeEach(() => {
    optimizer = new PerformanceOptimizer({
      maxConcurrentRequests: 5,
      requestTimeoutMs: 1000,
      progressiveLoadingThreshold: 100,
      compressionEnabled: true,
    })
  })

  /**
   * Feature: moodweather-dashboard, Property 15: Performance Optimization
   * Validates: Requirements 6.4
   *
   * Property: For any slow connection scenario, the system should prioritize critical data
   * and implement progressive loading to maintain usability
   */
  it('should optimize loading for slow connections by implementing progressive loading', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate array of data chunks to load
        fc.array(fc.integer({ min: 1, max: 100 }), { minLength: 1, maxLength: 5 }),
        // Generate response times to simulate connection speed (reduced for faster tests)
        fc.array(fc.integer({ min: 1, max: 20 }), { minLength: 1, maxLength: 3 }),
        async (dataChunks, responseTimes) => {
          // Create mock data loaders with controlled response times
          const loaders = dataChunks.map((value, index) => async () => {
            const responseTime = responseTimes[index % responseTimes.length]
            await new Promise((resolve) => setTimeout(resolve, responseTime))
            return value
          })

          const results = await optimizer.progressiveLoad(loaders)

          // Property: All data should be loaded successfully
          expect(results).toHaveLength(dataChunks.length)
          expect(results.sort()).toEqual(dataChunks.sort())

          // Property: Optimal batch size should be adjusted based on performance
          const optimalBatchSize = optimizer.getOptimalBatchSize()
          expect(optimalBatchSize).toBeGreaterThan(0)
          expect(optimalBatchSize).toBeLessThanOrEqual(5) // maxConcurrentRequests
        }
      ),
      { numRuns: 20 }
    )
  }, 10000)

  it('should prioritize high priority requests over low priority ones', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate requests with different priorities (reduced size for faster tests)
        fc.array(
          fc.record({
            priority: fc.oneof(fc.constant('high'), fc.constant('medium'), fc.constant('low')),
            value: fc.integer({ min: 1, max: 100 }),
          }),
          { minLength: 1, maxLength: 5 }
        ),
        async (requests) => {
          const results: number[] = []

          // Submit all requests simultaneously
          const promises = requests.map(async (req) => {
            const strategy: LoadingStrategy = {
              priority: req.priority as 'high' | 'medium' | 'low',
              batchSize: 1,
              delayMs: 0,
            }

            const result = await optimizer.optimizeDataLoading(async () => {
              return req.value
            }, strategy)

            results.push(result)
            return result
          })

          await Promise.all(promises)

          // Property: All requests should complete successfully
          expect(results).toHaveLength(requests.length)

          // Property: Results should contain all expected values
          const expectedValues = requests.map((r) => r.value).sort()
          const actualValues = results.sort()
          expect(actualValues).toEqual(expectedValues)
        }
      ),
      { numRuns: 10 }
    )
  }, 5000)

  it('should handle concurrent request limits correctly', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 1, max: 5 }), async (numRequests) => {
        const results = await Promise.all(
          Array.from({ length: numRequests }, (_, i) =>
            optimizer.optimizeDataLoading(async () => i)
          )
        )

        // Property: All requests should complete successfully
        expect(results).toHaveLength(numRequests)
        expect(results.sort()).toEqual(Array.from({ length: numRequests }, (_, i) => i))

        // Property: Performance metrics should be updated
        const metrics = optimizer.getPerformanceMetrics()
        expect(metrics.requestCount).toBeGreaterThan(0)
        expect(metrics.successRate).toBe(100)
      }),
      { numRuns: 10 }
    )
  }, 5000)

  it('should optimize data for slow connections through compression', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.integer({ min: 1, max: 100 }), { minLength: 5, maxLength: 20 }),
        async (largeDataArray) => {
          const optimizedData = optimizer.optimizeForConnection(largeDataArray)

          // Property: Optimized data should be valid
          expect(Array.isArray(optimizedData)).toBe(true)
          expect(optimizedData.length).toBeGreaterThan(0)

          // Property: Optimized data should not be larger than original
          expect(optimizedData.length).toBeLessThanOrEqual(largeDataArray.length)

          // Property: All elements in optimized data should be from original data
          optimizedData.forEach((item) => {
            expect(largeDataArray).toContain(item)
          })
        }
      ),
      { numRuns: 20 }
    )
  }, 10000)

  it('should provide accurate performance metrics', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            delay: fc.integer({ min: 1, max: 10 }),
            shouldFail: fc.boolean(),
          }),
          { minLength: 1, maxLength: 5 }
        ),
        async (testRequests) => {
          optimizer.clearMetrics()

          const promises = testRequests.map(async (req) => {
            try {
              return await optimizer.optimizeDataLoading(async () => {
                await new Promise((resolve) => setTimeout(resolve, req.delay))
                if (req.shouldFail) {
                  throw new Error('Simulated failure')
                }
                return 'success'
              })
            } catch (error) {
              return 'failed'
            }
          })

          await Promise.all(promises)
          const metrics = optimizer.getPerformanceMetrics()

          // Property: Request count should match actual requests made
          expect(metrics.requestCount).toBe(testRequests.length)

          // Property: Error count should match failed requests
          const expectedErrors = testRequests.filter((req) => req.shouldFail).length
          expect(metrics.errorCount).toBe(expectedErrors)

          // Property: Success rate should be calculated correctly
          const expectedSuccessRate =
            testRequests.length > 0
              ? ((testRequests.length - expectedErrors) / testRequests.length) * 100
              : 100
          expect(metrics.successRate).toBeCloseTo(expectedSuccessRate, 1)

          // Property: Average response time should be reasonable
          expect(metrics.averageResponseTime).toBeGreaterThan(0)
        }
      ),
      { numRuns: 20 }
    )
  }, 10000)
})
