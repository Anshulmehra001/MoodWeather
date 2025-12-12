import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import {
  WeatherRecordSchema,
  MusicRecordSchema,
  CorrelationRecordSchema,
  WeatherConditionSchema,
  AudioFeaturesSchema,
  TrackSchema,
} from './schemas/validation.js'
import { WeatherRecord, WeatherCondition, MusicRecord, CorrelationRecord, Track } from './index.js'
import {
  calculateMoodScore,
  calculateAggregatedMood,
  isValidCorrelationCoefficient,
  normalizeTemperature,
  normalizeHumidity,
  normalizePressure,
} from './utils/transformations.js'

/**
 * Feature: moodweather-dashboard, Property 13: Data Validation Integrity
 * Validates: Requirements 5.4, 5.5
 *
 * This property ensures that the system validates incoming data and rejects
 * invalid entries while maintaining data quality standards across all data models.
 */

// Custom arbitraries for generating test data
const weatherConditionArbitrary = fc.constantFrom(...Object.values(WeatherCondition))

const coordinatesArbitrary = fc.record({
  lat: fc.float({ min: -90, max: 90, noNaN: true }),
  lon: fc.float({ min: -180, max: 180, noNaN: true }),
})

const weatherRecordArbitrary = fc.record({
  id: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  cityId: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  cityName: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  country: fc.string({ minLength: 2, maxLength: 2 }).filter((s) => s.trim().length === 2),
  coordinates: coordinatesArbitrary,
  weather: fc.record({
    temperature: fc.float({ min: -50, max: 50, noNaN: true }),
    humidity: fc.integer({ min: 0, max: 100 }),
    pressure: fc.float({ min: 900, max: 1100, noNaN: true }),
    condition: weatherConditionArbitrary,
    windSpeed: fc.float({ min: 0, max: 200, noNaN: true }),
    cloudCover: fc.integer({ min: 0, max: 100 }),
  }),
  timestamp: fc.date(),
})

const audioFeaturesArbitrary = fc.record({
  valence: fc.float({ min: 0, max: 1, noNaN: true }),
  energy: fc.float({ min: 0, max: 1, noNaN: true }),
  danceability: fc.float({ min: 0, max: 1, noNaN: true }),
  acousticness: fc.float({ min: 0, max: 1, noNaN: true }),
  tempo: fc.float({ min: 60, max: 200, noNaN: true }),
})

const trackArbitrary = fc.record({
  trackId: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  name: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  artist: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  genre: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  audioFeatures: audioFeaturesArbitrary,
  popularity: fc.integer({ min: 0, max: 100 }),
})

const musicRecordArbitrary = fc.record({
  id: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  region: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  tracks: fc.array(trackArbitrary, { minLength: 1, maxLength: 50 }),
  aggregatedMood: fc.record({
    happiness: fc.float({ min: 0, max: 1, noNaN: true }),
    energy: fc.float({ min: 0, max: 1, noNaN: true }),
    calmness: fc.float({ min: 0, max: 1, noNaN: true }),
  }),
  timestamp: fc.date(),
})

const correlationRecordArbitrary = fc.record({
  id: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  cityId: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  weatherCondition: weatherConditionArbitrary,
  musicMoodScore: fc.float({ min: 0, max: 1, noNaN: true }),
  correlationStrength: fc.float({ min: -1, max: 1, noNaN: true }),
  statisticalSignificance: fc.float({ min: 0, max: 1, noNaN: true }),
  sampleSize: fc.integer({ min: 1, max: 10000 }),
  timeWindow: fc
    .record({
      start: fc.date(),
      end: fc.date(),
    })
    .filter((tw) => tw.start <= tw.end),
  insights: fc.array(fc.string(), { maxLength: 10 }),
})

describe('Property 13: Data Validation Integrity', () => {
  describe('Weather Data Validation', () => {
    it('should validate all valid weather records', () => {
      fc.assert(
        fc.property(weatherRecordArbitrary, (weatherRecord) => {
          const result = WeatherRecordSchema.safeParse(weatherRecord)
          return result.success === true
        }),
        { numRuns: 100 }
      )
    })

    it('should reject weather records with invalid coordinates', () => {
      fc.assert(
        fc.property(
          weatherRecordArbitrary,
          fc.float({ min: Math.fround(-200), max: Math.fround(-91), noNaN: true }),
          (validRecord, invalidLat) => {
            const invalidRecord = {
              ...validRecord,
              coordinates: { ...validRecord.coordinates, lat: invalidLat },
            }
            const validResult = WeatherRecordSchema.safeParse(validRecord)
            const invalidResult = WeatherRecordSchema.safeParse(invalidRecord)
            return validResult.success === true && invalidResult.success === false
          }
        ),
        { numRuns: 50 }
      )
    })

    it('should reject weather records with invalid humidity values', () => {
      fc.assert(
        fc.property(
          weatherRecordArbitrary,
          fc.integer({ min: 101, max: 200 }),
          (validRecord, invalidHumidity) => {
            const invalidRecord = {
              ...validRecord,
              weather: { ...validRecord.weather, humidity: invalidHumidity },
            }
            const result = WeatherRecordSchema.safeParse(invalidRecord)
            return result.success === false
          }
        ),
        { numRuns: 50 }
      )
    })
  })

  describe('Music Data Validation', () => {
    it('should validate all valid music records', () => {
      fc.assert(
        fc.property(musicRecordArbitrary, (musicRecord) => {
          const result = MusicRecordSchema.safeParse(musicRecord)
          return result.success === true
        }),
        { numRuns: 100 }
      )
    })

    it('should validate all valid audio features', () => {
      fc.assert(
        fc.property(audioFeaturesArbitrary, (audioFeatures) => {
          const result = AudioFeaturesSchema.safeParse(audioFeatures)
          return result.success === true
        }),
        { numRuns: 100 }
      )
    })

    it('should reject audio features with values outside 0-1 range', () => {
      fc.assert(
        fc.property(
          audioFeaturesArbitrary,
          fc.float({ min: Math.fround(1.1), max: Math.fround(2.0), noNaN: true }),
          (validFeatures, invalidValue) => {
            const invalidFeatures = { ...validFeatures, valence: invalidValue }
            const result = AudioFeaturesSchema.safeParse(invalidFeatures)
            return result.success === false
          }
        ),
        { numRuns: 50 }
      )
    })

    it('should validate tracks with proper structure', () => {
      fc.assert(
        fc.property(trackArbitrary, (track) => {
          const result = TrackSchema.safeParse(track)
          return result.success === true
        }),
        { numRuns: 100 }
      )
    })
  })

  describe('Correlation Data Validation', () => {
    it('should validate all valid correlation records', () => {
      fc.assert(
        fc.property(correlationRecordArbitrary, (correlationRecord) => {
          const result = CorrelationRecordSchema.safeParse(correlationRecord)
          return result.success === true
        }),
        { numRuns: 100 }
      )
    })

    it('should reject correlation records with invalid correlation strength', () => {
      fc.assert(
        fc.property(
          correlationRecordArbitrary,
          fc.float({ min: Math.fround(1.1), max: Math.fround(2.0), noNaN: true }),
          (validRecord, invalidStrength) => {
            const invalidRecord = { ...validRecord, correlationStrength: invalidStrength }
            const result = CorrelationRecordSchema.safeParse(invalidRecord)
            return result.success === false
          }
        ),
        { numRuns: 50 }
      )
    })

    it('should validate correlation coefficients are within valid range', () => {
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(-1), max: Math.fround(1), noNaN: true }),
          (coefficient) => {
            return isValidCorrelationCoefficient(coefficient) === true
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should reject invalid correlation coefficients', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.float({ min: Math.fround(1.1), max: Math.fround(10), noNaN: true }),
            fc.float({ min: Math.fround(-10), max: Math.fround(-1.1), noNaN: true }),
            fc.constant(NaN),
            fc.constant(Infinity),
            fc.constant(-Infinity)
          ),
          (invalidCoefficient) => {
            return isValidCorrelationCoefficient(invalidCoefficient) === false
          }
        ),
        { numRuns: 100 }
      )
    })
  })

  describe('Data Transformation Validation', () => {
    it('should calculate mood scores within valid range', () => {
      fc.assert(
        fc.property(audioFeaturesArbitrary, (audioFeatures) => {
          const moodScore = calculateMoodScore(audioFeatures)
          return moodScore >= 0 && moodScore <= 1 && !isNaN(moodScore)
        }),
        { numRuns: 100 }
      )
    })

    it('should calculate aggregated mood within valid ranges', () => {
      fc.assert(
        fc.property(fc.array(trackArbitrary, { minLength: 1, maxLength: 20 }), (tracks) => {
          const aggregatedMood = calculateAggregatedMood(tracks)
          return (
            aggregatedMood.happiness >= 0 &&
            aggregatedMood.happiness <= 1 &&
            aggregatedMood.energy >= 0 &&
            aggregatedMood.energy <= 1 &&
            aggregatedMood.calmness >= 0 &&
            aggregatedMood.calmness <= 1 &&
            !isNaN(aggregatedMood.happiness) &&
            !isNaN(aggregatedMood.energy) &&
            !isNaN(aggregatedMood.calmness)
          )
        }),
        { numRuns: 100 }
      )
    })

    it('should normalize temperature values to 0-1 range', () => {
      fc.assert(
        fc.property(fc.float({ min: -50, max: 60, noNaN: true }), (temperature) => {
          const normalized = normalizeTemperature(temperature)
          return normalized >= 0 && normalized <= 1 && !isNaN(normalized)
        }),
        { numRuns: 100 }
      )
    })

    it('should normalize humidity values to 0-1 range', () => {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 100 }), (humidity) => {
          const normalized = normalizeHumidity(humidity)
          return normalized >= 0 && normalized <= 1 && !isNaN(normalized)
        }),
        { numRuns: 100 }
      )
    })

    it('should normalize pressure values to 0-1 range', () => {
      fc.assert(
        fc.property(fc.float({ min: 900, max: 1100, noNaN: true }), (pressure) => {
          const normalized = normalizePressure(pressure)
          return normalized >= 0 && normalized <= 1 && !isNaN(normalized)
        }),
        { numRuns: 100 }
      )
    })
  })

  describe('Edge Cases and Error Handling', () => {
    it('should handle empty track arrays gracefully', () => {
      const emptyTracksResult = calculateAggregatedMood([])
      expect(emptyTracksResult).toEqual({
        happiness: 0,
        energy: 0,
        calmness: 0,
      })
    })

    it('should handle extreme temperature values', () => {
      const extremeCold = normalizeTemperature(-100)
      const extremeHot = normalizeTemperature(100)

      expect(extremeCold).toBe(0)
      expect(extremeHot).toBe(1)
    })

    it('should handle extreme humidity values', () => {
      const negativeHumidity = normalizeHumidity(-10)
      const excessiveHumidity = normalizeHumidity(150)

      expect(negativeHumidity).toBe(0)
      expect(excessiveHumidity).toBe(1)
    })

    it('should handle extreme pressure values', () => {
      const lowPressure = normalizePressure(800)
      const highPressure = normalizePressure(1200)

      expect(lowPressure).toBe(0)
      expect(highPressure).toBe(1)
    })
  })
})
