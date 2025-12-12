import React from 'react'
import { Card, ResponsiveGrid } from '../components'
import RealTimeStatus from '../components/RealTimeStatus'

const DashboardPage: React.FC = () => {
  return (
    <div className="text-center">
      <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
        Discover How Weather Shapes Music
      </h2>
      <p className="text-base md:text-lg text-gray-600 mb-8 max-w-2xl mx-auto px-4">
        Explore fascinating correlations between global weather patterns and music streaming trends.
        See how environmental conditions influence human emotions and musical preferences worldwide.
      </p>

      {/* Real-time Status */}
      <div className="mb-8">
        <RealTimeStatus showFullDetails={false} />
      </div>

      <ResponsiveGrid cols={{ sm: 1, md: 3, lg: 3 }} gap="lg" className="mt-8 md:mt-12">
        <Card className="text-center">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">🌤️</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Weather Data</h3>
          <p className="text-gray-600 text-sm md:text-base">
            Real-time weather conditions from major cities worldwide
          </p>
        </Card>

        <Card className="text-center">
          <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">🎵</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Music Trends</h3>
          <p className="text-gray-600 text-sm md:text-base">
            Streaming patterns and mood analysis from music platforms
          </p>
        </Card>

        <Card className="text-center">
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">📊</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Correlations</h3>
          <p className="text-gray-600 text-sm md:text-base">
            Statistical analysis revealing weather-music relationships
          </p>
        </Card>
      </ResponsiveGrid>
    </div>
  )
}

export default DashboardPage
