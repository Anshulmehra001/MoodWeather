import React from 'react'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { CorrelationResult } from '../../../../../packages/shared/src/types/correlation'

interface CorrelationInsightsProps {
  correlations: CorrelationResult[]
  summary: {
    totalCorrelations: number
    significantCorrelations: number
    averageCorrelation: number
  }
  onRefresh?: () => void
}

export const CorrelationInsights: React.FC<CorrelationInsightsProps> = ({
  correlations,
  summary,
  onRefresh,
}) => {
  // Generate insights from correlation data
  const generateInsights = () => {
    const insights: Array<{
      type: 'positive' | 'negative' | 'neutral' | 'warning'
      title: string
      description: string
      value?: string
    }> = []

    // Strongest positive correlation
    const strongestPositive = correlations.reduce(
      (max, curr) => (curr.correlationCoefficient > max.correlationCoefficient ? curr : max),
      correlations[0] || { correlationCoefficient: 0 }
    )

    if (strongestPositive && strongestPositive.correlationCoefficient > 0.6) {
      insights.push({
        type: 'positive',
        title: 'Strong Positive Pattern',
        description: `${strongestPositive.weatherPattern} weather in ${strongestPositive.cityId} shows strong correlation with music mood`,
        value: `${(strongestPositive.correlationCoefficient * 100).toFixed(1)}%`,
      })
    }

    // Strongest negative correlation
    const strongestNegative = correlations.reduce(
      (min, curr) => (curr.correlationCoefficient < min.correlationCoefficient ? curr : min),
      correlations[0] || { correlationCoefficient: 0 }
    )

    if (strongestNegative && strongestNegative.correlationCoefficient < -0.6) {
      insights.push({
        type: 'negative',
        title: 'Strong Negative Pattern',
        description: `${strongestNegative.weatherPattern} weather in ${strongestNegative.cityId} shows inverse correlation with music mood`,
        value: `${(strongestNegative.correlationCoefficient * 100).toFixed(1)}%`,
      })
    }

    // Weather pattern analysis
    const weatherPatterns = correlations.reduce(
      (acc, curr) => {
        if (!acc[curr.weatherPattern]) {
          acc[curr.weatherPattern] = []
        }
        acc[curr.weatherPattern].push(curr.correlationCoefficient)
        return acc
      },
      {} as Record<string, number[]>
    )

    const patternAverages = Object.entries(weatherPatterns)
      .map(([pattern, values]) => ({
        pattern,
        average:
          (values as number[]).reduce((sum: number, val: number) => sum + val, 0) / values.length,
        count: values.length,
      }))
      .sort((a, b) => Math.abs(b.average) - Math.abs(a.average))

    if (patternAverages.length > 0) {
      const topPattern = patternAverages[0]
      insights.push({
        type: topPattern.average > 0 ? 'positive' : 'negative',
        title: 'Most Influential Weather',
        description: `${topPattern.pattern} weather shows the strongest overall impact on music preferences`,
        value: `${(topPattern.average * 100).toFixed(1)}% avg`,
      })
    }

    // Significance analysis
    const significanceRate = (summary.significantCorrelations / summary.totalCorrelations) * 100

    if (significanceRate > 50) {
      insights.push({
        type: 'positive',
        title: 'High Significance Rate',
        description: 'More than half of correlations show statistically significant patterns',
        value: `${significanceRate.toFixed(1)}%`,
      })
    } else if (significanceRate < 20) {
      insights.push({
        type: 'warning',
        title: 'Low Significance Rate',
        description: 'Few correlations reach statistical significance threshold',
        value: `${significanceRate.toFixed(1)}%`,
      })
    }

    // City analysis
    const cityCorrelations = correlations.reduce(
      (acc, curr) => {
        if (!acc[curr.cityId]) {
          acc[curr.cityId] = []
        }
        acc[curr.cityId].push(Math.abs(curr.correlationCoefficient))
        return acc
      },
      {} as Record<string, number[]>
    )

    const cityAverages = Object.entries(cityCorrelations)
      .map(([city, values]) => ({
        city,
        average:
          (values as number[]).reduce((sum: number, val: number) => sum + val, 0) / values.length,
        count: values.length,
      }))
      .sort((a, b) => b.average - a.average)

    if (cityAverages.length > 0) {
      const topCity = cityAverages[0]
      insights.push({
        type: 'neutral',
        title: 'Most Responsive City',
        description: `${topCity.city} shows the strongest weather-music relationships`,
        value: `${(topCity.average * 100).toFixed(1)}% avg`,
      })
    }

    return insights
  }

  const insights = generateInsights()

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'positive':
        return '📈'
      case 'negative':
        return '📉'
      case 'warning':
        return '⚠️'
      default:
        return 'ℹ️'
    }
  }

  const getInsightColor = (type: string) => {
    switch (type) {
      case 'positive':
        return 'text-green-600'
      case 'negative':
        return 'text-red-600'
      case 'warning':
        return 'text-yellow-600'
      default:
        return 'text-blue-600'
    }
  }

  return (
    <Card title="Correlation Insights" className="h-full">
      <div className="space-y-4">
        {/* Refresh button */}
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-500">
            Last updated: {new Date().toLocaleTimeString()}
          </span>
          {onRefresh && (
            <Button onClick={onRefresh} className="text-xs px-2 py-1">
              🔄 Refresh
            </Button>
          )}
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-1 gap-3 p-3 bg-gray-50 rounded-lg">
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Total Patterns:</span>
            <span className="font-semibold">{summary.totalCorrelations}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Significant:</span>
            <span className="font-semibold text-green-600">{summary.significantCorrelations}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Avg Strength:</span>
            <span className="font-semibold">{(summary.averageCorrelation * 100).toFixed(1)}%</span>
          </div>
        </div>

        {/* Insights */}
        <div className="space-y-3">
          <h4 className="font-semibold text-sm text-gray-700">Key Insights</h4>

          {insights.length === 0 ? (
            <div className="text-center py-4 text-gray-500 text-sm">
              No significant insights available
            </div>
          ) : (
            insights.map((insight, index) => (
              <div key={index} className="p-3 border border-gray-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <span className="text-lg">{getInsightIcon(insight.type)}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                      <h5 className={`font-medium text-sm ${getInsightColor(insight.type)}`}>
                        {insight.title}
                      </h5>
                      {insight.value && (
                        <span className={`text-xs font-bold ${getInsightColor(insight.type)}`}>
                          {insight.value}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 mt-1">{insight.description}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Recommendations */}
        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <h4 className="font-semibold text-sm text-blue-800 mb-2">💡 Recommendations</h4>
          <ul className="text-xs text-blue-700 space-y-1">
            <li>• Monitor patterns during weather changes</li>
            <li>• Focus on cities with strong correlations</li>
            <li>• Consider seasonal variations in analysis</li>
            {summary.significantCorrelations > 5 && (
              <li>• Strong patterns detected - consider deeper analysis</li>
            )}
          </ul>
        </div>
      </div>
    </Card>
  )
}
