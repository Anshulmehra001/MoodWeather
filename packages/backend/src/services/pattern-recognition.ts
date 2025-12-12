import { logger } from '../utils/logger'

export interface PatternData {
  timestamp: Date
  value: number
  metadata?: Record<string, any>
}

export interface SeasonalPattern {
  season: 'spring' | 'summer' | 'autumn' | 'winter'
  averageValue: number
  confidence: number
  trend: 'increasing' | 'decreasing' | 'stable'
}

export interface TrendAnalysis {
  direction: 'upward' | 'downward' | 'stable'
  strength: number // 0-1 scale
  confidence: number // 0-1 scale
  prediction: number[]
  timeframe: string
}

export interface PatternRecognitionResult {
  seasonalPatterns: SeasonalPattern[]
  trendAnalysis: TrendAnalysis
  anomalies: PatternData[]
  correlationStrength: number
}

export class PatternRecognitionEngine {
  private readonly minDataPoints: number

  constructor(minDataPoints = 30) {
    this.minDataPoints = minDataPoints
  }

  /**
   * Analyzes patterns in historical data
   */
  async analyzePatterns(data: PatternData[]): Promise<PatternRecognitionResult> {
    try {
      if (data.length < this.minDataPoints) {
        throw new Error(
          `Insufficient data points. Need at least ${this.minDataPoints}, got ${data.length}`
        )
      }

      // Sort data by timestamp
      const sortedData = [...data].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())

      const seasonalPatterns = this.detectSeasonalPatterns(sortedData)
      const trendAnalysis = this.analyzeTrends(sortedData)
      const anomalies = this.detectAnomalies(sortedData)
      const correlationStrength = this.calculateCorrelationStrength(sortedData)

      logger.info('Pattern analysis completed', {
        dataPoints: data.length,
        seasonalPatterns: seasonalPatterns.length,
        anomalies: anomalies.length,
        correlationStrength,
      })

      return {
        seasonalPatterns,
        trendAnalysis,
        anomalies,
        correlationStrength,
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      logger.error('Pattern analysis failed', { error: errorMessage })
      throw error
    }
  }

  /**
   * Detects seasonal patterns in the data
   */
  private detectSeasonalPatterns(data: PatternData[]): SeasonalPattern[] {
    const seasonalData = this.groupBySeasons(data)
    const patterns: SeasonalPattern[] = []

    for (const [season, seasonData] of Object.entries(seasonalData)) {
      if (seasonData.length === 0) continue

      const averageValue = seasonData.reduce((sum, d) => sum + d.value, 0) / seasonData.length
      const variance = this.calculateVariance(seasonData.map((d) => d.value))
      const confidence = Math.max(0, 1 - variance / (averageValue * averageValue + 1))

      // Calculate trend within season
      const trend = this.calculateSeasonalTrend(seasonData)

      patterns.push({
        season: season as SeasonalPattern['season'],
        averageValue,
        confidence: Math.min(1, confidence),
        trend,
      })
    }

    return patterns
  }

  /**
   * Analyzes overall trends in the data
   */
  private analyzeTrends(data: PatternData[]): TrendAnalysis {
    const values = data.map((d) => d.value)
    const timePoints = data.map((d, i) => i)

    // Calculate linear regression
    const { slope, correlation } = this.linearRegression(timePoints, values)

    // Handle NaN values
    const safeSlope = isNaN(slope) ? 0 : slope
    const safeCorrelation = isNaN(correlation) ? 0 : correlation

    // Determine trend direction with more precise threshold handling
    let direction: TrendAnalysis['direction']
    if (Math.abs(safeSlope) <= 0.01) {
      direction = 'stable'
    } else if (safeSlope > 0.01) {
      direction = 'upward'
    } else {
      direction = 'downward'
    }

    // Calculate trend strength
    const strength = Math.min(1, Math.max(0, Math.abs(safeCorrelation)))
    const confidence = Math.min(1, Math.max(0, Math.abs(safeCorrelation) * 0.8 + 0.2))

    // Generate simple prediction (next 5 points)
    const lastIndex = data.length - 1
    const prediction = []
    for (let i = 1; i <= 5; i++) {
      const predictedValue = values[lastIndex] + safeSlope * i
      prediction.push(Math.max(0, isNaN(predictedValue) ? values[lastIndex] : predictedValue))
    }

    return {
      direction,
      strength,
      confidence,
      prediction,
      timeframe: `${data.length} data points`,
    }
  }

  /**
   * Detects anomalies in the data using statistical methods
   */
  private detectAnomalies(data: PatternData[]): PatternData[] {
    const values = data.map((d) => d.value)
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length
    const variance = this.calculateVariance(values)
    const stdDev = Math.sqrt(variance)

    // Handle edge cases where standard deviation is 0 or very small
    if (stdDev < 0.001) {
      // For nearly constant data, use a different approach
      const maxValue = Math.max(...values)
      const minValue = Math.min(...values)
      const range = maxValue - minValue

      // If there's significant range despite low stdDev, detect extreme values
      if (range > mean * 0.5) {
        return data.filter((d) => d.value === maxValue || d.value === minValue)
      }
      return []
    }

    // Use 2 standard deviations as threshold
    const threshold = 2 * stdDev

    return data.filter((d) => Math.abs(d.value - mean) > threshold)
  }

  /**
   * Calculates correlation strength between time and values
   */
  private calculateCorrelationStrength(data: PatternData[]): number {
    const values = data.map((d) => d.value)
    const timePoints = data.map((d, i) => i)

    const { correlation } = this.linearRegression(timePoints, values)
    const safeCorrelation = isNaN(correlation) ? 0 : Math.abs(correlation)
    // Clamp to [0, 1] to handle floating point precision issues
    return Math.min(1, Math.max(0, safeCorrelation))
  }

  /**
   * Groups data by seasons
   */
  private groupBySeasons(data: PatternData[]): Record<string, PatternData[]> {
    const seasons: Record<string, PatternData[]> = {
      spring: [],
      summer: [],
      autumn: [],
      winter: [],
    }

    data.forEach((dataPoint) => {
      const month = dataPoint.timestamp.getMonth()
      if (month >= 2 && month <= 4) seasons.spring.push(dataPoint)
      else if (month >= 5 && month <= 7) seasons.summer.push(dataPoint)
      else if (month >= 8 && month <= 10) seasons.autumn.push(dataPoint)
      else seasons.winter.push(dataPoint)
    })

    return seasons
  }

  /**
   * Calculates seasonal trend
   */
  private calculateSeasonalTrend(seasonData: PatternData[]): SeasonalPattern['trend'] {
    if (seasonData.length < 2) return 'stable'

    const values = seasonData.map((d) => d.value)
    const timePoints = seasonData.map((d, i) => i)
    const { slope } = this.linearRegression(timePoints, values)

    if (Math.abs(slope) < 0.01) return 'stable'
    return slope > 0 ? 'increasing' : 'decreasing'
  }

  /**
   * Calculates variance of an array of numbers
   */
  private calculateVariance(values: number[]): number {
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length
    const squaredDiffs = values.map((v) => Math.pow(v - mean, 2))
    return squaredDiffs.reduce((sum, diff) => sum + diff, 0) / values.length
  }

  /**
   * Performs linear regression
   */
  private linearRegression(
    x: number[],
    y: number[]
  ): { slope: number; intercept: number; correlation: number } {
    const n = x.length
    const sumX = x.reduce((sum, val) => sum + val, 0)
    const sumY = y.reduce((sum, val) => sum + val, 0)
    const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0)
    const sumXX = x.reduce((sum, val) => sum + val * val, 0)
    const sumYY = y.reduce((sum, val) => sum + val * val, 0)

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)
    const intercept = (sumY - slope * sumX) / n

    // Calculate correlation coefficient
    const numerator = n * sumXY - sumX * sumY
    const denominator = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY))
    const correlation = denominator === 0 ? 0 : numerator / denominator

    return { slope, intercept, correlation }
  }
}
