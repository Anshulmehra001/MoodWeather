import React from 'react'
import { Chart as ChartJS, ArcElement, Tooltip, Legend, ChartOptions } from 'chart.js'
import { Doughnut } from 'react-chartjs-2'
import { MusicRecord, Track } from '../../../../../packages/shared/src/types/music'

ChartJS.register(ArcElement, Tooltip, Legend)

interface GenreDistributionChartProps {
  musicData: MusicRecord
  className?: string
  height?: number
}

const GENRE_COLORS = [
  '#8b5cf6', // Purple
  '#06b6d4', // Cyan
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ef4444', // Red
  '#ec4899', // Pink
  '#6366f1', // Indigo
  '#84cc16', // Lime
  '#f97316', // Orange
  '#14b8a6', // Teal
]

export const GenreDistributionChart: React.FC<GenreDistributionChartProps> = ({
  musicData,
  className = '',
  height = 300,
}) => {
  // Calculate genre distribution
  const genreStats = musicData.tracks.reduce(
    (acc, track: Track) => {
      acc[track.genre] = (acc[track.genre] || 0) + 1
      return acc
    },
    {} as Record<string, number>
  )

  const sortedGenres = Object.entries(genreStats)
    .map(([genre, count]) => ({
      genre,
      count,
      percentage: (count / musicData.tracks.length) * 100,
    }))
    .sort((a, b) => b.count - a.count)

  const data = {
    labels: sortedGenres.map((item) => item.genre),
    datasets: [
      {
        data: sortedGenres.map((item) => item.count),
        backgroundColor: GENRE_COLORS.slice(0, sortedGenres.length),
        borderColor: GENRE_COLORS.slice(0, sortedGenres.length).map((color) => color),
        borderWidth: 2,
        hoverBorderWidth: 3,
      },
    ],
  }

  const options: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
        labels: {
          usePointStyle: true,
          padding: 15,
          font: {
            size: 12,
          },
          generateLabels: (chart) => {
            const data = chart.data
            if (data.labels && data.datasets.length) {
              return data.labels.map((label, i) => {
                const dataset = data.datasets[0]
                const value = dataset.data[i] as number
                const percentage = ((value / musicData.tracks.length) * 100).toFixed(1)

                return {
                  text: `${label} (${percentage}%)`,
                  fillStyle: Array.isArray(dataset.backgroundColor)
                    ? (dataset.backgroundColor[i] as string)
                    : (dataset.backgroundColor as string),
                  strokeStyle: Array.isArray(dataset.borderColor)
                    ? (dataset.borderColor[i] as string)
                    : (dataset.borderColor as string),
                  lineWidth: dataset.borderWidth as number,
                  hidden: false,
                  index: i,
                }
              })
            }
            return []
          },
        },
      },
      tooltip: {
        callbacks: {
          label: function (context) {
            const label = context.label || ''
            const value = context.parsed
            const percentage = ((value / musicData.tracks.length) * 100).toFixed(1)
            return `${label}: ${value} tracks (${percentage}%)`
          },
        },
      },
    },
    cutout: '60%',
  }

  if (musicData.tracks.length === 0) {
    return (
      <div
        className={`flex items-center justify-center bg-gray-50 rounded-lg ${className}`}
        style={{ height }}
      >
        <p className="text-gray-500">No genre data available</p>
      </div>
    )
  }

  return (
    <div className={`bg-white p-4 rounded-lg shadow-sm border ${className}`}>
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Genre Distribution</h3>
        <p className="text-sm text-gray-600">
          {musicData.region} • {musicData.tracks.length} tracks
        </p>
      </div>

      <div style={{ height: height - 80 }}>
        <Doughnut data={data} options={options} />
      </div>

      {/* Center text showing total tracks */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="text-center">
          <div className="text-2xl font-bold text-gray-900">{musicData.tracks.length}</div>
          <div className="text-sm text-gray-500">Total Tracks</div>
        </div>
      </div>
    </div>
  )
}
