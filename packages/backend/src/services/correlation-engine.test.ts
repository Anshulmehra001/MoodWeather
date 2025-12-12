import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { CorrelationAnalysisEngine } from './correlation-engine.js'

describe('CorrelationAnalysisEngine', () => {
  const engine = new CorrelationAnalysisEngine()

  describe('Property Tests', () => {
    /**
     * Feature: moodweather-dashboard, Property 2: Correlation Calculation Consistency
     * For any valid weather and music data pair, the system should calculate correlation coefficients that fall within the valid range of -1 to 1
     * Validates: Requirements 1.3
     */
    it('should always return correlation coefficients within valid range [-1, 1]', () => {
      fc.assert(
        fc.property(
          fc.array(fc.float({ min: Math.fround(-100), max: Math.fround(100), noNaN: true }), {
            minLength: 2,
            maxLength: 100,
          }),
          fc.array(fc.float({ min: Math.fround(-100), max: Math.fround(100), noNaN: true }), {
            minLength: 2,
            maxLength: 100,
          }),
          (weatherData, musicData) => {
            // Ensure arrays are same length for valid correlation calculation
            const minLength = Math.min(weatherData.length, musicData.length)
            const weather = weatherData.slice(0, minLength)
            const music = musicData.slice(0, minLength)

            const pearsonCorr = engine.calculatePearsonCorrelation(weather, music)
            const spearmanCorr = engine.calculateSpearmanCorrelation(weather, music)

            // Both correlation coefficients must be within [-1, 1]
            expect(pearsonCorr).toBeGreaterThanOrEqual(-1)
            expect(pearsonCorr).toBeLessThanOrEqual(1)
            expect(spearmanCorr).toBeGreaterThanOrEqual(-1)
            expect(spearmanCorr).toBeLessThanOrEqual(1)

            // Correlation should be a valid number (not NaN)
            expect(Number.isFinite(pearsonCorr)).toBe(true)
            expect(Number.isFinite(spearmanCorr)).toBe(true)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should return 0 correlation for empty or mismatched arrays', () => {
      fc.assert(
        fc.property(
          fc.array(fc.float({ min: Math.fround(-100), max: Math.fround(100), noNaN: true }), {
            minLength: 0,
            maxLength: 10,
          }),
          fc.array(fc.float({ min: Math.fround(-100), max: Math.fround(100), noNaN: true }), {
            minLength: 0,
            maxLength: 10,
          }),
          (arr1, arr2) => {
            // Test with arrays of different lengths or empty arrays
            if (arr1.length !== arr2.length || arr1.length === 0) {
              const pearsonCorr = engine.calculatePearsonCorrelation(arr1, arr2)
              const spearmanCorr = engine.calculateSpearmanCorrelation(arr1, arr2)

              expect(pearsonCorr).toBe(0)
              expect(spearmanCorr).toBe(0)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should return 1 for perfectly correlated data', () => {
      fc.assert(
        fc.property(
          fc
            .array(fc.float({ min: Math.fround(1), max: Math.fround(100), noNaN: true }), {
              minLength: 2,
              maxLength: 50,
            })
            .filter((arr) => {
              // Ensure we don't have all identical values (which would make correlation undefined)
              const first = arr[0]
              return !arr.every((val) => Math.abs(val - first) < 0.0001)
            }),
          fc.float({ min: Math.fround(0.1), max: Math.fround(10), noNaN: true }),
          fc.float({ min: Math.fround(-50), max: Math.fround(50), noNaN: true }),
          (baseData, slope, intercept) => {
            const x = baseData
            const y = x.map((val) => slope * val + intercept)

            const pearsonCorr = engine.calculatePearsonCorrelation(x, y)

            // For perfectly linear positive relationship, correlation should be close to 1
            // Allow larger tolerance for floating point precision with very small slopes
            const expectedCorr = slope > 0 ? 1 : -1
            const tolerance = Math.abs(slope) < 1 ? 0.01 : 0.001
            expect(Math.abs(pearsonCorr - expectedCorr)).toBeLessThan(tolerance)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should handle statistical significance calculation correctly', () => {
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(-0.99), max: Math.fround(0.99), noNaN: true }), // correlation coefficient
          fc.integer({ min: 3, max: 1000 }), // sample size
          (correlation, sampleSize) => {
            const significance = engine.calculateStatisticalSignificance(correlation, sampleSize)

            // Statistical significance should be between 0 and 1 (p-value)
            expect(significance).toBeGreaterThanOrEqual(0)
            expect(significance).toBeLessThanOrEqual(1)
            expect(Number.isFinite(significance)).toBe(true)
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Feature: moodweather-dashboard, Property 11: Significance Threshold Detection
     * For any correlation calculation, if the correlation coefficient exceeds 0.6, the system should flag it as a significant weather-music relationship
     * Validates: Requirements 4.4
     */
    it('should flag correlations exceeding 0.6 threshold as significant', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              cityId: fc.string({ minLength: 1, maxLength: 10 }),
              weatherPattern: fc.constantFrom('sunny', 'rainy', 'cloudy', 'stormy'),
              musicMoodScore: fc.float({ min: Math.fround(0), max: Math.fround(1), noNaN: true }),
              correlationCoefficient: fc.float({
                min: Math.fround(-1),
                max: Math.fround(1),
                noNaN: true,
              }),
              confidence: fc.float({ min: Math.fround(0), max: Math.fround(1), noNaN: true }),
              sampleSize: fc.integer({ min: 10, max: 1000 }),
              timestamp: fc.date(),
            }),
            { minLength: 1, maxLength: 50 }
          ),
          (correlations) => {
            const significantCorrelations = engine.detectSignificantCorrelations(correlations)

            // All returned correlations should have absolute coefficient >= 0.6
            significantCorrelations.forEach((correlation) => {
              expect(Math.abs(correlation.correlationCoefficient)).toBeGreaterThanOrEqual(0.6)
            })

            // Count how many input correlations had |coefficient| >= 0.6
            const expectedSignificantCount = correlations.filter(
              (c) => Math.abs(c.correlationCoefficient) >= 0.6
            ).length

            // The number of significant correlations should match expected count
            expect(significantCorrelations.length).toBe(expectedSignificantCount)
          }
        ),
        { numRuns: 100 }
      )
    })
  })

  describe('Unit Tests', () => {
    it('should calculate correct Pearson correlation for known data', () => {
      const x = [1, 2, 3, 4, 5]
      const y = [2, 4, 6, 8, 10]

      const correlation = engine.calculatePearsonCorrelation(x, y)
      expect(correlation).toBeCloseTo(1, 5) // Perfect positive correlation
    })

    it('should calculate correct Spearman correlation for ranked data', () => {
      const x = [1, 2, 3, 4, 5]
      const y = [5, 4, 3, 2, 1]

      const correlation = engine.calculateSpearmanCorrelation(x, y)
      expect(correlation).toBeCloseTo(-1, 5) // Perfect negative correlation
    })

    it('should return 0 for uncorrelated data', () => {
      const x = [1, 2, 3, 4, 5]
      const y = [1, 1, 1, 1, 1] // Constant values

      const pearsonCorr = engine.calculatePearsonCorrelation(x, y)
      expect(pearsonCorr).toBe(0)
    })
  })
})
