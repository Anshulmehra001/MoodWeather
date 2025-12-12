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
} from 'chart.js'
import { Line } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend)

interface TrendAnalysis {
  direction: 'upward' | 'downward' | 'stable'
  strength: number
  confidence: number
  prediction: number[]
  timeframe: string
}

interface TrendAnalysisChartProps {
  trendAnalysis: TrendAnalysis
  historicalData: number[]
  title?: string
  height?: number
}

export const TrendAnalysisChart: React.FC<TrendAnalysisChartProps> = ({
  trendAnalysis,
  historicalData,
  title = 'Trend Analysis & Prediction',
  height = 300,
}) => {
  const historicalLabels = historicalData.map((_, index) => `Point ${index + 1}`)
  const predictionLabels = trendAnalysis.prediction.map((_, index) => `Pred ${index + 1}`)
  const allLabels = [...historicalLabels, ...predictionLabels]

  const getTrendColor = (direction: string) => {
    switch (direction) {
      case 'upward':
        return 'rgb(34, 197, 94)'
      case 'downward':
        return 'rgb(239, 68, 68)'
      default:
        return 'rgb(107, 114, 128)'
    }
  }

  const chartData = {
    labels: allLabels,
    datasets: [
      {
        label: 'Historical Data',
        data: [...historicalData, ...Array(trendAnalysis.prediction.length).fill(null)],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 2,
        pointRadius: 3,
        spanGaps: false,
      },
      {
        label: 'Trend Prediction',
        data: [
          ...Array(historicalData.length - 1).fill(null),
          historicalData[historicalData.length - 1],
          ...trendAnalysis.prediction,
        ],
        borderColor: getTrendColor(trendAnalysis.direction),
        backgroundColor: getTrendColor(trendAnalysis.direction)
          .replace('rgb', 'rgba')
          .replace(')', ', 0.1)'),
        borderWidth: 2,
        borderDash: [5, 5],
        pointRadius: 3,
        spanGaps: false,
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
          footer: () => {
            return [
              `Direction: ${trendAnalysis.direction}`,
              `Strength: ${(trendAnalysis.strength * 100).toFixed(1)}%`,
              `Confidence: ${(trendAnalysis.confidence * 100).toFixed(1)}%`,
            ]
          },
        },
      },
    },
    scales: {
      y: {
        title: {
          display: true,
          text: 'Correlation Strength',
        },
        min: -1,
        max: 1,
      },
    },
  }

  return (
    <div style={{ height: `${height}px` }}>
      <Line data={chartData} options={options} />
      <div className="mt-4 p-4 bg-gray-50 rounded-lg">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="text-center">
            <div className="font-semibold text-gray-700">Trend Direction</div>
            <div
              className={`font-bold ${
                trendAnalysis.direction === 'upward'
                  ? 'text-green-600'
                  : trendAnalysis.direction === 'downward'
                    ? 'text-red-600'
                    : 'text-gray-600'
              }`}
            >
              {trendAnalysis.direction.toUpperCase()}
            </div>
          </div>
          <div className="text-center">
            <div className="font-semibold text-gray-700">Trend Strength</div>
            <div className="font-bold text-blue-600">
              {(trendAnalysis.strength * 100).toFixed(1)}%
            </div>
          </div>
          <div className="text-center">
            <div className="font-semibold text-gray-700">Confidence</div>
            <div className="font-bold text-purple-600">
              {(trendAnalysis.confidence * 100).toFixed(1)}%
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
