import { describe, it, expect, beforeEach, vi } from 'vitest'
import * as fc from 'fast-check'
import { MusicService } from './music-service.js'

// Mock axios to avoid actual API calls during testing
vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => ({
      get: vi.fn(),
      post: vi.fn(),
      defaults: { headers: { common: {} } },
      interceptors: {
        request: { use: vi.fn() },
      },
    })),
    post: vi.fn(),
  },
}))

describe('MusicService', () => {
  let musicService: MusicService

  beforeEach(() => {
    musicService = new MusicService()
    vi.clearAllMocks()
  })

  describe('Property-Based Tests', () => {
    /**
     * Feature: moodweather-dashboard, Property 9: Music Categorization Accuracy
     * Validates: Requirements 4.1
     */
    it('should categorize music by mood scores and genre classifications consistently', () => {
      fc.assert(
        fc.property(
          // Generate track names and artist names
          fc.record({
            trackName: fc.string({ minLength: 1, maxLength: 100 }),
            artistName: fc.string({ minLength: 1, maxLength: 50 }),
            audioFeatures: fc.record({
              valence: fc.float({ min: 0, max: 1, noNaN: true }),
              energy: fc.float({ min: 0, max: 1, noNaN: true }),
              danceability: fc.float({ min: 0, max: 1, noNaN: true }),
              acousticness: fc.float({ min: 0, max: 1, noNaN: true }),
              tempo: fc.float({ min: 60, max: 200, noNaN: true }),
            }),
          }),
          (input) => {
            // Access private methods through type assertion for testing
            const service = musicService as any

            // Test genre categorization consistency
            const genre1 = service.categorizeGenre(input.trackName, input.artistName)
            const genre2 = service.categorizeGenre(input.trackName, input.artistName)

            // Genre categorization should be deterministic
            expect(genre1).toBe(genre2)

            // Genre should be a valid string
            expect(typeof genre1).toBe('string')
            expect(genre1.length).toBeGreaterThan(0)

            // Test mood score calculation consistency
            const moodScore1 = service.calculateMoodScore(input.audioFeatures)
            const moodScore2 = service.calculateMoodScore(input.audioFeatures)

            // Mood score calculation should be deterministic
            expect(moodScore1).toBe(moodScore2)

            // Mood score should be within valid range [0, 1]
            expect(moodScore1).toBeGreaterThanOrEqual(0)
            expect(moodScore1).toBeLessThanOrEqual(1)

            // Mood score should correlate with valence and energy
            // Higher valence and energy should generally result in higher mood scores
            if (input.audioFeatures.valence > 0.8 && input.audioFeatures.energy > 0.8) {
              expect(moodScore1).toBeGreaterThan(0.5)
            }

            // Very low valence should result in lower mood scores
            if (input.audioFeatures.valence < 0.2) {
              expect(moodScore1).toBeLessThan(0.7)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should handle genre distribution calculations correctly', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              trackId: fc.string({ minLength: 1 }),
              name: fc.string({ minLength: 1 }),
              artist: fc.string({ minLength: 1 }),
              genre: fc.constantFrom(
                'pop',
                'rock',
                'hip-hop',
                'electronic',
                'r&b',
                'country',
                'jazz',
                'classical',
                'latin',
                'indie',
                'other'
              ),
              audioFeatures: fc.record({
                valence: fc.float({ min: 0, max: 1, noNaN: true }),
                energy: fc.float({ min: 0, max: 1, noNaN: true }),
                danceability: fc.float({ min: 0, max: 1, noNaN: true }),
                acousticness: fc.float({ min: 0, max: 1, noNaN: true }),
                tempo: fc.float({ min: 60, max: 200, noNaN: true }),
              }),
              popularity: fc.integer({ min: 0, max: 100 }),
            }),
            { minLength: 1, maxLength: 50 }
          ),
          (tracks) => {
            const service = musicService as any
            const distribution = service.calculateGenreDistribution(tracks)

            // Total count should equal number of tracks
            const totalCount = distribution.reduce((sum, stat) => sum + stat.count, 0)
            expect(totalCount).toBe(tracks.length)

            // Total percentage should be approximately 100%
            const totalPercentage = distribution.reduce((sum, stat) => sum + stat.percentage, 0)
            expect(totalPercentage).toBeCloseTo(100, 1)

            // Each genre should have valid statistics
            distribution.forEach((stat) => {
              expect(stat.count).toBeGreaterThan(0)
              expect(stat.percentage).toBeGreaterThan(0)
              expect(stat.percentage).toBeLessThanOrEqual(100)
              expect(typeof stat.genre).toBe('string')
            })

            // Distribution should be sorted by count (descending)
            for (let i = 0; i < distribution.length - 1; i++) {
              expect(distribution[i].count).toBeGreaterThanOrEqual(distribution[i + 1].count)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should calculate aggregated mood consistently', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              trackId: fc.string({ minLength: 1 }),
              name: fc.string({ minLength: 1 }),
              artist: fc.string({ minLength: 1 }),
              genre: fc.string({ minLength: 1 }),
              audioFeatures: fc.record({
                valence: fc.float({ min: 0, max: 1, noNaN: true }),
                energy: fc.float({ min: 0, max: 1, noNaN: true }),
                danceability: fc.float({ min: 0, max: 1, noNaN: true }),
                acousticness: fc.float({ min: 0, max: 1, noNaN: true }),
                tempo: fc.float({ min: 60, max: 200, noNaN: true }),
              }),
              popularity: fc.integer({ min: 0, max: 100 }),
            }),
            { minLength: 1, maxLength: 20 }
          ),
          (tracks) => {
            const service = musicService as any
            const aggregatedMood = service.calculateAggregatedMood(tracks)

            // All mood values should be in valid range [0, 1]
            expect(aggregatedMood.happiness).toBeGreaterThanOrEqual(0)
            expect(aggregatedMood.happiness).toBeLessThanOrEqual(1)
            expect(aggregatedMood.energy).toBeGreaterThanOrEqual(0)
            expect(aggregatedMood.energy).toBeLessThanOrEqual(1)
            expect(aggregatedMood.calmness).toBeGreaterThanOrEqual(0)
            expect(aggregatedMood.calmness).toBeLessThanOrEqual(1)

            // Aggregated mood should be the average of individual track features
            const expectedHappiness =
              tracks.reduce((sum, track) => sum + track.audioFeatures.valence, 0) / tracks.length
            const expectedEnergy =
              tracks.reduce((sum, track) => sum + track.audioFeatures.energy, 0) / tracks.length
            const expectedCalmness =
              tracks.reduce((sum, track) => sum + track.audioFeatures.acousticness, 0) /
              tracks.length

            expect(aggregatedMood.happiness).toBeCloseTo(expectedHappiness, 5)
            expect(aggregatedMood.energy).toBeCloseTo(expectedEnergy, 5)
            expect(aggregatedMood.calmness).toBeCloseTo(expectedCalmness, 5)
          }
        ),
        { numRuns: 100 }
      )
    })
  })

  describe('Unit Tests', () => {
    it('should initialize with correct default values', () => {
      expect(musicService.getCacheSize()).toBe(0)
    })

    it('should clear cache correctly', () => {
      musicService.clearCache()
      expect(musicService.getCacheSize()).toBe(0)
    })
  })
})
