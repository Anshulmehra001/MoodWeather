import { CorrelationResult, CorrelationRecord, WeatherCondition } from 'shared'

export interface Insight {
  id: string
  type: 'positive' | 'negative' | 'neutral' | 'warning' | 'seasonal'
  title: string
  description: string
  value?: string
  confidence: number
  cityId?: string
  weatherPattern?: string
  timestamp: Date
}

export interface Recommendation {
  id: string
  type: 'playlist' | 'marketing' | 'content' | 'timing' | 'regional'
  title: string
  description: string
  actionable: string
  priority: 'high' | 'medium' | 'low'
  targetAudience: string
  expectedImpact: string
  basedOnInsights: string[]
  timestamp: Date
}

export interface InsightsSummary {
  totalInsights: number
  significantPatterns: number
  strongestCorrelation: number
  mostInfluentialWeather: string
  topCity: string
  recommendations: number
}

export interface InsightsEngine {
  generateInsights(correlations: CorrelationResult[]): Promise<Insight[]>
  generateRecommendations(
    insights: Insight[],
    correlations: CorrelationResult[]
  ): Promise<Recommendation[]>
  getInsightsSummary(insights: Insight[], recommendations: Recommendation[]): InsightsSummary
  exportInsights(insights: Insight[], recommendations: Recommendation[]): string
  getPersonalizedInsights(
    correlations: CorrelationResult[],
    preferences: UserPreferences
  ): Promise<Insight[]>
}

export interface UserPreferences {
  favoriteGenres: string[]
  preferredCities: string[]
  weatherInterests: WeatherCondition[]
  insightTypes: string[]
}

export class WeatherMusicInsightsEngine implements InsightsEngine {
  private readonly SIGNIFICANCE_THRESHOLD = 0.6
  private readonly HIGH_CONFIDENCE_THRESHOLD = 0.8

  /**
   * Generate actionable insights from correlation data
   */
  async generateInsights(correlations: CorrelationResult[]): Promise<Insight[]> {
    const insights: Insight[] = []

    if (correlations.length === 0) {
      return insights
    }

    // 1. Strongest correlations
    insights.push(...this.generateCorrelationStrengthInsights(correlations))

    // 2. Weather pattern insights
    insights.push(...this.generateWeatherPatternInsights(correlations))

    // 3. City-specific insights
    insights.push(...this.generateCityInsights(correlations))

    // 4. Confidence and significance insights
    insights.push(...this.generateSignificanceInsights(correlations))

    // 5. Temporal insights
    insights.push(...this.generateTemporalInsights(correlations))

    return insights.sort((a, b) => b.confidence - a.confidence)
  }

  /**
   * Generate actionable recommendations based on insights
   */
  async generateRecommendations(
    insights: Insight[],
    correlations: CorrelationResult[]
  ): Promise<Recommendation[]> {
    const recommendations: Recommendation[] = []

    // 1. Playlist recommendations
    recommendations.push(...this.generatePlaylistRecommendations(insights, correlations))

    // 2. Marketing recommendations
    recommendations.push(...this.generateMarketingRecommendations(insights, correlations))

    // 3. Content strategy recommendations
    recommendations.push(...this.generateContentRecommendations(insights, correlations))

    // 4. Timing recommendations
    recommendations.push(...this.generateTimingRecommendations(insights, correlations))

    // 5. Regional strategy recommendations
    recommendations.push(...this.generateRegionalRecommendations(insights, correlations))

    return recommendations.sort(
      (a, b) => this.getPriorityScore(b.priority) - this.getPriorityScore(a.priority)
    )
  }

  /**
   * Get summary of insights and recommendations
   */
  getInsightsSummary(insights: Insight[], recommendations: Recommendation[]): InsightsSummary {
    const significantInsights = insights.filter((i) => i.confidence >= this.SIGNIFICANCE_THRESHOLD)
    const strongestInsight = insights.reduce(
      (max, curr) => (curr.confidence > max.confidence ? curr : max),
      insights[0] || { confidence: 0 }
    )

    // Find most influential weather pattern
    const weatherPatterns = insights
      .filter((i) => i.weatherPattern)
      .reduce(
        (acc, insight) => {
          const pattern = insight.weatherPattern!
          acc[pattern] = (acc[pattern] || 0) + insight.confidence
          return acc
        },
        {} as Record<string, number>
      )

    const mostInfluentialWeather =
      Object.entries(weatherPatterns).sort(([, a], [, b]) => b - a)[0]?.[0] || 'Unknown'

    // Find top city
    const cityScores = insights
      .filter((i) => i.cityId)
      .reduce(
        (acc, insight) => {
          const city = insight.cityId!
          acc[city] = (acc[city] || 0) + insight.confidence
          return acc
        },
        {} as Record<string, number>
      )

    const topCity = Object.entries(cityScores).sort(([, a], [, b]) => b - a)[0]?.[0] || 'Unknown'

    return {
      totalInsights: insights.length,
      significantPatterns: significantInsights.length,
      strongestCorrelation: strongestInsight?.confidence || 0,
      mostInfluentialWeather,
      topCity,
      recommendations: recommendations.length,
    }
  }

  /**
   * Export insights and recommendations as JSON
   */
  exportInsights(insights: Insight[], recommendations: Recommendation[]): string {
    const exportData = {
      metadata: {
        exportDate: new Date().toISOString(),
        totalInsights: insights.length,
        totalRecommendations: recommendations.length,
        version: '1.0',
      },
      summary: this.getInsightsSummary(insights, recommendations),
      insights: insights.map((insight) => ({
        ...insight,
        timestamp: insight.timestamp.toISOString(),
      })),
      recommendations: recommendations.map((rec) => ({
        ...rec,
        timestamp: rec.timestamp.toISOString(),
      })),
    }

    return JSON.stringify(exportData, null, 2)
  }

  /**
   * Generate personalized insights based on user preferences
   */
  async getPersonalizedInsights(
    correlations: CorrelationResult[],
    preferences: UserPreferences
  ): Promise<Insight[]> {
    const allInsights = await this.generateInsights(correlations)

    // Filter insights based on user preferences
    const personalizedInsights = allInsights.filter((insight) => {
      // Filter by preferred cities - if preferences specify cities, only include insights with matching cityId
      if (preferences.preferredCities.length > 0) {
        if (!insight.cityId || !preferences.preferredCities.includes(insight.cityId)) {
          return false
        }
      }

      // Filter by insight types
      if (preferences.insightTypes.length > 0) {
        if (!preferences.insightTypes.includes(insight.type)) {
          return false
        }
      }

      return true
    })

    // Boost confidence for preferred patterns
    return personalizedInsights
      .map((insight) => ({
        ...insight,
        confidence: this.adjustConfidenceForPreferences(insight, preferences),
      }))
      .sort((a, b) => b.confidence - a.confidence)
  }

  // Private helper methods

  private generateCorrelationStrengthInsights(correlations: CorrelationResult[]): Insight[] {
    const insights: Insight[] = []

    // Strongest positive correlation
    const strongestPositive = correlations.reduce(
      (max, curr) => (curr.correlationCoefficient > max.correlationCoefficient ? curr : max),
      correlations[0]
    )

    if (
      strongestPositive &&
      strongestPositive.correlationCoefficient > this.SIGNIFICANCE_THRESHOLD
    ) {
      insights.push({
        id: `strong-positive-${Date.now()}`,
        type: 'positive',
        title: 'Strong Positive Weather-Music Pattern',
        description: `${strongestPositive.weatherPattern} weather strongly correlates with higher music mood scores`,
        value: `${(strongestPositive.correlationCoefficient * 100).toFixed(1)}%`,
        confidence: strongestPositive.confidence,
        cityId: strongestPositive.cityId,
        weatherPattern: strongestPositive.weatherPattern,
        timestamp: new Date(),
      })
    }

    // Strongest negative correlation
    const strongestNegative = correlations.reduce(
      (min, curr) => (curr.correlationCoefficient < min.correlationCoefficient ? curr : min),
      correlations[0]
    )

    if (
      strongestNegative &&
      strongestNegative.correlationCoefficient < -this.SIGNIFICANCE_THRESHOLD
    ) {
      insights.push({
        id: `strong-negative-${Date.now()}`,
        type: 'negative',
        title: 'Strong Negative Weather-Music Pattern',
        description: `${strongestNegative.weatherPattern} weather correlates with lower music mood scores`,
        value: `${(strongestNegative.correlationCoefficient * 100).toFixed(1)}%`,
        confidence: strongestNegative.confidence,
        cityId: strongestNegative.cityId,
        weatherPattern: strongestNegative.weatherPattern,
        timestamp: new Date(),
      })
    }

    return insights
  }

  private generateWeatherPatternInsights(correlations: CorrelationResult[]): Insight[] {
    const insights: Insight[] = []

    // Group by weather pattern
    const weatherPatterns = correlations.reduce(
      (acc, curr) => {
        if (!acc[curr.weatherPattern]) {
          acc[curr.weatherPattern] = []
        }
        acc[curr.weatherPattern].push(curr)
        return acc
      },
      {} as Record<string, CorrelationResult[]>
    )

    // Analyze each pattern
    Object.entries(weatherPatterns).forEach(([pattern, results]) => {
      if (results.length >= 2) {
        const avgCorrelation =
          results.reduce((sum, r) => sum + r.correlationCoefficient, 0) / results.length
        const avgConfidence = results.reduce((sum, r) => sum + r.confidence, 0) / results.length

        if (Math.abs(avgCorrelation) > 0.4) {
          insights.push({
            id: `weather-pattern-${pattern}-${Date.now()}`,
            type: avgCorrelation > 0 ? 'positive' : 'negative',
            title: `${pattern} Weather Pattern`,
            description: `${pattern} weather consistently shows ${avgCorrelation > 0 ? 'positive' : 'negative'} correlation with music mood across ${results.length} cities`,
            value: `${(avgCorrelation * 100).toFixed(1)}% avg`,
            confidence: avgConfidence,
            weatherPattern: pattern,
            timestamp: new Date(),
          })
        }
      }
    })

    return insights
  }

  private generateCityInsights(correlations: CorrelationResult[]): Insight[] {
    const insights: Insight[] = []

    // Group by city
    const cityCorrelations = correlations.reduce(
      (acc, curr) => {
        if (!acc[curr.cityId]) {
          acc[curr.cityId] = []
        }
        acc[curr.cityId].push(curr)
        return acc
      },
      {} as Record<string, CorrelationResult[]>
    )

    // Find most responsive cities
    const cityAverages = Object.entries(cityCorrelations)
      .map(([city, results]) => ({
        city,
        avgStrength:
          results.reduce((sum, r) => sum + Math.abs(r.correlationCoefficient), 0) / results.length,
        avgConfidence: results.reduce((sum, r) => sum + r.confidence, 0) / results.length,
        count: results.length,
      }))
      .sort((a, b) => b.avgStrength - a.avgStrength)

    // Top responsive city
    if (cityAverages.length > 0) {
      const topCity = cityAverages[0]
      if (topCity.avgStrength > 0.4) {
        insights.push({
          id: `top-city-${topCity.city}-${Date.now()}`,
          type: 'neutral',
          title: 'Most Weather-Responsive City',
          description: `${topCity.city} shows the strongest weather-music relationships with consistent patterns`,
          value: `${(topCity.avgStrength * 100).toFixed(1)}% avg strength`,
          confidence: topCity.avgConfidence,
          cityId: topCity.city,
          timestamp: new Date(),
        })
      }
    }

    return insights
  }

  private generateSignificanceInsights(correlations: CorrelationResult[]): Insight[] {
    const insights: Insight[] = []

    const significantCount = correlations.filter(
      (c) => Math.abs(c.correlationCoefficient) >= this.SIGNIFICANCE_THRESHOLD
    ).length
    const significanceRate = (significantCount / correlations.length) * 100

    if (significanceRate > 50) {
      insights.push({
        id: `high-significance-${Date.now()}`,
        type: 'positive',
        title: 'High Pattern Significance',
        description:
          'More than half of weather-music correlations show statistically significant patterns',
        value: `${significanceRate.toFixed(1)}%`,
        confidence: 0.9,
        timestamp: new Date(),
      })
    } else if (significanceRate < 20) {
      insights.push({
        id: `low-significance-${Date.now()}`,
        type: 'warning',
        title: 'Low Pattern Significance',
        description:
          'Few correlations reach statistical significance - consider larger sample sizes',
        value: `${significanceRate.toFixed(1)}%`,
        confidence: 0.8,
        timestamp: new Date(),
      })
    }

    return insights
  }

  private generateTemporalInsights(correlations: CorrelationResult[]): Insight[] {
    const insights: Insight[] = []

    // Group by hour of day (simplified temporal analysis)
    const hourlyPatterns = correlations.reduce(
      (acc, curr) => {
        const hour = curr.timestamp.getHours()
        if (!acc[hour]) {
          acc[hour] = []
        }
        acc[hour].push(curr)
        return acc
      },
      {} as Record<number, CorrelationResult[]>
    )

    // Find peak correlation times
    const hourlyAverages = Object.entries(hourlyPatterns)
      .filter(([, results]) => results.length >= 2)
      .map(([hour, results]) => ({
        hour: parseInt(hour),
        avgCorrelation:
          results.reduce((sum, r) => sum + Math.abs(r.correlationCoefficient), 0) / results.length,
        count: results.length,
      }))
      .sort((a, b) => b.avgCorrelation - a.avgCorrelation)

    if (hourlyAverages.length > 0) {
      const peakHour = hourlyAverages[0]
      if (peakHour.avgCorrelation > 0.5) {
        insights.push({
          id: `temporal-peak-${peakHour.hour}-${Date.now()}`,
          type: 'neutral',
          title: 'Peak Correlation Time',
          description: `Weather-music correlations are strongest around ${peakHour.hour}:00`,
          value: `${(peakHour.avgCorrelation * 100).toFixed(1)}% avg`,
          confidence: 0.7,
          timestamp: new Date(),
        })
      }
    }

    return insights
  }

  private generatePlaylistRecommendations(
    insights: Insight[],
    correlations: CorrelationResult[]
  ): Recommendation[] {
    const recommendations: Recommendation[] = []

    // Weather-based playlist recommendations
    const weatherInsights = insights.filter((i) => i.weatherPattern && i.confidence > 0.6)

    weatherInsights.forEach((insight) => {
      if (insight.type === 'positive') {
        recommendations.push({
          id: `playlist-${insight.weatherPattern}-${Date.now()}`,
          type: 'playlist',
          title: `${insight.weatherPattern} Weather Playlist Strategy`,
          description: `Create curated playlists for ${insight.weatherPattern} weather conditions`,
          actionable: `Develop mood-boosting playlists that align with ${insight.weatherPattern} weather patterns to maximize user engagement`,
          priority: 'high',
          targetAudience: `Users in cities experiencing ${insight.weatherPattern} weather`,
          expectedImpact: 'Increased playlist engagement and user satisfaction',
          basedOnInsights: [insight.id],
          timestamp: new Date(),
        })
      }
    })

    return recommendations
  }

  private generateMarketingRecommendations(
    insights: Insight[],
    correlations: CorrelationResult[]
  ): Recommendation[] {
    const recommendations: Recommendation[] = []

    // City-specific marketing
    const cityInsights = insights.filter((i) => i.cityId && i.confidence > 0.7)

    cityInsights.forEach((insight) => {
      recommendations.push({
        id: `marketing-${insight.cityId}-${Date.now()}`,
        type: 'marketing',
        title: `Targeted Marketing for ${insight.cityId}`,
        description: `Focus marketing efforts on weather-responsive audience in ${insight.cityId}`,
        actionable: `Launch weather-aware marketing campaigns in ${insight.cityId} that adapt messaging based on current weather conditions`,
        priority: 'medium',
        targetAudience: `Music streaming users in ${insight.cityId}`,
        expectedImpact: 'Higher conversion rates and user acquisition',
        basedOnInsights: [insight.id],
        timestamp: new Date(),
      })
    })

    return recommendations
  }

  private generateContentRecommendations(
    insights: Insight[],
    correlations: CorrelationResult[]
  ): Recommendation[] {
    const recommendations: Recommendation[] = []

    // Content strategy based on patterns
    const significantInsights = insights.filter(
      (i) => i.confidence > this.HIGH_CONFIDENCE_THRESHOLD
    )

    if (significantInsights.length > 3) {
      recommendations.push({
        id: `content-strategy-${Date.now()}`,
        type: 'content',
        title: 'Weather-Music Content Strategy',
        description: 'Develop content that highlights weather-music correlations',
        actionable:
          'Create blog posts, social media content, and user insights that showcase how weather influences music preferences',
        priority: 'medium',
        targetAudience: 'Music enthusiasts and data-driven users',
        expectedImpact: 'Increased user engagement and brand differentiation',
        basedOnInsights: significantInsights.map((i) => i.id),
        timestamp: new Date(),
      })
    }

    return recommendations
  }

  private generateTimingRecommendations(
    insights: Insight[],
    correlations: CorrelationResult[]
  ): Recommendation[] {
    const recommendations: Recommendation[] = []

    // Timing-based recommendations
    const temporalInsights = insights.filter(
      (i) => i.title.includes('Time') || i.title.includes('Peak')
    )

    temporalInsights.forEach((insight) => {
      recommendations.push({
        id: `timing-${Date.now()}`,
        type: 'timing',
        title: 'Optimal Engagement Timing',
        description: 'Time content and notifications based on correlation patterns',
        actionable:
          'Schedule push notifications and content releases during peak weather-music correlation periods',
        priority: 'low',
        targetAudience: 'All active users',
        expectedImpact: 'Improved notification engagement rates',
        basedOnInsights: [insight.id],
        timestamp: new Date(),
      })
    })

    return recommendations
  }

  private generateRegionalRecommendations(
    insights: Insight[],
    correlations: CorrelationResult[]
  ): Recommendation[] {
    const recommendations: Recommendation[] = []

    // Regional expansion recommendations
    const cityInsights = insights.filter((i) => i.cityId && i.confidence > 0.6)
    const topCities = [...new Set(cityInsights.map((i) => i.cityId))].slice(0, 3)

    if (topCities.length > 1) {
      recommendations.push({
        id: `regional-expansion-${Date.now()}`,
        type: 'regional',
        title: 'Regional Expansion Strategy',
        description: 'Expand weather-music features to high-correlation cities',
        actionable: `Prioritize feature rollout and marketing in ${topCities.join(', ')} where weather-music correlations are strongest`,
        priority: 'high',
        targetAudience: 'Product and marketing teams',
        expectedImpact: 'Maximized feature adoption and user engagement',
        basedOnInsights: cityInsights.map((i) => i.id),
        timestamp: new Date(),
      })
    }

    return recommendations
  }

  private getPriorityScore(priority: string): number {
    switch (priority) {
      case 'high':
        return 3
      case 'medium':
        return 2
      case 'low':
        return 1
      default:
        return 0
    }
  }

  private adjustConfidenceForPreferences(insight: Insight, preferences: UserPreferences): number {
    let adjustedConfidence = insight.confidence

    // Boost confidence for preferred cities
    if (insight.cityId && preferences.preferredCities.includes(insight.cityId)) {
      adjustedConfidence = Math.min(1, adjustedConfidence * 1.2)
    }

    // Boost confidence for preferred insight types
    if (preferences.insightTypes.includes(insight.type)) {
      adjustedConfidence = Math.min(1, adjustedConfidence * 1.1)
    }

    return adjustedConfidence
  }
}
