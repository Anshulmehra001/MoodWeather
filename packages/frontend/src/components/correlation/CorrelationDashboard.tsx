import React, { useState, useEffect } from 'react'
import { Card } from '../ui/Card'
import { CorrelationHeatmap } from './CorrelationHeatmap'
import { CorrelationScatterPlot } from './CorrelationScatterPlot'
import { CorrelationTimeline } from './CorrelationTimeline'
import { CorrelationInsights } from './CorrelationInsights'
import { CorrelationResult } from '../../../../../packages/shared/src/types/correlation'

interface CorrelationData {
  all: CorrelationResult[]
  significant: CorrelationResult[]
  summary: {
    totalCorrelations: number
    significantCorrelations: number
    averageCorrelation: number
  }
}

interface CorrelationDashboardProps {
  className?: string
}

export const CorrelationDashboard: React.FC<CorrelationDashboardProps> = ({ className }) => {
  const [correlationData, setCorrelationData] = useState<CorrelationData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCity, setSelectedCity] = useState<string | null>(null)

  useEffect(() => {
    fetchCorrelationData()
  }, [])

  const fetchCorrelationData = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/correlations')
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      if (result.success) {
        setCorrelationData(result.data)
      } else {
        throw new Error('Failed to fetch correlation data')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load correlation data')
    } finally {
      setLoading(false)
    }
  }

  const handleCitySelect = (cityId: string) => {
    setSelectedCity(cityId)
  }

  const handleRefresh = () => {
    fetchCorrelationData()
  }

  if (loading) {
    return (
      <div className={`space-y-6 ${className || ''}`}>
        <Card loading={true} title="Loading Correlation Analysis...">
          <div></div>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`space-y-6 ${className || ''}`}>
        <Card error={error} title="Correlation Analysis">
          <div></div>
        </Card>
      </div>
    )
  }

  if (!correlationData) {
    return (
      <div className={`space-y-6 ${className || ''}`}>
        <Card error="No correlation data available" title="Correlation Analysis">
          <div></div>
        </Card>
      </div>
    )
  }

  return (
    <div className={`space-y-6 ${className || ''}`}>
      {/* Header with summary stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="text-center">
          <div className="text-3xl font-bold text-blue-600 mb-2">
            {correlationData.summary.totalCorrelations}
          </div>
          <div className="text-sm text-gray-600">Total Correlations</div>
        </Card>

        <Card className="text-center">
          <div className="text-3xl font-bold text-green-600 mb-2">
            {correlationData.summary.significantCorrelations}
          </div>
          <div className="text-sm text-gray-600">Significant Patterns</div>
        </Card>

        <Card className="text-center">
          <div className="text-3xl font-bold text-purple-600 mb-2">
            {(correlationData.summary.averageCorrelation * 100).toFixed(1)}%
          </div>
          <div className="text-sm text-gray-600">Average Correlation</div>
        </Card>
      </div>

      {/* Main visualization grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Correlation Heatmap */}
        <CorrelationHeatmap
          correlations={correlationData.all}
          onCitySelect={handleCitySelect}
          selectedCity={selectedCity}
        />

        {/* Scatter Plot */}
        <CorrelationScatterPlot
          correlations={correlationData.all}
          significantCorrelations={correlationData.significant}
        />
      </div>

      {/* Timeline and Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <CorrelationTimeline correlations={correlationData.all} selectedCity={selectedCity} />
        </div>

        <CorrelationInsights
          correlations={correlationData.significant}
          summary={correlationData.summary}
          onRefresh={handleRefresh}
        />
      </div>
    </div>
  )
}
