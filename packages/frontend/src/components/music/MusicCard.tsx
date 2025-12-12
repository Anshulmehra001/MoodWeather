import React from 'react'
import { MusicRecord, Track } from '../../../../../packages/shared/src/types/music'
import { Card } from '../ui/Card'
import { clsx } from 'clsx'

interface MusicCardProps {
  music: MusicRecord
  isSelected?: boolean
  onClick?: () => void
  className?: string
}

const getMoodIcon = (happiness: number, energy: number): string => {
  if (happiness > 0.7 && energy > 0.7) return '🎉' // Happy & Energetic
  if (happiness > 0.7 && energy <= 0.7) return '😊' // Happy & Calm
  if (happiness <= 0.3 && energy > 0.7) return '😤' // Sad & Energetic
  if (happiness <= 0.3 && energy <= 0.3) return '😔' // Sad & Calm
  return '😐' // Neutral
}

const getMoodColor = (happiness: number): string => {
  if (happiness >= 0.8) return 'text-green-600'
  if (happiness >= 0.6) return 'text-yellow-500'
  if (happiness >= 0.4) return 'text-orange-500'
  return 'text-red-500'
}

const getEnergyLevel = (energy: number): string => {
  if (energy >= 0.8) return 'Very High'
  if (energy >= 0.6) return 'High'
  if (energy >= 0.4) return 'Moderate'
  if (energy >= 0.2) return 'Low'
  return 'Very Low'
}

const getTopGenres = (tracks: Track[]): { genre: string; count: number }[] => {
  const genreCounts = tracks.reduce(
    (acc, track) => {
      acc[track.genre] = (acc[track.genre] || 0) + 1
      return acc
    },
    {} as Record<string, number>
  )

  return Object.entries(genreCounts)
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
}

export const MusicCard: React.FC<MusicCardProps> = ({
  music,
  isSelected = false,
  onClick,
  className = '',
}) => {
  const formattedTime = new Date(music.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })

  const topGenres = getTopGenres(music.tracks)
  const topTrack = music.tracks[0] // Assuming tracks are sorted by popularity

  return (
    <Card
      className={clsx(
        'cursor-pointer transition-all duration-200 hover:shadow-md',
        isSelected && 'ring-2 ring-purple-500 shadow-md',
        className
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-gray-900 text-sm">{music.region}</h3>
          <p className="text-xs text-gray-500">{music.tracks.length} tracks</p>
        </div>
        <div className="text-2xl">
          {getMoodIcon(music.aggregatedMood.happiness, music.aggregatedMood.energy)}
        </div>
      </div>

      <div className="space-y-3">
        {/* Mood Scores */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-600">Happiness</span>
            <span
              className={clsx('text-sm font-bold', getMoodColor(music.aggregatedMood.happiness))}
            >
              {Math.round(music.aggregatedMood.happiness * 100)}%
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-600">Energy</span>
            <div className="text-right">
              <div className="text-sm font-medium text-gray-800">
                {Math.round(music.aggregatedMood.energy * 100)}%
              </div>
              <div className="text-xs text-gray-500">
                {getEnergyLevel(music.aggregatedMood.energy)}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-600">Calmness</span>
            <span className="text-sm font-medium text-gray-800">
              {Math.round(music.aggregatedMood.calmness * 100)}%
            </span>
          </div>
        </div>

        {/* Top Track */}
        {topTrack && (
          <div className="pt-2 border-t border-gray-100">
            <div className="text-xs text-gray-600 mb-1">Top Track</div>
            <div className="text-sm font-medium text-gray-900 truncate">{topTrack.name}</div>
            <div className="text-xs text-gray-500 truncate">by {topTrack.artist}</div>
          </div>
        )}

        {/* Top Genres */}
        <div className="pt-2 border-t border-gray-100">
          <div className="text-xs text-gray-600 mb-2">Popular Genres</div>
          <div className="flex flex-wrap gap-1">
            {topGenres.map(({ genre, count }) => (
              <span
                key={genre}
                className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-purple-100 text-purple-800"
              >
                {genre} ({count})
              </span>
            ))}
          </div>
        </div>

        {/* Listening Volume Indicator */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <span className="text-xs text-gray-600">Listening Volume</span>
          <div className="flex items-center gap-1">
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((level) => (
                <div
                  key={level}
                  className={clsx(
                    'w-1 h-3 rounded-full',
                    level <= Math.ceil((music.tracks.length / 50) * 5)
                      ? 'bg-purple-500'
                      : 'bg-gray-200'
                  )}
                />
              ))}
            </div>
            <span className="text-xs text-gray-500 ml-1">
              {music.tracks.length > 40 ? 'High' : music.tracks.length > 20 ? 'Medium' : 'Low'}
            </span>
          </div>
        </div>

        {/* Timestamp */}
        <div className="text-xs text-gray-400 text-center pt-1">Updated {formattedTime}</div>
      </div>
    </Card>
  )
}
