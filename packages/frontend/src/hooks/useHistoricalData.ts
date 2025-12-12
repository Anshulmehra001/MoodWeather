import { useState, useCallback } from 'react'
import axios from 'axios'

interface DateRange {
  startDate: Date
  endDate: Date
}

interface HistoricalDataPoint {
  id: string
  cityId: string
  weatherCondition: string
  musicMoodScore: number
  correlationStrength: number
  statisticalSignificance: number
  sampleSize: number
  timeWindow: {
    start: string
    end: string
  }
  insights: string[]
}

interface SeasonalPattern {
  season: 'spring' | 'summer' | 'autumn' | 'winter'
  averageValue: number
  confidence: number
  trend: 'increasing' | 'decreasing' | 'stable'
}

interface TrendAnalysis {
  direction: 'upward' | 'downward' | 'stable'
  strength: number
  confidence: number
  prediction: number[]
  timeframe: string
}

interface PatternAnalysis {
  seasonalPatterns: SeasonalPattern[]
  trendAnalysis: TrendAnalysis
  anomalies: any[]
  correlationStrength: number
}

interface PatternAnalysisResult {
  cityId: string
  dateRange: DateRange
  patternAnalysis: PatternAnalysis
  dataPoints: number
}

export const useHistoricalData = (cityId: string) => {
  const [historicalData, setHistoricalData] = useState<HistoricalDataPoint[]>([])
  const [patternAnalysis, setPatternAnalysis] = useState<PatternAnalysisResult | null>(null)
  const [seasonalPatterns, setSeasonalPatterns] = useState<SeasonalPattern[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001'

  const fetchHistoricalData = useCallback(
    async (dateRange: DateRange) => {
      if (!cityId) return

      try {
        setLoading(true)
        setError(null)

        const startDate = dateRange.startDate.toISOString().split('T')[0]
        const endDate = dateRange.endDate.toISOString().split('T')[0]

        const response = await axios.get(`${API_BASE_URL}/api/correlations/historical/${cityId}`, {
          params: { startDate, endDate },
        })

        if (response.data.success) {
          setHistoricalData(response.data.data)
        } else {
          throw new Error('Failed to fetch historical data')
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch historical data'
        setError(errorMessage)
        console.error('Error fetching historical data:', err)
      } finally {
        setLoading(false)
      }
    },
    [cityId, API_BASE_URL]
  )

  const fetchPatternAnalysis = useCallback(
    async (dateRange: DateRange) => {
      if (!cityId) return

      try {
        setLoading(true)
        setError(null)

        const startDate = dateRange.startDate.toISOString().split('T')[0]
        const endDate = dateRange.endDate.toISOString().split('T')[0]

        const response = await axios.get(`${API_BASE_URL}/api/correlations/patterns/${cityId}`, {
          params: { startDate, endDate },
        })

        if (response.data.success) {
          setPatternAnalysis(response.data.data)
        } else {
          throw new Error('Failed to fetch pattern analysis')
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch pattern analysis'
        setError(errorMessage)
        console.error('Error fetching pattern analysis:', err)
      } finally {
        setLoading(false)
      }
    },
    [cityId, API_BASE_URL]
  )

  const fetchSeasonalPatterns = useCallback(async () => {
    if (!cityId) return

    try {
      setLoading(true)
      setError(null)

      const response = await axios.get(`${API_BASE_URL}/api/correlations/seasonal/${cityId}`)

      if (response.data.success) {
        setSeasonalPatterns(response.data.data)
      } else {
        throw new Error('Failed to fetch seasonal patterns')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch seasonal patterns'
      setError(errorMessage)
      console.error('Error fetching seasonal patterns:', err)
    } finally {
      setLoading(false)
    }
  }, [cityId, API_BASE_URL])

  const exportData = useCallback(
    async (dataType: 'weather' | 'music' | 'correlation', dateRange: DateRange) => {
      try {
        const startDate = dateRange.startDate.toISOString().split('T')[0]
        const endDate = dateRange.endDate.toISOString().split('T')[0]

        const response = await axios.get(`${API_BASE_URL}/api/correlations/export`, {
          params: { dataType, startDate, endDate },
          responseType: 'blob',
        })

        // Create download link
        const blob = new Blob([response.data], { type: 'application/json' })
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `${dataType}-export-${startDate}-${endDate}.json`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        window.URL.revokeObjectURL(url)
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to export data'
        setError(errorMessage)
        console.error('Error exporting data:', err)
        throw err
      }
    },
    [API_BASE_URL]
  )

  const fetchAllData = useCallback(
    async (dateRange: DateRange) => {
      await Promise.all([
        fetchHistoricalData(dateRange),
        fetchPatternAnalysis(dateRange),
        fetchSeasonalPatterns(),
      ])
    },
    [fetchHistoricalData, fetchPatternAnalysis, fetchSeasonalPatterns]
  )

  return {
    historicalData,
    patternAnalysis,
    seasonalPatterns,
    loading,
    error,
    fetchHistoricalData,
    fetchPatternAnalysis,
    fetchSeasonalPatterns,
    fetchAllData,
    exportData,
  }
}
