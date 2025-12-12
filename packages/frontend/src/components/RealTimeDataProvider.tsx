import React, { createContext, useContext, ReactNode } from 'react'
import { useRealTimeData } from '../hooks/useRealTimeData'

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

interface RealTimeContextValue {
  data: RealTimeData
  freshness: DataFreshnessIndicator[]
  isConnected: boolean
  isLoading: boolean
  error: string | null
  refreshData: (type?: string) => Promise<void>
  subscribeToUpdates: (types: string[]) => void
}

const RealTimeContext = createContext<RealTimeContextValue | null>(null)

interface RealTimeDataProviderProps {
  children: ReactNode
}

export const RealTimeDataProvider: React.FC<RealTimeDataProviderProps> = ({ children }) => {
  const realTimeData = useRealTimeData({
    autoConnect: true,
    subscribeToTypes: ['weather', 'music', 'correlations'],
    refreshInterval: 30000, // 30 seconds
  })

  return <RealTimeContext.Provider value={realTimeData}>{children}</RealTimeContext.Provider>
}

export const useRealTimeContext = (): RealTimeContextValue => {
  const context = useContext(RealTimeContext)
  if (!context) {
    throw new Error('useRealTimeContext must be used within a RealTimeDataProvider')
  }
  return context
}

export default RealTimeDataProvider
