import React, { useState, useEffect } from 'react'

interface HealthCheck {
  name: string
  status: 'healthy' | 'unhealthy' | 'degraded'
  message?: string
  lastChecked: string
  responseTime?: number
}

interface SystemHealth {
  status: 'healthy' | 'unhealthy' | 'degraded'
  timestamp: string
  uptime: number
  checks: HealthCheck[]
  memory: {
    used: number
    total: number
    percentage: number
  }
  version: string
}

interface SystemHealthIndicatorProps {
  className?: string
  showDetails?: boolean
  refreshInterval?: number
}

export function SystemHealthIndicator({
  className = '',
  showDetails = false,
  refreshInterval = 30000, // 30 seconds
}: SystemHealthIndicatorProps) {
  const [health, setHealth] = useState<SystemHealth | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)

  const fetchHealth = async () => {
    try {
      const response = await fetch('/api/health/detailed')
      if (!response.ok) {
        throw new Error(`Health check failed: ${response.status}`)
      }
      const data = await response.json()
      setHealth(data)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch health status')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchHealth()

    const interval = setInterval(fetchHealth, refreshInterval)
    return () => clearInterval(interval)
  }, [refreshInterval])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'text-green-600 bg-green-100'
      case 'degraded':
        return 'text-yellow-600 bg-yellow-100'
      case 'unhealthy':
        return 'text-red-600 bg-red-100'
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return '✅'
      case 'degraded':
        return '⚠️'
      case 'unhealthy':
        return '❌'
      default:
        return '❓'
    }
  }

  const formatUptime = (uptimeMs: number) => {
    const seconds = Math.floor(uptimeMs / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (days > 0) return `${days}d ${hours % 24}h`
    if (hours > 0) return `${hours}h ${minutes % 60}m`
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`
    return `${seconds}s`
  }

  const formatMemoryUsage = (bytes: number) => {
    const mb = bytes / (1024 * 1024)
    return `${mb.toFixed(1)} MB`
  }

  if (loading) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" />
        <span className="text-sm text-gray-500">Checking system health...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <div className="w-2 h-2 bg-red-500 rounded-full" />
        <span className="text-sm text-red-600">Health check failed</span>
        <button
          onClick={fetchHealth}
          className="text-xs px-2 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded"
        >
          Retry
        </button>
      </div>
    )
  }

  if (!health) {
    return null
  }

  return (
    <div className={`${className}`}>
      {/* Main status indicator */}
      <div className="flex items-center space-x-2">
        <div
          className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(health.status)}`}
        >
          {getStatusIcon(health.status)} {health.status.toUpperCase()}
        </div>

        <span className="text-xs text-gray-500">Uptime: {formatUptime(health.uptime)}</span>

        {showDetails && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-xs px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded"
          >
            {expanded ? '▼' : '▶'} Details
          </button>
        )}

        <button
          onClick={fetchHealth}
          className="text-xs px-2 py-1 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded"
          title="Refresh health status"
        >
          🔄
        </button>
      </div>

      {/* Detailed information */}
      {showDetails && expanded && (
        <div className="mt-3 p-3 bg-gray-50 rounded-lg text-xs space-y-3">
          {/* System info */}
          <div>
            <h4 className="font-semibold text-gray-700 mb-1">System Information</h4>
            <div className="grid grid-cols-2 gap-2 text-gray-600">
              <div>Version: {health.version}</div>
              <div>
                Memory: {formatMemoryUsage(health.memory.used)} /{' '}
                {formatMemoryUsage(health.memory.total)} ({health.memory.percentage.toFixed(1)}%)
              </div>
            </div>
          </div>

          {/* Health checks */}
          <div>
            <h4 className="font-semibold text-gray-700 mb-2">Health Checks</h4>
            <div className="space-y-1">
              {health.checks.map((check, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className={getStatusColor(check.status).split(' ')[0]}>
                      {getStatusIcon(check.status)}
                    </span>
                    <span className="font-medium">{check.name}</span>
                  </div>
                  <div className="text-right">
                    {check.responseTime && (
                      <div className="text-gray-500">{check.responseTime}ms</div>
                    )}
                    {check.message && (
                      <div className="text-gray-600 max-w-xs truncate" title={check.message}>
                        {check.message}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Last updated */}
          <div className="text-gray-500 text-center">
            Last updated: {new Date(health.timestamp).toLocaleTimeString()}
          </div>
        </div>
      )}
    </div>
  )
}

export default SystemHealthIndicator
