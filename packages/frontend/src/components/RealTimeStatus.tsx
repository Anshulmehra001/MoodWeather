import React from 'react'
import { useRealTimeContext } from './RealTimeDataProvider'
import DataFreshnessIndicator from './ui/DataFreshnessIndicator'
import ProgressiveLoader from './ui/ProgressiveLoader'

interface RealTimeStatusProps {
  className?: string
  showFullDetails?: boolean
}

export const RealTimeStatus: React.FC<RealTimeStatusProps> = ({
  className = '',
  showFullDetails = true,
}) => {
  const { freshness, isConnected, isLoading, error, refreshData } = useRealTimeContext()

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Connection Status */}
      <div
        className={`flex items-center gap-2 p-3 rounded-lg border ${
          isConnected
            ? 'bg-green-50 border-green-200 text-green-800'
            : 'bg-red-50 border-red-200 text-red-800'
        }`}
      >
        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
        <span className="text-sm font-medium">
          {isConnected ? 'Real-time updates active' : 'Connection lost'}
        </span>
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {/* Progressive Loading */}
      {isLoading && (
        <ProgressiveLoader
          isLoading={isLoading}
          message="Refreshing data..."
          showDetails={showFullDetails}
        />
      )}

      {/* Data Freshness Indicators */}
      {showFullDetails && <DataFreshnessIndicator indicators={freshness} onRefresh={refreshData} />}

      {/* Compact Status for Mobile */}
      {!showFullDetails && freshness.length > 0 && (
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-700">Data Status:</span>
            <div className="flex gap-1">
              {freshness.map((indicator) => (
                <div
                  key={indicator.type}
                  className={`w-3 h-3 rounded-full ${
                    indicator.status === 'fresh'
                      ? 'bg-green-500'
                      : indicator.status === 'stale'
                        ? 'bg-yellow-500'
                        : indicator.status === 'updating'
                          ? 'bg-blue-500'
                          : 'bg-red-500'
                  }`}
                  title={`${indicator.type}: ${indicator.status}`}
                />
              ))}
            </div>
          </div>
          <button
            onClick={() => refreshData()}
            disabled={isLoading}
            className="text-xs text-blue-600 hover:text-blue-800 font-medium disabled:opacity-50"
          >
            {isLoading ? 'Updating...' : 'Refresh'}
          </button>
        </div>
      )}
    </div>
  )
}

export default RealTimeStatus
