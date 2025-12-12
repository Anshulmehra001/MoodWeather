import React, { useState, useEffect } from 'react'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { LoadingSpinner } from '../ui/LoadingSpinner'
import { InsightsCard, Insight } from './InsightsCard'
import { RecommendationCard, Recommendation } from './RecommendationCard'

interface InsightsSummary {
  totalInsights: number
  significantPatterns: number
  strongestCorrelation: number
  mostInfluentialWeather: string
  topCity: string
  recommendations: number
}

interface InsightsDashboardProps {
  cityId?: string
  dateRange?: { start: Date; end: Date }
  onExport?: () => void
  onRefresh?: () => void
}

export const InsightsDashboard: React.FC<InsightsDashboardProps> = ({
  cityId,
  dateRange,
  onExport,
  onRefresh,
}) => {
  const [insights, setInsights] = useState<Insight[]>([])
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [summary, setSummary] = useState<InsightsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'insights' | 'recommendations' | 'summary'>('insights')
  const [dismissedInsights, setDismissedInsights] = useState<Set<string>>(new Set())
  const [dismissedRecommendations, setDismissedRecommendations] = useState<Set<string>>(new Set())

  const fetchInsights = async () => {
    try {
      setLoading(true)
      setError(null)

      const params = new URLSearchParams()
      if (cityId) params.append('cityId', cityId)
      if (dateRange) {
        params.append(
          'dateRange',
          JSON.stringify({
            start: dateRange.start.toISOString(),
            end: dateRange.end.toISOString(),
          })
        )
      }

      const response = await fetch(`/api/insights?${params}`)
      if (!response.ok) {
        throw new Error(`Failed to fetch insights: ${response.statusText}`)
      }

      const data = await response.json()

      // Convert timestamp strings back to Date objects
      const processedInsights = data.insights.map((insight: any) => ({
        ...insight,
        timestamp: new Date(insight.timestamp),
      }))

      const processedRecommendations = data.recommendations.map((rec: any) => ({
        ...rec,
        timestamp: new Date(rec.timestamp),
      }))

      setInsights(processedInsights)
      setRecommendations(processedRecommendations)
      setSummary(data.summary)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch insights')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchInsights()
  }, [cityId, dateRange])

  const handleRefresh = () => {
    fetchInsights()
    onRefresh?.()
  }

  const handleExportInsights = async () => {
    try {
      const params = new URLSearchParams()
      if (cityId) params.append('cityId', cityId)
      if (dateRange) {
        params.append(
          'dateRange',
          JSON.stringify({
            start: dateRange.start.toISOString(),
            end: dateRange.end.toISOString(),
          })
        )
      }

      const response = await fetch(`/api/insights/export?${params}`)
      if (!response.ok) {
        throw new Error('Failed to export insights')
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `weather-music-insights-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      onExport?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export insights')
    }
  }

  const handleShareInsight = (insight: Insight) => {
    if (navigator.share) {
      navigator.share({
        title: `Weather-Music Insight: ${insight.title}`,
        text: insight.description,
        url: window.location.href,
      })
    } else {
      // Fallback: copy to clipboard
      const shareText = `${insight.title}\n${insight.description}\n\nFrom MoodWeather Dashboard`
      navigator.clipboard.writeText(shareText)
      alert('Insight copied to clipboard!')
    }
  }

  const handleShareRecommendation = (recommendation: Recommendation) => {
    if (navigator.share) {
      navigator.share({
        title: `Weather-Music Recommendation: ${recommendation.title}`,
        text: `${recommendation.description}\n\nAction: ${recommendation.actionable}`,
        url: window.location.href,
      })
    } else {
      // Fallback: copy to clipboard
      const shareText = `${recommendation.title}\n${recommendation.description}\n\nAction: ${recommendation.actionable}\n\nFrom MoodWeather Dashboard`
      navigator.clipboard.writeText(shareText)
      alert('Recommendation copied to clipboard!')
    }
  }

  const handleDismissInsight = (insightId: string) => {
    setDismissedInsights((prev) => new Set([...prev, insightId]))
  }

  const handleDismissRecommendation = (recommendationId: string) => {
    setDismissedRecommendations((prev) => new Set([...prev, recommendationId]))
  }

  const filteredInsights = insights.filter((insight) => !dismissedInsights.has(insight.id))
  const filteredRecommendations = recommendations.filter(
    (rec) => !dismissedRecommendations.has(rec.id)
  )

  if (loading) {
    return (
      <Card title="Insights & Recommendations" className="h-96">
        <div className="flex items-center justify-center h-full">
          <LoadingSpinner />
        </div>
      </Card>
    )
  }

  if (error) {
    return (
      <Card title="Insights & Recommendations" className="h-96">
        <div className="flex flex-col items-center justify-center h-full text-center">
          <div className="text-red-500 mb-4">⚠️ Error loading insights</div>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={handleRefresh} className="bg-blue-600 text-white">
            Try Again
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card>
        <div className="p-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-800">Insights & Recommendations</h2>
            <div className="flex gap-2">
              <Button
                onClick={handleRefresh}
                className="text-sm px-3 py-1 bg-blue-100 text-blue-700 hover:bg-blue-200"
              >
                🔄 Refresh
              </Button>
              <Button
                onClick={handleExportInsights}
                className="text-sm px-3 py-1 bg-green-100 text-green-700 hover:bg-green-200"
              >
                📥 Export
              </Button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('insights')}
              className={`px-4 py-2 text-sm font-medium border-b-2 ${
                activeTab === 'insights'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Insights ({filteredInsights.length})
            </button>
            <button
              onClick={() => setActiveTab('recommendations')}
              className={`px-4 py-2 text-sm font-medium border-b-2 ${
                activeTab === 'recommendations'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Recommendations ({filteredRecommendations.length})
            </button>
            <button
              onClick={() => setActiveTab('summary')}
              className={`px-4 py-2 text-sm font-medium border-b-2 ${
                activeTab === 'summary'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Summary
            </button>
          </div>
        </div>
      </Card>

      {/* Content */}
      {activeTab === 'insights' && (
        <div className="space-y-4">
          {filteredInsights.length === 0 ? (
            <Card>
              <div className="p-8 text-center text-gray-500">
                <div className="text-4xl mb-4">🔍</div>
                <h3 className="text-lg font-medium mb-2">No Insights Available</h3>
                <p className="text-sm">
                  {cityId
                    ? `No insights found for ${cityId}. Try selecting a different city or date range.`
                    : 'No insights found. Try refreshing or adjusting your filters.'}
                </p>
              </div>
            </Card>
          ) : (
            filteredInsights.map((insight) => (
              <InsightsCard
                key={insight.id}
                insight={insight}
                onShare={handleShareInsight}
                onDismiss={handleDismissInsight}
              />
            ))
          )}
        </div>
      )}

      {activeTab === 'recommendations' && (
        <div className="space-y-4">
          {filteredRecommendations.length === 0 ? (
            <Card>
              <div className="p-8 text-center text-gray-500">
                <div className="text-4xl mb-4">💡</div>
                <h3 className="text-lg font-medium mb-2">No Recommendations Available</h3>
                <p className="text-sm">
                  Recommendations will appear when sufficient correlation patterns are detected.
                </p>
              </div>
            </Card>
          ) : (
            filteredRecommendations.map((recommendation) => (
              <RecommendationCard
                key={recommendation.id}
                recommendation={recommendation}
                onShare={handleShareRecommendation}
                onDismiss={handleDismissRecommendation}
              />
            ))
          )}
        </div>
      )}

      {activeTab === 'summary' && summary && (
        <Card>
          <div className="p-6">
            <h3 className="text-lg font-semibold mb-4">Insights Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{summary.totalInsights}</div>
                <div className="text-sm text-gray-600">Total Insights</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {summary.significantPatterns}
                </div>
                <div className="text-sm text-gray-600">Significant Patterns</div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{summary.recommendations}</div>
                <div className="text-sm text-gray-600">Recommendations</div>
              </div>
              <div className="text-center p-4 bg-yellow-50 rounded-lg">
                <div className="text-2xl font-bold text-yellow-600">
                  {(summary.strongestCorrelation * 100).toFixed(1)}%
                </div>
                <div className="text-sm text-gray-600">Strongest Correlation</div>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <div className="text-lg font-bold text-red-600">
                  {summary.mostInfluentialWeather}
                </div>
                <div className="text-sm text-gray-600">Top Weather Pattern</div>
              </div>
              <div className="text-center p-4 bg-indigo-50 rounded-lg">
                <div className="text-lg font-bold text-indigo-600">{summary.topCity}</div>
                <div className="text-sm text-gray-600">Most Responsive City</div>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
