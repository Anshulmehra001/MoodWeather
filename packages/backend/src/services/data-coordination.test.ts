import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { DataCoordinator } from './data-coordination.js'
import { WeatherData, MusicData } from 'shared'

describe('DataCoordinator', () => {
  const coordinator = new DataCoordinator()

  /**
   * Feature: moodweather-dashboard, Property 1: Data Source Coordination
   * Validates: Requirements 1.2
   *
   * Property: For any geographical region with weather data, the system should
   * automatically fetch corresponding music trend data for the same region
   */
  it('should coordinate data sources for any valid region', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate valid region names (non-empty strings)
        fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0),
        async (region) => {
          const result = await coordinator.coordinateDataSources(region)

          // If weather data exists for a region, music data should also be fetched for the same region
          if (result.weather !== null) {
            // Music data should also be fetched
            expect(result.music).not.toBeNull()

            // The music data should be for the same region
            expect(result.music?.region).toBe(region)

            // Weather data should be for the same region
            expect(result.weather.cityId).toBe(region)
          }

          // If weather data doesn't exist, music data should also not exist (coordination)
          if (result.weather === null) {
            expect(result.music).toBeNull()
          }
        }
      ),
      { numRuns: 100 }
    )
  })

  it('should handle empty or invalid regions gracefully', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate invalid region names (empty or whitespace-only strings)
        fc.oneof(
          fc.constant(''),
          fc.string().filter((s) => s.trim().length === 0)
        ),
        async (invalidRegion) => {
          const result = await coordinator.coordinateDataSources(invalidRegion)

          // For invalid regions, both weather and music data should be null
          expect(result.weather).toBeNull()
          expect(result.music).toBeNull()
        }
      ),
      { numRuns: 100 }
    )
  })

  it('should analyze correlations between weather and music data', async () => {
    const coordinator = new DataCoordinator()

    // Create sample weather data
    const weatherData: WeatherData[] = [
      {
        cityId: 'NYC',
        cityName: 'New York',
        country: 'US',
        temperature: 20,
        humidity: 60,
        pressure: 1013,
        weatherCondition: 'sunny',
        timestamp: new Date('2023-01-01'),
      },
      {
        cityId: 'NYC',
        cityName: 'New York',
        country: 'US',
        temperature: 25,
        humidity: 55,
        pressure: 1015,
        weatherCondition: 'sunny',
        timestamp: new Date('2023-01-02'),
      },
    ]

    // Create sample music data
    const musicData: MusicData[] = [
      {
        region: 'NYC',
        topTracks: [],
        genreDistribution: [],
        averageMoodScore: 0.7,
        listeningVolume: 1000,
        timestamp: new Date('2023-01-01'),
      },
      {
        region: 'NYC',
        topTracks: [],
        genreDistribution: [],
        averageMoodScore: 0.8,
        listeningVolume: 1200,
        timestamp: new Date('2023-01-02'),
      },
    ]

    const correlations = await coordinator.analyzeCorrelations(weatherData, musicData)

    expect(correlations).toBeDefined()
    expect(Array.isArray(correlations)).toBe(true)

    if (correlations.length > 0) {
      const correlation = correlations[0]
      expect(correlation.cityId).toBe('NYC')
      expect(correlation.correlationCoefficient).toBeGreaterThanOrEqual(-1)
      expect(correlation.correlationCoefficient).toBeLessThanOrEqual(1)
      expect(correlation.sampleSize).toBe(2)
    }
  })
})
