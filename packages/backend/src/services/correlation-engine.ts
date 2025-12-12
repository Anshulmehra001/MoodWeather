import {
  WeatherData,
  MusicData,
  CorrelationResult,
  CorrelationRecord,
  WeatherCondition,
} from 'shared'
import { CorrelationStorage, InMemoryCorrelationStorage } from './correlation-storage.js'

export interface CorrelationEngine {
  calculatePearsonCorrelation(weatherData: number[], musicData: number[]): number
  calculateSpearmanCorrelation(weatherData: number[], musicData: number[]): number
  calculateStatisticalSignificance(correlation: number, sampleSize: number): number
  detectSignificantCorrelations(correlations: CorrelationResult[]): CorrelationResult[]
  analyzeWeatherMusicCorrelation(
    weatherData: WeatherData[],
    musicData: MusicData[]
  ): Promise<CorrelationResult[]>
  recognizeSeasonalPatterns(correlations: CorrelationRecord[]): Promise<CorrelationRecord[]>
}

export class CorrelationAnalysisEngine implements CorrelationEngine {
  private storage: CorrelationStorage
  private readonly SIGNIFICANCE_THRESHOLD = 0.6

  constructor(storage?: CorrelationStorage) {
    this.storage = storage || new InMemoryCorrelationStorage()
  }

  /**
   * Calculate Pearson correlation coefficient between two datasets
   */
  calculatePearsonCorrelation(x: number[], y: number[]): number {
    if (x.length !== y.length || x.length === 0) {
      return 0
    }

    const n = x.length
    const sumX = x.reduce((a, b) => a + b, 0)
    const sumY = y.reduce((a, b) => a + b, 0)
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0)
    const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0)
    const sumY2 = y.reduce((sum, yi) => sum + yi * yi, 0)

    const numerator = n * sumXY - sumX * sumY
    const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY))

    if (denominator === 0) {
      return 0
    }

    const correlation = numerator / denominator

    // Ensure correlation is within valid range [-1, 1]
    return Math.max(-1, Math.min(1, correlation))
  }

  /**
   * Calculate Spearman rank correlation coefficient
   */
  calculateSpearmanCorrelation(x: number[], y: number[]): number {
    if (x.length !== y.length || x.length === 0) {
      return 0
    }

    // Create rank arrays
    const xRanks = this.getRanks(x)
    const yRanks = this.getRanks(y)

    // Calculate Pearson correlation on ranks
    const correlation = this.calculatePearsonCorrelation(xRanks, yRanks)

    // Ensure correlation is within valid range [-1, 1]
    return Math.max(-1, Math.min(1, correlation))
  }

  /**
   * Calculate statistical significance using t-test
   */
  calculateStatisticalSignificance(correlation: number, sampleSize: number): number {
    if (sampleSize <= 2 || Math.abs(correlation) === 1) {
      return 0
    }

    const t = correlation * Math.sqrt((sampleSize - 2) / (1 - correlation * correlation))
    const degreesOfFreedom = sampleSize - 2

    // Simplified p-value approximation for t-distribution
    // For a more accurate implementation, you would use a proper t-distribution function
    const pValue = 2 * (1 - this.approximateTCDF(Math.abs(t), degreesOfFreedom))

    return Math.max(0, Math.min(1, pValue))
  }

  /**
   * Detect correlations that exceed the significance threshold
   */
  detectSignificantCorrelations(correlations: CorrelationResult[]): CorrelationResult[] {
    return correlations.filter(
      (correlation) => Math.abs(correlation.correlationCoefficient) >= this.SIGNIFICANCE_THRESHOLD
    )
  }

  /**
   * Analyze correlation between weather and music data
   */
  async analyzeWeatherMusicCorrelation(
    weatherData: WeatherData[],
    musicData: MusicData[]
  ): Promise<CorrelationResult[]> {
    const results: CorrelationResult[] = []

    // Group data by city/region
    const weatherByCity = new Map<string, WeatherData[]>()
    const musicByRegion = new Map<string, MusicData[]>()

    weatherData.forEach((weather) => {
      if (!weatherByCity.has(weather.cityId)) {
        weatherByCity.set(weather.cityId, [])
      }
      weatherByCity.get(weather.cityId)!.push(weather)
    })

    musicData.forEach((music) => {
      if (!musicByRegion.has(music.region)) {
        musicByRegion.set(music.region, [])
      }
      musicByRegion.get(music.region)!.push(music)
    })

    // Calculate correlations for matching cities/regions
    for (const [cityId, cityWeatherData] of weatherByCity) {
      const regionMusicData = musicByRegion.get(cityId)

      if (regionMusicData && cityWeatherData.length > 1 && regionMusicData.length > 1) {
        const weatherValues = cityWeatherData.map((w) => w.temperature)
        const musicMoodValues = regionMusicData.map((m) => m.averageMoodScore)

        if (weatherValues.length === musicMoodValues.length) {
          const correlation = this.calculatePearsonCorrelation(weatherValues, musicMoodValues)
          const significance = this.calculateStatisticalSignificance(
            correlation,
            weatherValues.length
          )

          const result: CorrelationResult = {
            cityId,
            weatherPattern: this.categorizeWeatherPattern(cityWeatherData),
            musicMoodScore: musicMoodValues.reduce((a, b) => a + b, 0) / musicMoodValues.length,
            correlationCoefficient: correlation,
            confidence: 1 - significance,
            sampleSize: weatherValues.length,
            timestamp: new Date(),
          }

          results.push(result)

          // Store the result
          await this.storage.storeCorrelationResult(result)
        }
      }
    }

    return results
  }

  /**
   * Recognize seasonal patterns in correlation data
   */
  async recognizeSeasonalPatterns(correlations: CorrelationRecord[]): Promise<CorrelationRecord[]> {
    // Group correlations by month to identify seasonal patterns
    const monthlyPatterns = new Map<number, CorrelationRecord[]>()

    correlations.forEach((correlation) => {
      const month = correlation.timeWindow.start.getMonth()
      if (!monthlyPatterns.has(month)) {
        monthlyPatterns.set(month, [])
      }
      monthlyPatterns.get(month)!.push(correlation)
    })

    const patternsWithSeasonalInsights: CorrelationRecord[] = []

    for (const [month, monthCorrelations] of monthlyPatterns) {
      if (monthCorrelations.length >= 2) {
        const avgCorrelation =
          monthCorrelations.reduce((sum, c) => sum + c.correlationStrength, 0) /
          monthCorrelations.length

        monthCorrelations.forEach((correlation) => {
          const seasonalInsight = this.generateSeasonalInsight(month, avgCorrelation)
          const enhancedCorrelation: CorrelationRecord = {
            ...correlation,
            insights: [...correlation.insights, seasonalInsight],
          }
          patternsWithSeasonalInsights.push(enhancedCorrelation)
        })
      } else {
        patternsWithSeasonalInsights.push(...monthCorrelations)
      }
    }

    return patternsWithSeasonalInsights
  }

  /**
   * Get cached correlation results for a city
   */
  async getCachedCorrelations(
    cityId: string,
    dateRange?: { start: Date; end: Date }
  ): Promise<CorrelationResult[]> {
    return this.storage.getCorrelationResults(cityId, dateRange)
  }

  /**
   * Get seasonal patterns for a specific city
   */
  async getSeasonalPatternsForCity(cityId: string): Promise<CorrelationRecord[]> {
    const seasonalRecords = await this.storage.getSeasonalPatterns(cityId)
    return this.recognizeSeasonalPatterns(seasonalRecords)
  }

  /**
   * Helper method to get ranks for Spearman correlation
   */
  private getRanks(values: number[]): number[] {
    const indexed = values.map((value, index) => ({ value, index }))
    indexed.sort((a, b) => a.value - b.value)

    const ranks = new Array(values.length)
    for (let i = 0; i < indexed.length; i++) {
      ranks[indexed[i].index] = i + 1
    }

    return ranks
  }

  /**
   * Approximate t-distribution CDF for statistical significance
   */
  private approximateTCDF(t: number, df: number): number {
    // Simplified approximation - in production, use a proper statistical library
    const x = t / Math.sqrt(df)
    return 0.5 + 0.5 * Math.sign(x) * Math.sqrt(1 - Math.exp((-2 * x * x) / Math.PI))
  }

  /**
   * Categorize weather pattern from weather data
   */
  private categorizeWeatherPattern(weatherData: WeatherData[]): string {
    const conditions = weatherData.map((w) => w.weatherCondition)
    const mostCommon = this.getMostFrequent(conditions)
    return mostCommon
  }

  /**
   * Get most frequent element in array
   */
  private getMostFrequent<T>(arr: T[]): T {
    const frequency = new Map<T, number>()
    arr.forEach((item) => {
      frequency.set(item, (frequency.get(item) || 0) + 1)
    })

    let maxCount = 0
    let mostFrequent = arr[0]
    for (const [item, count] of frequency) {
      if (count > maxCount) {
        maxCount = count
        mostFrequent = item
      }
    }

    return mostFrequent
  }

  /**
   * Generate seasonal insight based on month and correlation
   */
  private generateSeasonalInsight(month: number, avgCorrelation: number): string {
    const seasons = [
      'Winter',
      'Winter',
      'Spring',
      'Spring',
      'Spring',
      'Summer',
      'Summer',
      'Summer',
      'Fall',
      'Fall',
      'Fall',
      'Winter',
    ]
    const season = seasons[month]

    if (Math.abs(avgCorrelation) > 0.6) {
      return `Strong ${avgCorrelation > 0 ? 'positive' : 'negative'} correlation observed during ${season} months`
    } else {
      return `Weak correlation pattern during ${season} season`
    }
  }
}
