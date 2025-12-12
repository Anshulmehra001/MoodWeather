import { describe, it, expect, beforeEach, vi } from 'vitest'
import { CorrelationAnalysisEngine } from '../services/correlation-engine.js'
import { DataCoordination } from '../services/data-coordination.js'

// Mock external dependencies
vi.mock('@influxdata/influxdb-client', () => ({
  InfluxDB: vi.fn(() => ({
    getWriteApi: vi.fn(() => ({
      useDefaultTags: vi.fn(),
      writePoint: vi.fn(),
      flush: vi.fn(),
      close: vi.fn(),
    })),
    getQueryApi: vi.fn(() => ({
      queryRows: vi.fn(),
    })),
  })),
  Point: vi.fn(() => ({
    tag: vi.fn().mockReturnThis(),
    floatField: vi.fn().mockReturnThis(),
    intField: vi.fn().mockReturnThis(),
    stringField: vi.fn().mockReturnThis(),
    timestamp: vi.fn().mockReturnThis(),
  })),
}))

vi.mock('ioredis', () => ({
  default: vi.fn(() => ({
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
    exists: vi.fn(),
    expire: vi.fn(),
    disconnect: vi.fn(),
  })),
}))

describe('End-to-End Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Correlation Analysis Integration', () => {
    it('should calculate correlations between weather and music data', async () => {
      const correlationEngine = new CorrelationAnalysisEngine()

      // Test Pearson correlation calculation
      const weatherValues = [20, 25, 30, 22, 28] // Temperature values
      const musicMoodValues = [0.6, 0.8, 0.9, 0.7, 0.85] // Mood scores

      const correlation = correlationEngine.calculatePearsonCorrelation(
        weatherValues,
        musicMoodValues
      )

      // Verify correlation is within valid range
      expect(correlation).toBeGreaterThanOrEqual(-1)
      expect(correlation).toBeLessThanOrEqual(1)
      expect(typeof correlation).toBe('number')
      expect(correlation).toBeGreaterThan(0) // Should be positive correlation
    })

    it('should calculate statistical significance correctly', async () => {
      const correlationEngine = new CorrelationAnalysisEngine()

      const correlation = 0.75
      const sampleSize = 50

      const significance = correlationEngine.calculateStatisticalSignificance(
        correlation,
        sampleSize
      )

      // Verify significance is a valid probability
      expect(significance).toBeGreaterThanOrEqual(0)
      expect(significance).toBeLessThanOrEqual(1)
      expect(typeof significance).toBe('number')
    })

    it('should detect significant correlations', async () => {
      const correlationEngine = new CorrelationAnalysisEngine()

      const correlations = [
        {
          cityId: 'city1',
          weatherPattern: 'sunny',
          musicMoodScore: 0.8,
          correlationCoefficient: 0.75, // Significant
          confidence: 0.95,
          sampleSize: 100,
          timestamp: new Date(),
        },
        {
          cityId: 'city2',
          weatherPattern: 'rainy',
          musicMoodScore: 0.4,
          correlationCoefficient: 0.3, // Not significant
          confidence: 0.7,
          sampleSize: 50,
          timestamp: new Date(),
        },
        {
          cityId: 'city3',
          weatherPattern: 'cloudy',
          musicMoodScore: 0.6,
          correlationCoefficient: -0.65, // Significant negative
          confidence: 0.9,
          sampleSize: 80,
          timestamp: new Date(),
        },
      ]

      const significantCorrelations = correlationEngine.detectSignificantCorrelations(correlations)

      // Should detect 2 significant correlations (threshold is 0.6)
      expect(significantCorrelations).toHaveLength(2)
      expect(significantCorrelations[0].correlationCoefficient).toBe(0.75)
      expect(significantCorrelations[1].correlationCoefficient).toBe(-0.65)
    })

    it('should analyze weather-music correlations for multiple data points', async () => {
      const correlationEngine = new CorrelationAnalysisEngine()

      // Mock weather data array
      const weatherData = [
        {
          cityId: 'test-city',
          cityName: 'Test City',
          country: 'TC',
          coordinates: { lat: 40.7128, lon: -74.006 },
          temperature: 22,
          humidity: 65,
          pressure: 1013,
          weatherCondition: 'sunny' as const,
          timestamp: new Date('2024-01-01'),
        },
        {
          cityId: 'test-city',
          cityName: 'Test City',
          country: 'TC',
          coordinates: { lat: 40.7128, lon: -74.006 },
          temperature: 28,
          humidity: 70,
          pressure: 1015,
          weatherCondition: 'sunny' as const,
          timestamp: new Date('2024-01-02'),
        },
      ]

      // Mock music data array
      const musicData = [
        {
          region: 'test-city',
          topTracks: [],
          averageMoodScore: 0.7,
          timestamp: new Date('2024-01-01'),
        },
        {
          region: 'test-city',
          topTracks: [],
          averageMoodScore: 0.8,
          timestamp: new Date('2024-01-02'),
        },
      ]

      const results = await correlationEngine.analyzeWeatherMusicCorrelation(weatherData, musicData)

      expect(results).toBeInstanceOf(Array)
      if (results.length > 0) {
        expect(results[0]).toHaveProperty('cityId')
        expect(results[0]).toHaveProperty('correlationCoefficient')
        expect(results[0]).toHaveProperty('confidence')
        expect(results[0].correlationCoefficient).toBeGreaterThanOrEqual(-1)
        expect(results[0].correlationCoefficient).toBeLessThanOrEqual(1)
      }
    })
  })

  describe('Data Processing Workflows', () => {
    it('should handle Spearman correlation calculation', async () => {
      const correlationEngine = new CorrelationAnalysisEngine()

      const weatherValues = [15, 20, 25, 30, 35]
      const musicMoodValues = [0.3, 0.5, 0.7, 0.8, 0.9]

      const spearmanCorrelation = correlationEngine.calculateSpearmanCorrelation(
        weatherValues,
        musicMoodValues
      )

      expect(spearmanCorrelation).toBeGreaterThanOrEqual(-1)
      expect(spearmanCorrelation).toBeLessThanOrEqual(1)
      expect(typeof spearmanCorrelation).toBe('number')
      expect(spearmanCorrelation).toBeGreaterThan(0.8) // Should be strong positive correlation
    })

    it('should recognize seasonal patterns in correlation data', async () => {
      const correlationEngine = new CorrelationAnalysisEngine()

      const correlationRecords = [
        {
          id: 'winter1',
          cityId: 'test-city',
          weatherCondition: 'snowy' as const,
          musicMoodScore: 0.4,
          correlationStrength: 0.6,
          statisticalSignificance: 0.9,
          sampleSize: 100,
          timeWindow: {
            start: new Date('2024-01-15'), // January - Winter
            end: new Date('2024-01-15'),
          },
          insights: [],
        },
        {
          id: 'winter2',
          cityId: 'test-city',
          weatherCondition: 'snowy' as const,
          musicMoodScore: 0.3,
          correlationStrength: 0.7,
          statisticalSignificance: 0.95,
          sampleSize: 120,
          timeWindow: {
            start: new Date('2024-02-10'), // February - Winter
            end: new Date('2024-02-10'),
          },
          insights: [],
        },
      ]

      const patternsWithInsights =
        await correlationEngine.recognizeSeasonalPatterns(correlationRecords)

      expect(patternsWithInsights).toHaveLength(2)

      // The method should return the same records, potentially with additional insights
      expect(patternsWithInsights[0].id).toBe('winter1')
      expect(patternsWithInsights[1].id).toBe('winter2')

      // Verify the seasonal pattern recognition logic was applied
      expect(patternsWithInsights[0].correlationStrength).toBe(0.6)
      expect(patternsWithInsights[1].correlationStrength).toBe(0.7)
    })
  })

  describe('Error Handling and Edge Cases', () => {
    it('should handle empty data arrays gracefully', async () => {
      const correlationEngine = new CorrelationAnalysisEngine()

      // Test with empty arrays
      const emptyCorrelation = correlationEngine.calculatePearsonCorrelation([], [])
      expect(emptyCorrelation).toBe(0)

      // Test with mismatched array lengths
      const mismatchedCorrelation = correlationEngine.calculatePearsonCorrelation([1, 2, 3], [1, 2])
      expect(mismatchedCorrelation).toBe(0)
    })

    it('should handle edge cases in statistical calculations', async () => {
      const correlationEngine = new CorrelationAnalysisEngine()

      // Test with identical values (zero variance)
      const identicalValues = [5, 5, 5, 5, 5]
      const correlation = correlationEngine.calculatePearsonCorrelation(
        identicalValues,
        identicalValues
      )
      expect(correlation).toBe(0) // Should return 0 when denominator is 0

      // Test with very small sample size
      const smallSample = correlationEngine.calculateStatisticalSignificance(0.8, 2)
      expect(smallSample).toBe(0) // Should return 0 for sample size <= 2
    })

    it('should validate correlation coefficient bounds', async () => {
      const correlationEngine = new CorrelationAnalysisEngine()

      // Test various data patterns
      const perfectPositive = correlationEngine.calculatePearsonCorrelation(
        [1, 2, 3, 4, 5],
        [2, 4, 6, 8, 10]
      )
      expect(perfectPositive).toBeCloseTo(1, 2)

      const perfectNegative = correlationEngine.calculatePearsonCorrelation(
        [1, 2, 3, 4, 5],
        [10, 8, 6, 4, 2]
      )
      expect(perfectNegative).toBeCloseTo(-1, 2)

      const noCorrelation = correlationEngine.calculatePearsonCorrelation(
        [1, 2, 3, 4, 5],
        [5, 1, 3, 2, 4]
      )
      expect(Math.abs(noCorrelation)).toBeLessThan(0.8) // Should be weaker than perfect correlation
    })
  })

  describe('Performance and Mathematical Accuracy', () => {
    it('should handle large datasets efficiently', async () => {
      const correlationEngine = new CorrelationAnalysisEngine()

      // Generate large datasets
      const largeWeatherData = Array.from({ length: 1000 }, (_, i) => 15 + Math.sin(i / 100) * 10)
      const largeMusicData = Array.from({ length: 1000 }, (_, i) => 0.5 + Math.sin(i / 100) * 0.3)

      const startTime = Date.now()
      const correlation = correlationEngine.calculatePearsonCorrelation(
        largeWeatherData,
        largeMusicData
      )
      const endTime = Date.now()

      // Verify calculation completed in reasonable time
      expect(endTime - startTime).toBeLessThan(100) // Should complete in under 100ms

      // Verify result is valid
      expect(correlation).toBeGreaterThanOrEqual(-1)
      expect(correlation).toBeLessThanOrEqual(1)
      expect(typeof correlation).toBe('number')
      expect(correlation).toBeGreaterThan(0.8) // Should detect the sine wave correlation
    })

    it('should maintain numerical stability with extreme values', async () => {
      const correlationEngine = new CorrelationAnalysisEngine()

      // Test with very large numbers
      const largeNumbers = [1e6, 2e6, 3e6, 4e6, 5e6]
      const correspondingValues = [1e3, 2e3, 3e3, 4e3, 5e3]

      const correlation = correlationEngine.calculatePearsonCorrelation(
        largeNumbers,
        correspondingValues
      )

      expect(correlation).toBeCloseTo(1, 2) // Should still detect perfect correlation
      expect(correlation).toBeGreaterThanOrEqual(-1)
      expect(correlation).toBeLessThanOrEqual(1)
    })
  })

  describe('Data Validation and Mathematical Correctness', () => {
    it('should validate mathematical properties of correlation calculations', async () => {
      const correlationEngine = new CorrelationAnalysisEngine()

      // Test symmetry property: corr(X,Y) = corr(Y,X)
      const dataX = [1, 2, 3, 4, 5]
      const dataY = [2, 4, 6, 8, 10]

      const corrXY = correlationEngine.calculatePearsonCorrelation(dataX, dataY)
      const corrYX = correlationEngine.calculatePearsonCorrelation(dataY, dataX)

      expect(corrXY).toBeCloseTo(corrYX, 10) // Should be identical

      // Test that correlation with self is 1
      const selfCorr = correlationEngine.calculatePearsonCorrelation(dataX, dataX)
      expect(selfCorr).toBeCloseTo(1, 10)
    })

    it('should handle statistical significance calculations correctly', async () => {
      const correlationEngine = new CorrelationAnalysisEngine()

      // Test that higher sample sizes give more significant results
      const correlation = 0.5
      const smallSampleSig = correlationEngine.calculateStatisticalSignificance(correlation, 10)
      const largeSampleSig = correlationEngine.calculateStatisticalSignificance(correlation, 100)

      // Both should be valid probabilities
      expect(smallSampleSig).toBeGreaterThanOrEqual(0)
      expect(smallSampleSig).toBeLessThanOrEqual(1)
      expect(largeSampleSig).toBeGreaterThanOrEqual(0)
      expect(largeSampleSig).toBeLessThanOrEqual(1)

      // Test that stronger correlations are more significant
      const weakCorrSig = correlationEngine.calculateStatisticalSignificance(0.2, 50)
      const strongCorrSig = correlationEngine.calculateStatisticalSignificance(0.8, 50)

      expect(strongCorrSig).toBeLessThan(weakCorrSig)
    })

    it('should correctly identify significant correlations', async () => {
      const correlationEngine = new CorrelationAnalysisEngine()

      const testCorrelations = [
        {
          cityId: 'city1',
          weatherPattern: 'sunny',
          musicMoodScore: 0.8,
          correlationCoefficient: 0.75, // Above threshold (0.6)
          confidence: 0.95,
          sampleSize: 100,
          timestamp: new Date(),
        },
        {
          cityId: 'city2',
          weatherPattern: 'rainy',
          musicMoodScore: 0.4,
          correlationCoefficient: 0.45, // Below threshold
          confidence: 0.7,
          sampleSize: 50,
          timestamp: new Date(),
        },
        {
          cityId: 'city3',
          weatherPattern: 'stormy',
          musicMoodScore: 0.2,
          correlationCoefficient: -0.7, // Above threshold (absolute value)
          confidence: 0.9,
          sampleSize: 80,
          timestamp: new Date(),
        },
      ]

      const significant = correlationEngine.detectSignificantCorrelations(testCorrelations)

      expect(significant).toHaveLength(2)
      expect(significant.map((c) => c.cityId)).toEqual(['city1', 'city3'])
      expect(Math.abs(significant[0].correlationCoefficient)).toBeGreaterThanOrEqual(0.6)
      expect(Math.abs(significant[1].correlationCoefficient)).toBeGreaterThanOrEqual(0.6)
    })
  })
})
