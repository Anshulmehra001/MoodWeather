import React from 'react'
import { useOfflineSupport } from '../../hooks/useOfflineSupport'

interface OfflineIndicatorProps {
  className?: string
  showDetails?: boolean
}

export function OfflineIndicator({ className = '', showDetails = false }: OfflineIndicatorProps) {
  const { status, syncData, enableOfflineMode, disableOfflineMode, getOfflineDataAge } =
    useOfflineSupport()

  const formatAge = (ageMs: number): string => {
    const minutes = Math.floor(ageMs / (1000 * 60))
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (days > 0) return `${days}d ago`
    if (hours > 0) return `${hours}h ago`
    if (minutes > 0) return `${minutes}m ago`
    return 'Just now'
  }

  const getStatusColor = () => {
    if (!status.isOnline) return 'bg-red-500'
    if (status.isOfflineMode) return 'bg-yellow-500'
    return 'bg-green-500'
  }

  const getStatusText = () => {
    if (!status.isOnline) return 'Offline'
    if (status.isOfflineMode) return 'Offline Mode'
    return 'Online'
  }

  const getStatusIcon = () => {
    if (!status.isOnline) return '📡'
    if (status.isOfflineMode) return '💾'
    return '🌐'
  }

  const offlineDataAge = getOfflineDataAge()

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      {/* Status indicator */}
      <div className="flex items-center space-x-2">
        <div className={`w-2 h-2 rounded-full ${getStatusColor()}`} />
        <span className="text-sm font-medium text-gray-700">
          {getStatusIcon()} {getStatusText()}
        </span>
      </div>

      {/* Sync button */}
      {status.isOnline && (
        <button
          onClick={syncData}
          disabled={status.syncInProgress}
          className="text-xs px-2 py-1 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded transition-colors disabled:opacity-50"
          title="Sync data"
        >
          {status.syncInProgress ? '⏳' : '🔄'}
        </button>
      )}

      {/* Offline mode toggle */}
      {status.isOnline && (
        <button
          onClick={status.isOfflineMode ? disableOfflineMode : enableOfflineMode}
          className="text-xs px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded transition-colors"
          title={status.isOfflineMode ? 'Disable offline mode' : 'Enable offline mode'}
        >
          {status.isOfflineMode ? '🔌' : '💾'}
        </button>
      )}

      {/* Detailed information */}
      {showDetails && (
        <div className="text-xs text-gray-500 space-y-1">
          {status.hasOfflineData && offlineDataAge && (
            <div>Cached: {formatAge(offlineDataAge)}</div>
          )}
          {status.lastSync && (
            <div>Last sync: {formatAge(Date.now() - status.lastSync.getTime())}</div>
          )}
          {!status.isOnline && !status.hasOfflineData && (
            <div className="text-red-600">No offline data available</div>
          )}
        </div>
      )}
    </div>
  )
}

export default OfflineIndicator
