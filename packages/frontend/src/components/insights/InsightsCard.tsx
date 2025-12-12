import React from 'react'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'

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

interface InsightsCardProps {
  insight: Insight
  onShare?: (insight: Insight) => void
  onDismiss?: (insightId: string) => void
  compact?: boolean
}

export const InsightsCard: React.FC<InsightsCardProps> = ({
  insight,
  onShare,
  onDismiss,
  compact = false,
}) => {
  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'positive':
        return '📈'
      case 'negative':
        return '📉'
      case 'warning':
        return '⚠️'
      case 'seasonal':
        return '🌍'
      default:
        return 'ℹ️'
    }
  }

  const getInsightColor = (type: string) => {
    switch (type) {
      case 'positive':
        return 'border-green-200 bg-green-50'
      case 'negative':
        return 'border-red-200 bg-red-50'
      case 'warning':
        return 'border-yellow-200 bg-yellow-50'
      case 'seasonal':
        return 'border-purple-200 bg-purple-50'
      default:
        return 'border-blue-200 bg-blue-50'
    }
  }

  const getTextColor = (type: string) => {
    switch (type) {
      case 'positive':
        return 'text-green-800'
      case 'negative':
        return 'text-red-800'
      case 'warning':
        return 'text-yellow-800'
      case 'seasonal':
        return 'text-purple-800'
      default:
        return 'text-blue-800'
    }
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600'
    if (confidence >= 0.6) return 'text-yellow-600'
    return 'text-red-600'
  }

  const formatTimestamp = (timestamp: Date) => {
    return new Date(timestamp).toLocaleString()
  }

  if (compact) {
    return (
      <div className={`p-3 rounded-lg border ${getInsightColor(insight.type)}`}>
        <div className="flex items-start gap-2">
          <span className="text-lg">{getInsightIcon(insight.type)}</span>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start">
              <h4 className={`font-medium text-sm ${getTextColor(insight.type)}`}>
                {insight.title}
              </h4>
              {insight.value && (
                <span className={`text-xs font-bold ${getTextColor(insight.type)}`}>
                  {insight.value}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-600 mt-1">{insight.description}</p>
            <div className="flex justify-between items-center mt-2">
              <span className={`text-xs ${getConfidenceColor(insight.confidence)}`}>
                {(insight.confidence * 100).toFixed(0)}% confidence
              </span>
              {insight.cityId && <span className="text-xs text-gray-500">{insight.cityId}</span>}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Card className={`${getInsightColor(insight.type)} border`}>
      <div className="p-4">
        <div className="flex items-start gap-3">
          <span className="text-2xl">{getInsightIcon(insight.type)}</span>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start mb-2">
              <h3 className={`font-semibold text-lg ${getTextColor(insight.type)}`}>
                {insight.title}
              </h3>
              {insight.value && (
                <span className={`text-lg font-bold ${getTextColor(insight.type)}`}>
                  {insight.value}
                </span>
              )}
            </div>

            <p className="text-gray-700 mb-3">{insight.description}</p>

            <div className="grid grid-cols-2 gap-4 mb-3 text-sm">
              <div>
                <span className="text-gray-500">Confidence:</span>
                <span className={`ml-2 font-semibold ${getConfidenceColor(insight.confidence)}`}>
                  {(insight.confidence * 100).toFixed(1)}%
                </span>
              </div>
              {insight.cityId && (
                <div>
                  <span className="text-gray-500">City:</span>
                  <span className="ml-2 font-semibold text-gray-700">{insight.cityId}</span>
                </div>
              )}
              {insight.weatherPattern && (
                <div>
                  <span className="text-gray-500">Weather:</span>
                  <span className="ml-2 font-semibold text-gray-700">{insight.weatherPattern}</span>
                </div>
              )}
              <div>
                <span className="text-gray-500">Generated:</span>
                <span className="ml-2 text-gray-600">{formatTimestamp(insight.timestamp)}</span>
              </div>
            </div>

            <div className="flex gap-2">
              {onShare && (
                <Button
                  onClick={() => onShare(insight)}
                  className="text-xs px-3 py-1 bg-blue-100 text-blue-700 hover:bg-blue-200"
                >
                  📤 Share
                </Button>
              )}
              {onDismiss && (
                <Button
                  onClick={() => onDismiss(insight.id)}
                  className="text-xs px-3 py-1 bg-gray-100 text-gray-600 hover:bg-gray-200"
                >
                  ✕ Dismiss
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </Card>
  )
}
