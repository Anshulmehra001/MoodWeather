import React, { useState, useEffect } from 'react'
import { MusicRecord } from '../../../../../packages/shared/src/types/music'
import { MusicGrid } from './MusicGrid'
import { MusicTrendChart } from './MusicTrendChart'
import { MoodScoreVisualization } from './MoodScoreVisualization'
import { GenreDistributionChart } from './GenreDistributionChart'
import { LoadingSpinner } from '../ui/LoadingSpinner'
import { clsx } from 'clsx'

interface MusicDashboardProps {
  className?: string
  refreshInterval?: number // in milliseconds
}

export const MusicDashboard: React.FC<MusicDashboardProps> = ({
  className = '',
  refreshInterval = 30000, // 30 seconds default
}) => {
  const [musicData, setMusicData] = useState<MusicRecord[]>([])
  const [selectedMusic, setSelectedMusic] = useState<MusicRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  // Fetch music data
  const fetchMusicData = async () => {
    try {
      setError(null)
      const response = await fetch('/api/music')

      if (!response.ok) {
        throw new Error(`Failed to fetch music data: ${response.statusText}`)
      }

      const data = await response.json()
      setMusicData(data)
      setLastUpdated(new Date())

      // Auto-select first music record if none selected
      if (!selectedMusic && data.length > 0) {
        setSelectedMusic(data[0])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch music data')
      console.error('Error fetching music data:', err)
    } finally {
      setLoading(false)
    }
  }

  // Initial data fetch
  useEffect(() => {
    fetchMusicData()
  }, [])

  // Set up refresh interval
  useEffect(() => {
    if (refreshInterval > 0) {
      const interval = setInterval(fetchMusicData, refreshInterval)
      return () => clearInterval(interval)
    }
  }, [refreshInterval])

  const handleMusicSelect = (music: MusicRecord) => {
    setSelectedMusic(music)
  }

  const handleRefresh = () => {
    setLoading(true)
    fetchMusicData()
  }

  if (loading && musicData.length === 0) {
    return (
      <div className={`flex items-center justify-center p-8 ${className}`}>
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (error && musicData.length === 0) {
    return (
      <div className={`p-6 ${className}`}>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="text-red-400 mr-3">⚠️</div>
            <div>
              <h3 className="text-red-800 font-medium">Error Loading Music Data</h3>
              <p className="text-red-600 text-sm mt-1">{error}</p>
              <button
                onClick={handleRefresh}
                className="mt-2 px-3 py-1 bg-red-100 text-red-800 rounded text-sm hover:bg-red-200 transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Music Dashboard</h2>
          <p className="text-gray-600">Explore music trends and mood patterns across regions</p>
        </div>

        <div className="flex items-center gap-4">
          {lastUpdated && (
            <div className="text-sm text-gray-500">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </div>
          )}

          <button
            onClick={handleRefresh}
            disabled={loading}
            className={clsx(
              'px-4 py-2 bg-purple-600 text-white rounded-lg font-medium transition-colors',
              loading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-purple-700 active:bg-purple-800'
            )}
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Error Banner (if error but we have cached data) */}
      {error && musicData.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <div className="flex items-center text-yellow-800">
            <span className="mr-2">⚠️</span>
            <span className="text-sm">
              Unable to fetch latest data. Showing cached results. {error}
            </span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Music Grid */}
        <div className="lg:col-span-2">
          <MusicGrid
            musicData={musicData}
            onMusicSelect={handleMusicSelect}
            selectedMusicId={selectedMusic?.id}
            columns={2}
          />
        </div>

        {/* Right Column - Selected Music Details */}
        <div className="space-y-6">
          {selectedMusic && (
            <>
              <MoodScoreVisualization musicData={selectedMusic} width={280} height={280} />

              <GenreDistributionChart musicData={selectedMusic} height={300} />
            </>
          )}
        </div>
      </div>

      {/* Bottom Section - Trend Chart */}
      {musicData.length > 1 && (
        <div className="mt-8">
          <MusicTrendChart musicData={musicData} height={400} />
        </div>
      )}

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="text-2xl font-bold text-purple-600">{musicData.length}</div>
          <div className="text-sm text-gray-600">Active Regions</div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="text-2xl font-bold text-green-600">
            {musicData.reduce((sum, record) => sum + record.tracks.length, 0)}
          </div>
          <div className="text-sm text-gray-600">Total Tracks</div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="text-2xl font-bold text-blue-600">
            {musicData.length > 0
              ? Math.round(
                  (musicData.reduce((sum, record) => sum + record.aggregatedMood.happiness, 0) /
                    musicData.length) *
                    100
                )
              : 0}
            %
          </div>
          <div className="text-sm text-gray-600">Avg Happiness</div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="text-2xl font-bold text-red-600">
            {musicData.length > 0
              ? Math.round(
                  (musicData.reduce((sum, record) => sum + record.aggregatedMood.energy, 0) /
                    musicData.length) *
                    100
                )
              : 0}
            %
          </div>
          <div className="text-sm text-gray-600">Avg Energy</div>
        </div>
      </div>
    </div>
  )
}
