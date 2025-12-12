import React from 'react'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'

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

interface RecommendationCardProps {
  recommendation: Recommendation
  onImplement?: (recommendation: Recommendation) => void
  onShare?: (recommendation: Recommendation) => void
  onDismiss?: (recommendationId: string) => void
  compact?: boolean
}

export const RecommendationCard: React.FC<RecommendationCardProps> = ({
  recommendation,
  onImplement,
  onShare,
  onDismiss,
  compact = false,
}) => {
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'playlist':
        return '🎵'
      case 'marketing':
        return '📢'
      case 'content':
        return '📝'
      case 'timing':
        return '⏰'
      case 'regional':
        return '🌍'
      default:
        return '💡'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'border-red-200 bg-red-50'
      case 'medium':
        return 'border-yellow-200 bg-yellow-50'
      case 'low':
        return 'border-green-200 bg-green-50'
      default:
        return 'border-gray-200 bg-gray-50'
    }
  }

  const getPriorityTextColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-red-800'
      case 'medium':
        return 'text-yellow-800'
      case 'low':
        return 'text-green-800'
      default:
        return 'text-gray-800'
    }
  }

  const getPriorityBadge = (priority: string) => {
    const colors = {
      high: 'bg-red-100 text-red-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-green-100 text-green-800',
    }

    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium ${colors[priority as keyof typeof colors] || 'bg-gray-100 text-gray-800'}`}
      >
        {priority.toUpperCase()}
      </span>
    )
  }

  const formatTimestamp = (timestamp: Date) => {
    return new Date(timestamp).toLocaleString()
  }

  if (compact) {
    return (
      <div className={`p-3 rounded-lg border ${getPriorityColor(recommendation.priority)}`}>
        <div className="flex items-start gap-2">
          <span className="text-lg">{getTypeIcon(recommendation.type)}</span>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start mb-1">
              <h4
                className={`font-medium text-sm ${getPriorityTextColor(recommendation.priority)}`}
              >
                {recommendation.title}
              </h4>
              {getPriorityBadge(recommendation.priority)}
            </div>
            <p className="text-xs text-gray-600 mb-2">{recommendation.description}</p>
            <p className="text-xs text-gray-800 font-medium">Action: {recommendation.actionable}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Card className={`${getPriorityColor(recommendation.priority)} border`}>
      <div className="p-4">
        <div className="flex items-start gap-3">
          <span className="text-2xl">{getTypeIcon(recommendation.type)}</span>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start mb-2">
              <h3
                className={`font-semibold text-lg ${getPriorityTextColor(recommendation.priority)}`}
              >
                {recommendation.title}
              </h3>
              {getPriorityBadge(recommendation.priority)}
            </div>

            <p className="text-gray-700 mb-3">{recommendation.description}</p>

            <div className="bg-white bg-opacity-50 p-3 rounded-lg mb-3">
              <h4 className="font-medium text-sm text-gray-800 mb-1">Actionable Step:</h4>
              <p className="text-sm text-gray-700">{recommendation.actionable}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3 text-sm">
              <div>
                <span className="text-gray-500 font-medium">Target Audience:</span>
                <p className="text-gray-700 mt-1">{recommendation.targetAudience}</p>
              </div>
              <div>
                <span className="text-gray-500 font-medium">Expected Impact:</span>
                <p className="text-gray-700 mt-1">{recommendation.expectedImpact}</p>
              </div>
            </div>

            <div className="text-sm mb-3">
              <span className="text-gray-500 font-medium">Based on insights:</span>
              <span className="ml-2 text-gray-600">
                {recommendation.basedOnInsights.length} insight
                {recommendation.basedOnInsights.length !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="text-xs text-gray-500 mb-3">
              Generated: {formatTimestamp(recommendation.timestamp)}
            </div>

            <div className="flex gap-2 flex-wrap">
              {onImplement && (
                <Button
                  onClick={() => onImplement(recommendation)}
                  className={`text-xs px-3 py-1 ${
                    recommendation.priority === 'high'
                      ? 'bg-red-600 text-white hover:bg-red-700'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  ✅ Implement
                </Button>
              )}
              {onShare && (
                <Button
                  onClick={() => onShare(recommendation)}
                  className="text-xs px-3 py-1 bg-blue-100 text-blue-700 hover:bg-blue-200"
                >
                  📤 Share
                </Button>
              )}
              {onDismiss && (
                <Button
                  onClick={() => onDismiss(recommendation.id)}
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
