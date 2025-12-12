import React from 'react'
import { CorrelationDashboard } from '../components/correlation/CorrelationDashboard'

export const CorrelationPage: React.FC = () => {
  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Weather-Music Correlations</h1>
        <p className="text-gray-600">
          Discover how weather patterns influence music preferences across different cities and
          regions.
        </p>
      </div>

      <CorrelationDashboard />
    </div>
  )
}
