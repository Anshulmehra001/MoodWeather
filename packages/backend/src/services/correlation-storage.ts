import { CorrelationResult, CorrelationRecord } from 'shared'

export interface CorrelationStorage {
  storeCorrelationResult(result: CorrelationResult): Promise<void>
  getCorrelationResults(
    cityId: string,
    dateRange?: { start: Date; end: Date }
  ): Promise<CorrelationResult[]>
  getCachedCorrelation(cacheKey: string): Promise<CorrelationResult | null>
  setCachedCorrelation(cacheKey: string, result: CorrelationResult): Promise<void>
  clearCache(): Promise<void>
}

/**
 * In-memory storage implementation for correlation results
 * In production, this would be replaced with a proper database like InfluxDB
 */
export class InMemoryCorrelationStorage implements CorrelationStorage {
  private correlationResults = new Map<string, CorrelationResult[]>()
  private correlationCache = new Map<string, CorrelationResult>()

  async storeCorrelationResult(result: CorrelationResult): Promise<void> {
    const cityId = result.cityId

    if (!this.correlationResults.has(cityId)) {
      this.correlationResults.set(cityId, [])
    }

    this.correlationResults.get(cityId)!.push(result)

    // Also cache the result with a date-based key
    const cacheKey = `${cityId}-${result.timestamp.toISOString().split('T')[0]}`
    await this.setCachedCorrelation(cacheKey, result)
  }

  async getCorrelationResults(
    cityId: string,
    dateRange?: { start: Date; end: Date }
  ): Promise<CorrelationResult[]> {
    // Handle 'all' cityId to get results from all cities
    if (cityId === 'all') {
      const allResults: CorrelationResult[] = []
      for (const cityResults of this.correlationResults.values()) {
        allResults.push(...cityResults)
      }

      if (!dateRange) {
        return [...allResults]
      }

      return allResults.filter(
        (result) => result.timestamp >= dateRange.start && result.timestamp <= dateRange.end
      )
    }

    const cityResults = this.correlationResults.get(cityId) || []

    if (!dateRange) {
      return [...cityResults]
    }

    return cityResults.filter(
      (result) => result.timestamp >= dateRange.start && result.timestamp <= dateRange.end
    )
  }

  async getCachedCorrelation(cacheKey: string): Promise<CorrelationResult | null> {
    return this.correlationCache.get(cacheKey) || null
  }

  async setCachedCorrelation(cacheKey: string, result: CorrelationResult): Promise<void> {
    this.correlationCache.set(cacheKey, result)
  }

  async clearCache(): Promise<void> {
    this.correlationCache.clear()
    this.correlationResults.clear()
  }

  // Additional utility methods for pattern recognition
  async getSeasonalPatterns(cityId: string): Promise<CorrelationRecord[]> {
    const results = await this.getCorrelationResults(cityId)

    // Convert CorrelationResult to CorrelationRecord format for pattern analysis
    const records: CorrelationRecord[] = results.map((result) => ({
      id: `${result.cityId}-${result.timestamp.getTime()}`,
      cityId: result.cityId,
      weatherCondition: result.weatherPattern as any, // Type conversion needed
      musicMoodScore: result.musicMoodScore,
      correlationStrength: result.correlationCoefficient,
      statisticalSignificance: 1 - result.confidence,
      sampleSize: result.sampleSize,
      timeWindow: {
        start: result.timestamp,
        end: result.timestamp,
      },
      insights: [],
    }))

    return records
  }
}
