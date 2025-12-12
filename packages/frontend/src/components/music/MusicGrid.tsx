import React, { useState } from 'react'
import { MusicRecord } from '../../../../../packages/shared/src/types/music'
import { MusicCard } from './MusicCard'
import { clsx } from 'clsx'

interface MusicGridProps {
  musicData: MusicRecord[]
  onMusicSelect?: (music: MusicRecord) => void
  selectedMusicId?: string
  className?: string
  columns?: 1 | 2 | 3 | 4
}

export const MusicGrid: React.FC<MusicGridProps> = ({
  musicData,
  onMusicSelect,
  selectedMusicId,
  className = '',
  columns = 3,
}) => {
  const [sortBy, setSortBy] = useState<'region' | 'happiness' | 'energy' | 'timestamp'>('region')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')

  const sortedData = [...musicData].sort((a, b) => {
    let aValue: string | number
    let bValue: string | number

    switch (sortBy) {
      case 'region':
        aValue = a.region
        bValue = b.region
        break
      case 'happiness':
        aValue = a.aggregatedMood.happiness
        bValue = b.aggregatedMood.happiness
        break
      case 'energy':
        aValue = a.aggregatedMood.energy
        bValue = b.aggregatedMood.energy
        break
      case 'timestamp':
        aValue = new Date(a.timestamp).getTime()
        bValue = new Date(b.timestamp).getTime()
        break
      default:
        aValue = a.region
        bValue = b.region
    }

    if (typeof aValue === 'string' && typeof bValue === 'string') {
      return sortOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue)
    }

    if (typeof aValue === 'number' && typeof bValue === 'number') {
      return sortOrder === 'asc' ? aValue - bValue : bValue - aValue
    }

    return 0
  })

  const handleSort = (newSortBy: typeof sortBy) => {
    if (sortBy === newSortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(newSortBy)
      setSortOrder('asc')
    }
  }

  const getGridColumns = () => {
    switch (columns) {
      case 1:
        return 'grid-cols-1'
      case 2:
        return 'grid-cols-1 md:grid-cols-2'
      case 3:
        return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
      case 4:
        return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
      default:
        return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
    }
  }

  if (musicData.length === 0) {
    return (
      <div className={`flex items-center justify-center p-8 bg-gray-50 rounded-lg ${className}`}>
        <div className="text-center">
          <div className="text-4xl mb-2">🎵</div>
          <p className="text-gray-500">No music data available</p>
        </div>
      </div>
    )
  }

  return (
    <div className={className}>
      {/* Sort Controls */}
      <div className="mb-6 flex flex-wrap gap-2 items-center">
        <span className="text-sm font-medium text-gray-700">Sort by:</span>

        <button
          onClick={() => handleSort('region')}
          className={clsx(
            'px-3 py-1 text-sm rounded-md transition-colors',
            sortBy === 'region'
              ? 'bg-purple-100 text-purple-800 font-medium'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          )}
        >
          Region {sortBy === 'region' && (sortOrder === 'asc' ? '↑' : '↓')}
        </button>

        <button
          onClick={() => handleSort('happiness')}
          className={clsx(
            'px-3 py-1 text-sm rounded-md transition-colors',
            sortBy === 'happiness'
              ? 'bg-purple-100 text-purple-800 font-medium'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          )}
        >
          Happiness {sortBy === 'happiness' && (sortOrder === 'asc' ? '↑' : '↓')}
        </button>

        <button
          onClick={() => handleSort('energy')}
          className={clsx(
            'px-3 py-1 text-sm rounded-md transition-colors',
            sortBy === 'energy'
              ? 'bg-purple-100 text-purple-800 font-medium'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          )}
        >
          Energy {sortBy === 'energy' && (sortOrder === 'asc' ? '↑' : '↓')}
        </button>

        <button
          onClick={() => handleSort('timestamp')}
          className={clsx(
            'px-3 py-1 text-sm rounded-md transition-colors',
            sortBy === 'timestamp'
              ? 'bg-purple-100 text-purple-800 font-medium'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          )}
        >
          Time {sortBy === 'timestamp' && (sortOrder === 'asc' ? '↑' : '↓')}
        </button>

        <div className="ml-auto text-sm text-gray-500">
          {musicData.length} region{musicData.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Music Cards Grid */}
      <div className={clsx('grid gap-4', getGridColumns())}>
        {sortedData.map((music) => (
          <MusicCard
            key={music.id}
            music={music}
            isSelected={selectedMusicId === music.id}
            onClick={() => onMusicSelect?.(music)}
            className="h-full"
          />
        ))}
      </div>
    </div>
  )
}
