import { useState, useEffect, useCallback } from 'react'

export interface OfflineData {
  weather: any[]
  music: any[]
  correlations: any[]
  lastUpdated: Date
}

export interface OfflineStatus {
  isOnline: boolean
  isOfflineMode: boolean
  hasOfflineData: boolean
  lastSync: Date | null
  syncInProgress: boolean
}

interface UseOfflineSupportOptions {
  enableOfflineMode?: boolean
  maxOfflineAge?: number // milliseconds
  syncOnReconnect?: boolean
}

interface UseOfflineSupportReturn {
  status: OfflineStatus
  offlineData: OfflineData | null
  enableOfflineMode: () => void
  disableOfflineMode: () => void
  syncData: () => Promise<void>
  clearOfflineData: () => void
  getOfflineDataAge: () => number | null
}

const OFFLINE_STORAGE_KEY = 'moodweather_offline_data'
const OFFLINE_STATUS_KEY = 'moodweather_offline_status'

export function useOfflineSupport(options: UseOfflineSupportOptions = {}): UseOfflineSupportReturn {
  const {
    enableOfflineMode: autoEnableOfflineMode = true,
    maxOfflineAge = 24 * 60 * 60 * 1000, // 24 hours
    syncOnReconnect = true,
  } = options

  const [status, setStatus] = useState<OfflineStatus>({
    isOnline: navigator.onLine,
    isOfflineMode: false,
    hasOfflineData: false,
    lastSync: null,
    syncInProgress: false,
  })

  const [offlineData, setOfflineData] = useState<OfflineData | null>(null)

  // Load offline data from localStorage on mount
  useEffect(() => {
    loadOfflineData()
    loadOfflineStatus()
  }, [])

  // Listen for online/offline events
  useEffect(() => {
    const handleOnline = () => {
      setStatus((prev) => ({ ...prev, isOnline: true }))

      if (syncOnReconnect && status.isOfflineMode) {
        syncData()
      }
    }

    const handleOffline = () => {
      setStatus((prev) => ({ ...prev, isOnline: false }))

      if (autoEnableOfflineMode) {
        enableOfflineMode()
      }
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [syncOnReconnect, status.isOfflineMode, autoEnableOfflineMode])

  const loadOfflineData = useCallback(() => {
    try {
      const stored = localStorage.getItem(OFFLINE_STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        parsed.lastUpdated = new Date(parsed.lastUpdated)

        // Check if data is still valid
        const age = Date.now() - parsed.lastUpdated.getTime()
        if (age <= maxOfflineAge) {
          setOfflineData(parsed)
          setStatus((prev) => ({ ...prev, hasOfflineData: true }))
        } else {
          // Data is too old, remove it
          localStorage.removeItem(OFFLINE_STORAGE_KEY)
          setStatus((prev) => ({ ...prev, hasOfflineData: false }))
        }
      }
    } catch (error) {
      console.error('Failed to load offline data:', error)
      localStorage.removeItem(OFFLINE_STORAGE_KEY)
    }
  }, [maxOfflineAge])

  const loadOfflineStatus = useCallback(() => {
    try {
      const stored = localStorage.getItem(OFFLINE_STATUS_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (parsed.lastSync) {
          parsed.lastSync = new Date(parsed.lastSync)
        }

        setStatus((prev) => ({
          ...prev,
          isOfflineMode: parsed.isOfflineMode || false,
          lastSync: parsed.lastSync || null,
        }))
      }
    } catch (error) {
      console.error('Failed to load offline status:', error)
      localStorage.removeItem(OFFLINE_STATUS_KEY)
    }
  }, [])

  const saveOfflineData = useCallback((data: OfflineData) => {
    try {
      localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(data))
      setOfflineData(data)
      setStatus((prev) => ({ ...prev, hasOfflineData: true }))
    } catch (error) {
      console.error('Failed to save offline data:', error)
    }
  }, [])

  const saveOfflineStatus = useCallback(
    (newStatus: Partial<OfflineStatus>) => {
      const updatedStatus = { ...status, ...newStatus }

      try {
        localStorage.setItem(
          OFFLINE_STATUS_KEY,
          JSON.stringify({
            isOfflineMode: updatedStatus.isOfflineMode,
            lastSync: updatedStatus.lastSync,
          })
        )
        setStatus(updatedStatus)
      } catch (error) {
        console.error('Failed to save offline status:', error)
      }
    },
    [status]
  )

  const enableOfflineMode = useCallback(() => {
    saveOfflineStatus({ isOfflineMode: true })
  }, [saveOfflineStatus])

  const disableOfflineMode = useCallback(() => {
    saveOfflineStatus({ isOfflineMode: false })
  }, [saveOfflineStatus])

  const syncData = useCallback(async () => {
    if (!status.isOnline) {
      console.warn('Cannot sync data while offline')
      return
    }

    setStatus((prev) => ({ ...prev, syncInProgress: true }))

    try {
      // Fetch fresh data from all endpoints
      const [weatherResponse, musicResponse, correlationsResponse] = await Promise.allSettled([
        fetch('/api/weather').then((res) => (res.ok ? res.json() : Promise.reject(res))),
        fetch('/api/music').then((res) => (res.ok ? res.json() : Promise.reject(res))),
        fetch('/api/correlations').then((res) => (res.ok ? res.json() : Promise.reject(res))),
      ])

      const syncedData: OfflineData = {
        weather: weatherResponse.status === 'fulfilled' ? weatherResponse.value.data || [] : [],
        music: musicResponse.status === 'fulfilled' ? musicResponse.value.data || [] : [],
        correlations:
          correlationsResponse.status === 'fulfilled' ? correlationsResponse.value.data || [] : [],
        lastUpdated: new Date(),
      }

      saveOfflineData(syncedData)
      saveOfflineStatus({ lastSync: new Date() })

      console.log('Offline data synced successfully')
    } catch (error) {
      console.error('Failed to sync offline data:', error)
    } finally {
      setStatus((prev) => ({ ...prev, syncInProgress: false }))
    }
  }, [status.isOnline, saveOfflineData, saveOfflineStatus])

  const clearOfflineData = useCallback(() => {
    localStorage.removeItem(OFFLINE_STORAGE_KEY)
    localStorage.removeItem(OFFLINE_STATUS_KEY)
    setOfflineData(null)
    setStatus((prev) => ({
      ...prev,
      hasOfflineData: false,
      isOfflineMode: false,
      lastSync: null,
    }))
  }, [])

  const getOfflineDataAge = useCallback((): number | null => {
    if (!offlineData) return null
    return Date.now() - offlineData.lastUpdated.getTime()
  }, [offlineData])

  return {
    status,
    offlineData,
    enableOfflineMode,
    disableOfflineMode,
    syncData,
    clearOfflineData,
    getOfflineDataAge,
  }
}
