import React from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

interface SeasonalPattern {
  season: 'spring' | 'summer' | 'autumn' | 'winter'
  averageValue: number
  confidence: number
  trend: 'increasing' | 'decreasing' | 'stable'
}

interface SeasonalPatternChartProps {
  patterns: SeasonalPattern[]
  title?: string
  height?: number
}

export const SeasonalPatternChart: React.FC<SeasonalPatternChartProps> = ({
  patterns,
  title = 'Seasonal Correlation Patterns',
  height = 300,
}) => {
  const seasonOrder = ['spring', 'summer', 'autumn', 'winter']
  const orderedPatterns = seasonOrder.map(
    (season) =>
      patterns.find((p) => p.season === season) || {
        season: season as SeasonalPattern['season'],
        averageValue: 0,
        confidence: 0,
        trend: 'stable' as const,
      }
  )

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return 'rgba(34, 197, 94, 0.8)'
      case 'decreasing':
        return 'rgba(239, 68, 68, 0.8)'
      default:
        return 'rgba(107, 114, 128, 0.8)'
    }
  }

  const chartData = {
    labels: orderedPatterns.map((p) => p.season.charAt(0).toUpperCase() + p.season.slice(1)),
    datasets: [
      {
        label: 'Average Correlation',
        data: orderedPatterns.map((p) => p.averageValue),
        backgroundColor: orderedPatterns.map((p) => getTrendColor(p.trend)),
        borderColor: orderedPatterns.map((p) => getTrendColor(p.trend).replace('0.8', '1')),
        borderWidth: 2,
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
            const pattern = orderedPatterns[context.dataIndex]
            return [
              `Confidence: ${(pattern.confidence * 100).toFixed(1)}%`,
              `Trend: ${pattern.trend}`,
            ]
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Average Correlation Strength',
        },
        min: -1,
        max: 1,
      },
    },
  }

  return (
    <div style={{ height: `${height}px` }}>
      <Bar data={chartData} options={options} />
    </div>
  )
}
