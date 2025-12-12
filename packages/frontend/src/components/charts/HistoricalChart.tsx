import React, { useState, useCallback } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import 'chartjs-adapter-date-fns'
import { ChartContainer } from './ChartContainer'
import { useResponsive } from '../../hooks/useResponsive'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale
)

interface HistoricalDataPoint {
  timestamp: string
  correlationStrength: number
  weatherCondition: string
  musicMoodScore: number
}

interface HistoricalChartProps {
  data: HistoricalDataPoint[]
  title?: string
  height?: number
}

export const HistoricalChart: React.FC<HistoricalChartProps> = ({
  data,
  title = 'Historical Weather-Music Correlations',
  height = 400,
}) => {
  const { isMobile } = useResponsive()
  const [currentPage, setCurrentPage] = useState(0)
  const [zoomLevel, setZoomLevel] = useState(1)

  // For mobile, show data in pages to improve performance
  const itemsPerPage = isMobile ? 50 : data.length
  const totalPages = Math.ceil(data.length / itemsPerPage)
  const startIndex = currentPage * itemsPerPage
  const endIndex = Math.min(startIndex + itemsPerPage, data.length)
  const currentData = data.slice(startIndex, endIndex)

  const handleSwipeLeft = useCallback(() => {
    if (currentPage < totalPages - 1) {
      setCurrentPage((prev) => prev + 1)
    }
  }, [currentPage, totalPages])

  const handleSwipeRight = useCallback(() => {
    if (currentPage > 0) {
      setCurrentPage((prev) => prev - 1)
    }
  }, [currentPage])

  const handleZoomChange = useCallback((scale: number) => {
    setZoomLevel(scale)
  }, [])
  const chartData = {
    datasets: [
      {
        label: 'Correlation Strength',
        data: data.map((point) => ({
          x: point.timestamp,
          y: point.correlationStrength,
        })),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
      },
      {
        label: 'Music Mood Score',
        data: data.map((point) => ({
          x: point.timestamp,
          y: point.musicMoodScore,
        })),
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderWidth: 2,
        fill: false,
        tension: 0.4,
        yAxisID: 'y1',
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: title,
      },
      tooltip: {
        callbacks: {
          afterLabel: (context: any) => {
            const dataPoint = data[context.dataIndex]
            return `Weather: ${dataPoint.weatherCondition}`
          },
        },
      },
    },
    scales: {
      x: {
        type: 'time' as const,
        time: {
          displayFormats: {
            day: 'MMM dd',
            week: 'MMM dd',
            month: 'MMM yyyy',
          },
        },
        title: {
          display: true,
          text: 'Date',
        },
      },
      y: {
        type: 'linear' as const,
        display: true,
        position: 'left' as const,
        title: {
          display: true,
          text: 'Correlation Strength',
        },
        min: -1,
        max: 1,
      },
      y1: {
        type: 'linear' as const,
        display: true,
        position: 'right' as const,
        title: {
          display: true,
          text: 'Music Mood Score',
        },
        min: 0,
        max: 1,
        grid: {
          drawOnChartArea: false,
        },
      },
    },
  }

  return (
    <div style={{ height: `${height}px` }}>
      <Line data={chartData} options={options} />
    </div>
  )
}
