import { useState, useEffect, useCallback, useRef } from 'react'
import { io, Socket } from 'socket.io-client'

interface DataFreshnessIndicator {
  type: 'weather' | 'music' | 'correlations'
  lastUpdated: Date
  isStale: boolean
  ageMinutes: number
  status: 'fresh' | 'stale' | 'updating' | 'error'
}

interface RealTimeData {
  weather: any[]
  music: any[]
  correlations: any[]
}

interface UseRealTimeDataOptions {
  autoConnect?: boolean
  subscribeToTypes?: string[]
  refreshInterval?: number
}

interface UseRealTimeDataReturn {
  data: RealTimeData
  freshness: DataFreshnessIndicator[]
  isConnected: boolean
  isLoading: boolean
  error: string | null
  connect: () => void
  disconnect: () => void
  refreshData: (type?: string) => Promise<void>
  subscribeToUpdates: (types: string[]) => void
}

export function useRealTimeData(options: UseRealTimeDataOptions = {}): UseRealTimeDataReturn {
  const {
    autoConnect = true,
    subscribeToTypes = ['weather', 'music', 'correlations'],
    refreshInterval = 30000, // 30 seconds
  } = options

  const [data, setData] = useState<RealTimeData>({
    weather: [],
    music: [],
    correlations: [],
  })

  const [freshness, setFreshness] = useState<DataFreshnessIndicator[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const socketRef = useRef<Socket | null>(null)
  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Connect to WebSocket
  const connect = useCallback(() => {
    if (socketRef.current?.connected) {
      return
    }

    try {
      const socket = io(process.env.REACT_APP_WEBSOCKET_URL || 'http://localhost:3001', {
        transports: ['websocket', 'polling'],
        timeout: 10000,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      })

      socketRef.current = socket

      socket.on('connect', () => {
        setIsConnected(true)
        setError(null)
        console.log('Real-time connection established')

        // Subscribe to updates
        if (subscribeToTypes.length > 0) {
          socket.emit('subscribe-realtime', { types: subscribeToTypes })
        }
      })

      socket.on('disconnect', () => {
        setIsConnected(false)
        console.log('Real-time connection lost')
      })

      socket.on('connect_error', (err) => {
        setError(`Connection failed: ${err.message}`)
        setIsConnected(false)
      })

      // Handle data updates
      socket.on('data-update', (update: { type: string; data: any; timestamp: string }) => {
        setData((prevData) => ({
          ...prevData,
          [update.type]: Array.isArray(update.data) ? update.data : [update.data],
        }))
        setError(null)
      })

      // Handle data freshness updates
      socket.on('data-freshness', (indicators: DataFreshnessIndicator[]) => {
        setFreshness(
          indicators.map((indicator) => ({
            ...indicator,
            lastUpdated: new Date(indicator.lastUpdated),
          }))
        )
      })

      // Handle subscription confirmations
      socket.on('subscription-confirmed', (data: { types: string[] }) => {
        console.log('Subscribed to real-time updates:', data.types)
      })

      // Handle subscription errors
      socket.on('subscription-error', (data: { error: string }) => {
        setError(data.error)
      })

      // Handle refresh completions
      socket.on('refresh-completed', (data: { type: string }) => {
        console.log(`Data refresh completed for: ${data.type}`)
        setIsLoading(false)
      })

      // Handle refresh errors
      socket.on('refresh-error', (data: { type: string; error: string }) => {
        setError(`Refresh failed for ${data.type}: ${data.error}`)
        setIsLoading(false)
      })
    } catch (err) {
      setError(`Failed to initialize connection: ${err}`)
    }
  }, [subscribeToTypes])

  // Disconnect from WebSocket
  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect()
      socketRef.current = null
    }
    setIsConnected(false)

    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current)
      refreshTimeoutRef.current = null
    }
  }, [])

  // Refresh data manually
  const refreshData = useCallback(
    async (type?: string) => {
      if (!socketRef.current?.connected) {
        setError('Not connected to real-time service')
        return
      }

      setIsLoading(true)
      setError(null)

      try {
        if (type) {
          socketRef.current.emit('request-refresh', { type })
        } else {
          // Refresh all subscribed types
          for (const dataType of subscribeToTypes) {
            socketRef.current.emit('request-refresh', { type: dataType })
          }
        }
      } catch (err) {
        setError(`Failed to request refresh: ${err}`)
        setIsLoading(false)
      }
    },
    [subscribeToTypes]
  )

  // Subscribe to specific data types
  const subscribeToUpdates = useCallback((types: string[]) => {
    if (!socketRef.current?.connected) {
      setError('Not connected to real-time service')
      return
    }

    socketRef.current.emit('subscribe-realtime', { types })
  }, [])

  // Auto-connect on mount
  useEffect(() => {
    if (autoConnect) {
      connect()
    }

    return () => {
      disconnect()
    }
  }, [autoConnect, connect, disconnect])

  // Set up automatic refresh
  useEffect(() => {
    if (!isConnected || refreshInterval <= 0) {
      return
    }

    const scheduleRefresh = () => {
      refreshTimeoutRef.current = setTimeout(() => {
        // Check if any data is stale
        const hasStaleData = freshness.some((indicator) => indicator.isStale)

        if (hasStaleData) {
          refreshData()
        }

        scheduleRefresh() // Schedule next check
      }, refreshInterval)
    }

    scheduleRefresh()

    return () => {
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current)
      }
    }
  }, [isConnected, refreshInterval, freshness, refreshData])

  return {
    data,
    freshness,
    isConnected,
    isLoading,
    error,
    connect,
    disconnect,
    refreshData,
    subscribeToUpdates,
  }
}
