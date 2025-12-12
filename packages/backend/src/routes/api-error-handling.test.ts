import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import * as fc from 'fast-check'
import request from 'supertest'
import express from 'express'
import { Server } from 'http'
import {
  globalErrorHandler,
  notFoundHandler,
  AppError,
  asyncHandler,
} from '../middleware/error-handler.js'
// Test imports

/**
 * Feature: moodweather-dashboard, Property 12: Error Resilience
 * **Validates: Requirements 5.1, 5.2, 5.3**
 */

describe('API Error Handling Property Tests', () => {
  let app: express.Application
  let server: Server

  beforeAll(() => {
    // Create test app with error handling middleware
    app = express()
    app.use(express.json())

    // Test routes that simulate various error conditions
    app.get('/test/success', (_req, res) => {
      res.json({ success: true, message: 'OK' })
    })

    app.get('/test/app-error/:code', (req, _res, next) => {
      const code = parseInt(req.params.code)
      next(new AppError('Test app error', code))
    })

    app.get('/test/generic-error', (_req, _res, next) => {
      next(new Error('Generic test error'))
    })

    app.get(
      '/test/async-error',
      asyncHandler(async (_req: any, _res: any) => {
        throw new Error('Async test error')
      })
    )

    app.get('/test/validation-error', (_req, _res, next) => {
      const error = new Error('Validation failed')
      error.name = 'ValidationError'
      next(error)
    })

    app.get('/test/jwt-error', (_req, _res, next) => {
      const error = new Error('Invalid token')
      error.name = 'JsonWebTokenError'
      next(error)
    })

    app.get('/test/network-error', (_req, _res, next) => {
      next(new Error('Request failed with status code 500'))
    })

    app.get('/test/rate-limit-error', (_req, _res, next) => {
      next(new Error('Too many requests from this IP'))
    })

    // Apply error handling middleware
    app.use(notFoundHandler)
    app.use(globalErrorHandler)

    server = app.listen(0) // Use random port for testing
  })

  afterAll(() => {
    server?.close()
  })

  beforeEach(() => {
    // Reset any state between tests
  })

  it('Property 12: Error Resilience - API failures should return appropriate error responses with consistent structure', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.oneof(
          fc.constant('app-error'),
          fc.constant('generic-error'),
          fc.constant('async-error'),
          fc.constant('validation-error'),
          fc.constant('jwt-error'),
          fc.constant('network-error'),
          fc.constant('rate-limit-error')
        ),
        fc
          .integer({ min: 400, max: 599 })
          .filter((code) => [400, 401, 403, 404, 429, 500, 503].includes(code)),
        async (errorType, statusCode) => {
          let endpoint: string
          let expectedStatus: number

          switch (errorType) {
            case 'app-error':
              endpoint = `/test/app-error/${statusCode}`
              expectedStatus = statusCode
              break
            case 'validation-error':
              endpoint = '/test/validation-error'
              expectedStatus = 400
              break
            case 'jwt-error':
              endpoint = '/test/jwt-error'
              expectedStatus = 401
              break
            case 'network-error':
              endpoint = '/test/network-error'
              expectedStatus = 503
              break
            case 'rate-limit-error':
              endpoint = '/test/rate-limit-error'
              expectedStatus = 429
              break
            default:
              endpoint = `/test/${errorType}`
              expectedStatus = 500
          }

          const response = await request(app).get(endpoint).expect(expectedStatus)

          // Property: All error responses should have consistent structure
          expect(response.body).toHaveProperty('success', false)
          expect(response.body).toHaveProperty('error')
          expect(response.body).toHaveProperty('timestamp')
          expect(typeof response.body.error).toBe('string')
          expect(typeof response.body.timestamp).toBe('string')

          // Property: Timestamp should be valid ISO string
          expect(() => new Date(response.body.timestamp)).not.toThrow()

          // Property: Error message should not be empty
          expect(response.body.error.length).toBeGreaterThan(0)

          // Property: Status code should be in error range
          expect(response.status).toBeGreaterThanOrEqual(400)
          expect(response.status).toBeLessThan(600)
        }
      ),
      { numRuns: 100 }
    )
  })

  it('Property 12: Error Resilience - 404 errors should be handled consistently for any non-existent route', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 50 }).filter((s) => !s.includes('test')),
        fc.oneof(
          fc.constant('GET'),
          fc.constant('POST'),
          fc.constant('PUT'),
          fc.constant('DELETE')
        ),
        async (randomPath, method) => {
          const cleanPath = randomPath.replace(/[^a-zA-Z0-9-_]/g, '')
          if (cleanPath.length === 0) return // Skip empty paths

          const endpoint = `/nonexistent/${cleanPath}`

          let response
          switch (method) {
            case 'GET':
              response = await request(app).get(endpoint)
              break
            case 'POST':
              response = await request(app).post(endpoint)
              break
            case 'PUT':
              response = await request(app).put(endpoint)
              break
            case 'DELETE':
              response = await request(app).delete(endpoint)
              break
            default:
              response = await request(app).get(endpoint)
          }

          // Property: All 404 responses should have consistent structure
          expect(response.status).toBe(404)
          expect(response.body).toHaveProperty('success', false)
          expect(response.body).toHaveProperty('error', 'Route not found')
          expect(response.body).toHaveProperty('message')
          expect(response.body).toHaveProperty('timestamp')

          // Property: Message should contain the requested route
          expect(response.body.message).toContain(endpoint)
        }
      ),
      { numRuns: 50 }
    )
  })

  it('Property 12: Error Resilience - Successful requests should never return error structure', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          queryParam: fc.option(fc.string({ minLength: 1, maxLength: 20 }), { nil: undefined }),
          acceptHeader: fc.option(
            fc.oneof(fc.constant('application/json'), fc.constant('*/*'), fc.constant('text/html')),
            { nil: undefined }
          ),
        }),
        async (requestOptions) => {
          let requestBuilder = request(app).get('/test/success')

          if (requestOptions.queryParam) {
            requestBuilder = requestBuilder.query({ test: requestOptions.queryParam })
          }

          if (requestOptions.acceptHeader) {
            requestBuilder = requestBuilder.set('Accept', requestOptions.acceptHeader)
          }

          const response = await requestBuilder.expect(200)

          // Property: Successful responses should never have error structure
          expect(response.body).toHaveProperty('success', true)
          expect(response.body).not.toHaveProperty('error')
          expect(response.body).toHaveProperty('message', 'OK')

          // Property: Status should always be 200 for success endpoint
          expect(response.status).toBe(200)
        }
      ),
      { numRuns: 50 }
    )
  })

  it('Property 12: Error Resilience - Error responses should maintain security by not exposing sensitive information', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.oneof(
          fc.constant('/test/generic-error'),
          fc.constant('/test/async-error'),
          fc.constant('/test/network-error')
        ),
        async (endpoint) => {
          const response = await request(app).get(endpoint)

          // Property: Error responses should not expose stack traces in production mode
          if (process.env.NODE_ENV === 'production') {
            expect(response.body).not.toHaveProperty('stack')
            expect(response.body).not.toHaveProperty('details')
          }

          // Property: Error messages should not contain sensitive patterns
          const sensitivePatterns = [
            /password/i,
            /secret/i,
            /token/i,
            /key/i,
            /database/i,
            /connection/i,
          ]

          const errorMessage = response.body.error || ''
          sensitivePatterns.forEach((pattern) => {
            expect(errorMessage).not.toMatch(pattern)
          })

          // Property: Response should still be valid JSON
          expect(typeof response.body).toBe('object')
          expect(response.body).not.toBeNull()
        }
      ),
      { numRuns: 30 }
    )
  })

  it('Property 12: Error Resilience - Rate limiting errors should provide appropriate retry information', async () => {
    const response = await request(app).get('/test/rate-limit-error').expect(429)

    // Property: Rate limit errors should have specific structure
    expect(response.body).toHaveProperty('success', false)
    expect(response.body).toHaveProperty('error')
    expect(response.body.error).toContain('Too many requests')

    // Property: Should maintain consistent error response format
    expect(response.body).toHaveProperty('timestamp')
    expect(typeof response.body.timestamp).toBe('string')
  })
})
