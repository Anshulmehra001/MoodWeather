import { describe, it, expect, beforeEach } from 'vitest'
import { WeatherMusicInsightsEngine, UserPreferences } from './insights-engine.js'
import { CorrelationResult } from 'shared'

describe('WeatherMusicInsightsEngine', () => {
  let insightsEngine: WeatherMusicInsightsEngine
  let mockCorrelations: CorrelationResult[]

  beforeEach(() => {
    insightsEngine = new WeatherMusicInsightsEngine()

    // Create mock correlation data for testing
    mockCorrelations = [
      {
        cityId: 'New York',
        weatherPattern: 'sunny',
        musicMoodScore: 0.8,
        correlationCoefficient: 0.75,
        confidence: 0.9,
        sampleSize: 100,
        timestamp: new Date('2024-01-15T10:00:00Z'),
      },
      {
        cityId: 'London',
        weatherPattern: 'rainy',
        musicMoodScore: 0.4,
        correlationCoefficient: -0.65,
        confidence: 0.85,
        sampleSize: 80,
        timestamp: new Date('2024-01-15T11:00:00Z'),
      },
      {
        cityId: 'Tokyo',
        weatherPattern: 'cloudy',
        musicMoodScore: 0.6,
        correlationCoefficient: 0.45,
        confidence: 0.7,
        sampleSize: 120,
        timestamp: new Date('2024-01-15T12:00:00Z'),
      },
      {
        cityId: 'New York',
        weatherPattern: 'sunny',
        musicMoodScore: 0.85,
        correlationCoefficient: 0.8,
        confidence: 0.95,
        sampleSize: 150,
        timestamp: new Date('2024-01-15T13:00:00Z'),
      },
    ]
  })

  describe('generateInsights', () => {
    it('should generate insights from correlation data', async () => {
      const insights = await insightsEngine.generateInsights(mockCorrelations)

      expect(insights).toBeDefined()
      expect(Array.isArray(insights)).toBe(true)
      expect(insights.length).toBeGreaterThan(0)
    })

    it('should return empty array for empty correlation data', async () => {
      const insights = await insightsEngine.generateInsights([])

      expect(insights).toEqual([])
    })

    it('should generate positive insights for strong positive correlations', async () => {
      const strongPositiveCorrelations = [
        {
          cityId: 'TestCity',
          weatherPattern: 'sunny',
          musicMoodScore: 0.9,
          correlationCoefficient: 0.8,
          confidence: 0.95,
          sampleSize: 200,
          timestamp: new Date(),
        },
      ]

      const insights = await insightsEngine.generateInsights(strongPositiveCorrelations)
      const positiveInsights = insights.filter((i) => i.type === 'positive')

      expect(positiveInsights.length).toBeGreaterThan(0)
      expect(positiveInsights[0].title).toContain('Positive')
      expect(positiveInsights[0].confidence).toBeGreaterThan(0.6)
    })

    it('should generate negative insights for strong negative correlations', async () => {
      const strongNegativeCorrelations = [
        {
          cityId: 'TestCity',
          weatherPattern: 'stormy',
          musicMoodScore: 0.2,
          correlationCoefficient: -0.75,
          confidence: 0.9,
          sampleSize: 150,
          timestamp: new Date(),
        },
      ]

      const insights = await insightsEngine.generateInsights(strongNegativeCorrelations)
      const negativeInsights = insights.filter((i) => i.type === 'negative')

      expect(negativeInsights.length).toBeGreaterThan(0)
      expect(negativeInsights[0].title).toContain('Negative')
      expect(negativeInsights[0].confidence).toBeGreaterThan(0.6)
    })

    it('should sort insights by confidence in descending order', async () => {
      const insights = await insightsEngine.generateInsights(mockCorrelations)

      for (let i = 1; i < insights.length; i++) {
        expect(insights[i - 1].confidence).toBeGreaterThanOrEqual(insights[i].confidence)
      }
    })

    it('should include weather pattern insights for multiple cities with same weather', async () => {
      const sameWeatherCorrelations = [
        {
          cityId: 'City1',
          weatherPattern: 'sunny',
          musicMoodScore: 0.8,
          correlationCoefficient: 0.7,
          confidence: 0.85,
          sampleSize: 100,
          timestamp: new Date(),
        },
        {
          cityId: 'City2',
          weatherPattern: 'sunny',
          musicMoodScore: 0.75,
          correlationCoefficient: 0.65,
          confidence: 0.8,
          sampleSize: 90,
          timestamp: new Date(),
        },
      ]

      const insights = await insightsEngine.generateInsights(sameWeatherCorrelations)
      const weatherPatternInsights = insights.filter((i) => i.weatherPattern === 'sunny')

      expect(weatherPatternInsights.length).toBeGreaterThan(0)
    })
  })

  describe('generateRecommendations', () => {
    it('should generate recommendations from insights', async () => {
      const insights = await insightsEngine.generateInsights(mockCorrelations)
      const recommendations = await insightsEngine.generateRecommendations(
        insights,
        mockCorrelations
      )

      expect(recommendations).toBeDefined()
      expect(Array.isArray(recommendations)).toBe(true)
    })

    it('should return empty array when no insights provided', async () => {
      const recommendations = await insightsEngine.generateRecommendations([], mockCorrelations)

      expect(recommendations).toEqual([])
    })

    it('should generate playlist recommendations for weather patterns', async () => {
      const insights = await insightsEngine.generateInsights(mockCorrelations)
      const recommendations = await insightsEngine.generateRecommendations(
        insights,
        mockCorrelations
      )

      const playlistRecommendations = recommendations.filter((r) => r.type === 'playlist')
      expect(playlistRecommendations.length).toBeGreaterThan(0)

      if (playlistRecommendations.length > 0) {
        expect(playlistRecommendations[0].title).toContain('Playlist')
        expect(playlistRecommendations[0].actionable).toBeDefined()
        expect(playlistRecommendations[0].targetAudience).toBeDefined()
      }
    })

    it('should sort recommendations by priority', async () => {
      const insights = await insightsEngine.generateInsights(mockCorrelations)
      const recommendations = await insightsEngine.generateRecommendations(
        insights,
        mockCorrelations
      )

      const priorityOrder = { high: 3, medium: 2, low: 1 }

      for (let i = 1; i < recommendations.length; i++) {
        const prevPriority =
          priorityOrder[recommendations[i - 1].priority as keyof typeof priorityOrder]
        const currPriority =
          priorityOrder[recommendations[i].priority as keyof typeof priorityOrder]
        expect(prevPriority).toBeGreaterThanOrEqual(currPriority)
      }
    })

    it('should include required fields in recommendations', async () => {
      const insights = await insightsEngine.generateInsights(mockCorrelations)
      const recommendations = await insightsEngine.generateRecommendations(
        insights,
        mockCorrelations
      )

      recommendations.forEach((rec) => {
        expect(rec.id).toBeDefined()
        expect(rec.type).toBeDefined()
        expect(rec.title).toBeDefined()
        expect(rec.description).toBeDefined()
        expect(rec.actionable).toBeDefined()
        expect(rec.priority).toMatch(/^(high|medium|low)$/)
        expect(rec.targetAudience).toBeDefined()
        expect(rec.expectedImpact).toBeDefined()
        expect(Array.isArray(rec.basedOnInsights)).toBe(true)
        expect(rec.timestamp).toBeInstanceOf(Date)
      })
    })
  })

  describe('getInsightsSummary', () => {
    it('should generate summary from insights and recommendations', async () => {
      const insights = await insightsEngine.generateInsights(mockCorrelations)
      const recommendations = await insightsEngine.generateRecommendations(
        insights,
        mockCorrelations
      )
      const summary = insightsEngine.getInsightsSummary(insights, recommendations)

      expect(summary).toBeDefined()
      expect(summary.totalInsights).toBe(insights.length)
      expect(summary.recommendations).toBe(recommendations.length)
      expect(typeof summary.strongestCorrelation).toBe('number')
      expect(typeof summary.mostInfluentialWeather).toBe('string')
      expect(typeof summary.topCity).toBe('string')
    })

    it('should handle empty insights and recommendations', () => {
      const summary = insightsEngine.getInsightsSummary([], [])

      expect(summary.totalInsights).toBe(0)
      expect(summary.recommendations).toBe(0)
      expect(summary.strongestCorrelation).toBe(0)
      expect(summary.mostInfluentialWeather).toBe('Unknown')
      expect(summary.topCity).toBe('Unknown')
    })

    it('should calculate significant patterns correctly', async () => {
      const highConfidenceInsights = [
        {
          id: '1',
          type: 'positive' as const,
          title: 'Test',
          description: 'Test',
          confidence: 0.8,
          timestamp: new Date(),
        },
        {
          id: '2',
          type: 'negative' as const,
          title: 'Test',
          description: 'Test',
          confidence: 0.5,
          timestamp: new Date(),
        },
      ]

      const summary = insightsEngine.getInsightsSummary(highConfidenceInsights, [])
      expect(summary.significantPatterns).toBe(1) // Only one above 0.6 threshold
    })
  })

  describe('exportInsights', () => {
    it('should export insights and recommendations as valid JSON', async () => {
      const insights = await insightsEngine.generateInsights(mockCorrelations)
      const recommendations = await insightsEngine.generateRecommendations(
        insights,
        mockCorrelations
      )
      const exportData = insightsEngine.exportInsights(insights, recommendations)

      expect(() => JSON.parse(exportData)).not.toThrow()

      const parsed = JSON.parse(exportData)
      expect(parsed.metadata).toBeDefined()
      expect(parsed.summary).toBeDefined()
      expect(parsed.insights).toBeDefined()
      expect(parsed.recommendations).toBeDefined()
      expect(Array.isArray(parsed.insights)).toBe(true)
      expect(Array.isArray(parsed.recommendations)).toBe(true)
    })

    it('should include metadata in export', async () => {
      const insights = await insightsEngine.generateInsights(mockCorrelations)
      const recommendations = await insightsEngine.generateRecommendations(
        insights,
        mockCorrelations
      )
      const exportData = insightsEngine.exportInsights(insights, recommendations)

      const parsed = JSON.parse(exportData)
      expect(parsed.metadata.exportDate).toBeDefined()
      expect(parsed.metadata.totalInsights).toBe(insights.length)
      expect(parsed.metadata.totalRecommendations).toBe(recommendations.length)
      expect(parsed.metadata.version).toBe('1.0')
    })
  })

  describe('getPersonalizedInsights', () => {
    it('should filter insights based on user preferences', async () => {
      const preferences: UserPreferences = {
        favoriteGenres: ['pop', 'rock'],
        preferredCities: ['New York'],
        weatherInterests: ['sunny'],
        insightTypes: ['positive'],
      }

      const personalizedInsights = await insightsEngine.getPersonalizedInsights(
        mockCorrelations,
        preferences
      )

      expect(Array.isArray(personalizedInsights)).toBe(true)

      // Check that insights are filtered by preferred cities
      personalizedInsights.forEach((insight) => {
        if (insight.cityId) {
          expect(preferences.preferredCities).toContain(insight.cityId)
        }
        if (insight.type) {
          expect(preferences.insightTypes).toContain(insight.type)
        }
      })
    })

    it('should boost confidence for preferred patterns', async () => {
      const preferences: UserPreferences = {
        favoriteGenres: [],
        preferredCities: ['New York'],
        weatherInterests: [],
        insightTypes: ['positive'],
      }

      const allInsights = await insightsEngine.generateInsights(mockCorrelations)
      const personalizedInsights = await insightsEngine.getPersonalizedInsights(
        mockCorrelations,
        preferences
      )

      // Find matching insights to compare confidence boost
      personalizedInsights.forEach((personalizedInsight) => {
        const originalInsight = allInsights.find((i) => i.id === personalizedInsight.id)
        if (originalInsight && personalizedInsight.cityId === 'New York') {
          expect(personalizedInsight.confidence).toBeGreaterThanOrEqual(originalInsight.confidence)
        }
      })
    })

    it('should return empty array when no correlations match preferences', async () => {
      const strictPreferences: UserPreferences = {
        favoriteGenres: [],
        preferredCities: ['NonExistentCity'],
        weatherInterests: [],
        insightTypes: ['positive'],
      }

      const personalizedInsights = await insightsEngine.getPersonalizedInsights(
        mockCorrelations,
        strictPreferences
      )
      expect(personalizedInsights).toEqual([])
    })
  })

  describe('Edge Cases', () => {
    it('should handle correlations with zero confidence', async () => {
      const zeroConfidenceCorrelations = [
        {
          cityId: 'TestCity',
          weatherPattern: 'unknown',
          musicMoodScore: 0.5,
          correlationCoefficient: 0.1,
          confidence: 0,
          sampleSize: 10,
          timestamp: new Date(),
        },
      ]

      const insights = await insightsEngine.generateInsights(zeroConfidenceCorrelations)
      expect(insights).toBeDefined()
      expect(Array.isArray(insights)).toBe(true)
    })

    it('should handle correlations with extreme values', async () => {
      const extremeCorrelations = [
        {
          cityId: 'TestCity',
          weatherPattern: 'extreme',
          musicMoodScore: 1.0,
          correlationCoefficient: 1.0,
          confidence: 1.0,
          sampleSize: 1000,
          timestamp: new Date(),
        },
      ]

      const insights = await insightsEngine.generateInsights(extremeCorrelations)
      expect(insights).toBeDefined()

      insights.forEach((insight) => {
        expect(insight.confidence).toBeLessThanOrEqual(1.0)
        expect(insight.confidence).toBeGreaterThanOrEqual(0.0)
      })
    })

    it('should handle very large datasets', async () => {
      const largeDataset = Array.from({ length: 1000 }, (_, i) => ({
        cityId: `City${i % 10}`,
        weatherPattern: ['sunny', 'rainy', 'cloudy'][i % 3],
        musicMoodScore: Math.random(),
        correlationCoefficient: (Math.random() - 0.5) * 2,
        confidence: Math.random(),
        sampleSize: Math.floor(Math.random() * 200) + 50,
        timestamp: new Date(Date.now() - Math.random() * 86400000),
      }))

      const insights = await insightsEngine.generateInsights(largeDataset)
      expect(insights).toBeDefined()
      expect(Array.isArray(insights)).toBe(true)

      // Should complete in reasonable time (less than 5 seconds)
      const startTime = Date.now()
      await insightsEngine.generateInsights(largeDataset)
      const endTime = Date.now()
      expect(endTime - startTime).toBeLessThan(5000)
    })
  })
})
