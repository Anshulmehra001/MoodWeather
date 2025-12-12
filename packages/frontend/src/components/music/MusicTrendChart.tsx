import React from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ChartOptions,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import { MusicRecord } from '../../../../../packages/shared/src/types/music'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend)

interface MusicTrendChartProps {
  musicData: MusicRecord[]
  className?: string
  height?: number
}

export const MusicTrendChart: React.FC<MusicTrendChartProps> = ({
  musicData,
  className = '',
  height = 300,
}) => {
  // Sort data by timestamp
  const sortedData = [...musicData].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  )

  const labels = sortedData.map((record) =>
    new Date(record.timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })
  )

  const data = {
    labels,
    datasets: [
      {
        label: 'Happiness',
        data: sortedData.map((record) => record.aggregatedMood.happiness * 100),
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        tension: 0.4,
        fill: false,
      },
      {
        label: 'Energy',
        data: sortedData.map((record) => record.aggregatedMood.energy * 100),
        borderColor: 'rgb(239, 68, 68)',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        tension: 0.4,
        fill: false,
      },
      {
        label: 'Calmness',
        data: sortedData.map((record) => record.aggregatedMood.calmness * 100),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
        fill: false,
      },
    ],
  }

  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: 'Music Mood Trends Over Time',
        font: {
          size: 16,
          weight: 'bold',
        },
      },
      tooltip: {
        mode: 'index',
        intersect: false,
        callbacks: {
          label: function (context) {
            return `${context.dataset.label}: ${context.parsed.y?.toFixed(1) || 0}%`
          },
        },
      },
    },
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: 'Time',
        },
      },
      y: {
        display: true,
        title: {
          display: true,
          text: 'Mood Score (%)',
        },
        min: 0,
        max: 100,
      },
    },
    interaction: {
      mode: 'nearest',
      axis: 'x',
      intersect: false,
    },
  }

  if (musicData.length === 0) {
    return (
      <div
        className={`flex items-center justify-center bg-gray-50 rounded-lg ${className}`}
        style={{ height }}
      >
        <p className="text-gray-500">No music trend data available</p>
      </div>
    )
  }

  return (
    <div className={`bg-white p-4 rounded-lg shadow-sm border ${className}`} style={{ height }}>
      <Line data={data} options={options} />
    </div>
  )
}
