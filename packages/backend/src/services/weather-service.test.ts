import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import * as fc from 'fast-check'
import { WeatherService } from './weather-service.js'
import { WeatherCondition } from '../../../shared/src/types/weather.js'

// Mock axios to avoid real API calls during testing
vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => ({
      get: vi.fn(),
    })),
  },
}))

// Mock Redis to avoid real Redis dependency during testing
vi.mock('redis', () => ({
  createClient: vi.fn(() => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
    get: vi.fn(),
    setEx: vi.fn(),
  })),
}))

describe('WeatherService', () => {
  let weatherService: WeatherService

  beforeEach(() => {
    weatherService = new WeatherService('test-api-key')
  })

  afterEach(async () => {
    await weatherService.disconnect()
  })

  describe('Property Tests', () => {
    /**
     * **Feature: moodweather-dashboard, Property 10: Weather Pattern Grouping**
     * **Validates: Requirements 4.2**
     *
     * For any weather data input, the correlation engine should group weather conditions
     * into distinct, consistent pattern categories
     */
    it('should consistently categorize weather conditions into valid enum values', () => {
      fc.assert(
        fc.property(
          // Generate arbitrary weather main conditions and descriptions
          fc.oneof(
            fc.constant('Clear'),
            fc.constant('Clouds'),
            fc.constant('Rain'),
            fc.constant('Drizzle'),
            fc.constant('Thunderstorm'),
            fc.constant('Snow'),
            fc.constant('Mist'),
            fc.constant('Fog'),
            fc.constant('Haze'),
            fc.constant('Dust'),
            fc.constant('Sand'),
            fc.constant('Ash'),
            fc.constant('Squall'),
            fc.constant('Tornado')
          ),
          fc.string({ minLength: 1, maxLength: 50 }),
          (weatherMain: string, description: string) => {
            // Access the private method through type assertion for testing
            const service = weatherService as any
            const result = service.mapWeatherCondition(weatherMain, description)

            // Property: The result should always be a valid WeatherCondition enum value
            const validConditions = Object.values(WeatherCondition)
            expect(validConditions).toContain(result)

            // Property: Same input should always produce same output (consistency)
            const result2 = service.mapWeatherCondition(weatherMain, description)
            expect(result).toBe(result2)

            // Property: The categorization should be deterministic and logical
            if (weatherMain.toLowerCase() === 'clear') {
              expect(result).toBe(WeatherCondition.SUNNY)
            } else if (weatherMain.toLowerCase() === 'clouds') {
              expect(result).toBe(WeatherCondition.CLOUDY)
            } else if (
              weatherMain.toLowerCase() === 'rain' ||
              weatherMain.toLowerCase() === 'drizzle'
            ) {
              expect(result).toBe(WeatherCondition.RAINY)
            } else if (weatherMain.toLowerCase() === 'thunderstorm') {
              expect(result).toBe(WeatherCondition.STORMY)
            } else if (weatherMain.toLowerCase() === 'snow') {
              expect(result).toBe(WeatherCondition.SNOWY)
            } else if (
              weatherMain.toLowerCase() === 'mist' ||
              weatherMain.toLowerCase() === 'fog'
            ) {
              expect(result).toBe(WeatherCondition.FOGGY)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should generate consistent cache keys for the same city ID', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 20 }).filter((s) => s.trim().length > 0),
          (cityId: string) => {
            const service = weatherService as any
            const key1 = service.generateCacheKey(cityId)
            const key2 = service.generateCacheKey(cityId)

            // Property: Same city ID should always generate the same cache key
            expect(key1).toBe(key2)

            // Property: Cache key should contain the city ID
            expect(key1).toContain(cityId)

            // Property: Cache key should follow expected format
            expect(key1).toMatch(/^weather:.+/)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should validate city configurations are properly structured', () => {
      const cities = weatherService.getCityList()

      // Property: All cities should have required fields
      cities.forEach((city) => {
        expect(city).toHaveProperty('id')
        expect(city).toHaveProperty('name')
        expect(city).toHaveProperty('country')
        expect(city).toHaveProperty('lat')
        expect(city).toHaveProperty('lon')

        // Property: Coordinates should be within valid ranges
        expect(city.lat).toBeGreaterThanOrEqual(-90)
        expect(city.lat).toBeLessThanOrEqual(90)
        expect(city.lon).toBeGreaterThanOrEqual(-180)
        expect(city.lon).toBeLessThanOrEqual(180)

        // Property: IDs should be unique
        const duplicates = cities.filter((c) => c.id === city.id)
        expect(duplicates).toHaveLength(1)
      })
    })

    it('should handle rate limiting consistently', async () => {
      const service = weatherService as any
      const startTime = Date.now()

      // Call enforceRateLimit multiple times
      await service.enforceRateLimit()
      const firstCallTime = Date.now()

      await service.enforceRateLimit()
      const secondCallTime = Date.now()

      // Property: Second call should be delayed by at least the rate limit delay
      const timeBetweenCalls = secondCallTime - firstCallTime
      expect(timeBetweenCalls).toBeGreaterThanOrEqual(900) // Allow some tolerance for execution time
    })
  })

  describe('Unit Tests', () => {
    it('should throw error for unknown city ID', async () => {
      await expect(weatherService.getWeatherForCity('unknown-city')).rejects.toThrow(
        'City with ID unknown-city not found'
      )
    })

    it('should return list of configured cities', () => {
      const cities = weatherService.getCityList()
      expect(cities).toHaveLength(10) // We configured 10 cities
      expect(cities[0]).toHaveProperty('id')
      expect(cities[0]).toHaveProperty('name')
    })
  })
})
