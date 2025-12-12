import React from 'react'
import { formatDistanceToNow } from 'date-fns'

interface DataFreshnessIndicator {
  type: 'weather' | 'music' | 'correlations'
  lastUpdated: Date
  isStale: boolean
  ageMinutes: number
  status: 'fresh' | 'stale' | 'updating' | 'error'
}

interface DataFreshnessIndicatorProps {
  indicators: DataFreshnessIndicator[]
  onRefresh?: (type?: string) => void
  className?: string
}

const statusColors = {
  fresh: 'text-green-600 bg-green-50 border-green-200',
  stale: 'text-yellow-600 bg-yellow-50 border-yellow-200',
  updating: 'text-blue-600 bg-blue-50 border-blue-200',
  error: 'text-red-600 bg-red-50 border-red-200',
}

const statusIcons = {
  fresh: '✓',
  stale: '⚠',
  updating: '↻',
  error: '✗',
}

const typeLabels = {
  weather: 'Weather',
  music: 'Music',
  correlations: 'Correlations',
}

export const DataFreshnessIndicator: React.FC<DataFreshnessIndicatorProps> = ({
  indicators,
  onRefresh,
  className = '',
}) => {
  const overallStatus =
    indicators.length === 0
      ? 'error'
      : indicators.some((i) => i.status === 'updating')
        ? 'updating'
        : indicators.some((i) => i.status === 'error')
          ? 'error'
          : indicators.some((i) => i.status === 'stale')
            ? 'stale'
            : 'fresh'

  const lastUpdate =
    indicators.length > 0
      ? new Date(Math.max(...indicators.map((i) => i.lastUpdated.getTime())))
      : new Date()

  return (
    <div className={`bg-white rounded-lg border shadow-sm p-4 ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-900">Data Freshness</h3>
        {onRefresh && (
          <button
            onClick={() => onRefresh()}
            className="text-xs text-blue-600 hover:text-blue-800 font-medium"
            disabled={overallStatus === 'updating'}
          >
            {overallStatus === 'updating' ? 'Updating...' : 'Refresh All'}
          </button>
        )}
      </div>

      {/* Overall Status */}
      <div
        className={`flex items-center gap-2 p-2 rounded-md border mb-3 ${statusColors[overallStatus]}`}
      >
        <span className="text-sm font-medium">
          {statusIcons[overallStatus]} Overall:{' '}
          {overallStatus.charAt(0).toUpperCase() + overallStatus.slice(1)}
        </span>
        <span className="text-xs">
          Last updated {formatDistanceToNow(lastUpdate, { addSuffix: true })}
        </span>
      </div>

      {/* Individual Indicators */}
      <div className="space-y-2">
        {indicators.map((indicator) => (
          <div
            key={indicator.type}
            className={`flex items-center justify-between p-2 rounded border ${statusColors[indicator.status]}`}
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium">
                {statusIcons[indicator.status]} {typeLabels[indicator.type]}
              </span>
              <span className="text-xs">
                {formatDistanceToNow(indicator.lastUpdated, { addSuffix: true })}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {indicator.isStale && (
                <span className="text-xs text-yellow-600">
                  {Math.round(indicator.ageMinutes)}m old
                </span>
              )}
              {onRefresh && indicator.status !== 'updating' && (
                <button
                  onClick={() => onRefresh(indicator.type)}
                  className="text-xs text-blue-600 hover:text-blue-800"
                >
                  Refresh
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {indicators.length === 0 && (
        <div className="text-center py-4 text-gray-500 text-sm">No data sources available</div>
      )}
    </div>
  )
}

export default DataFreshnessIndicator
