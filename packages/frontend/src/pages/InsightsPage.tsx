import React, { useState } from 'react'
import { InsightsDashboard } from '../components/insights/InsightsDashboard'
import { InsightsNotificationSystem } from '../components/insights/InsightsNotificationSystem'
import { DateRangePicker } from '../components/ui/DateRangePicker'
import { Card } from '../components/ui/Card'

export const InsightsPage: React.FC = () => {
  const [selectedCity, setSelectedCity] = useState<string>('')
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
    endDate: new Date(),
  })
  const [showPersonalized, setShowPersonalized] = useState(false)
  const [userPreferences] = useState({
    favoriteGenres: ['pop', 'rock', 'electronic'],
    preferredCities: ['New York', 'London', 'Tokyo'],
    weatherInterests: ['sunny', 'rainy', 'cloudy'],
    insightTypes: ['positive', 'negative', 'seasonal'],
  })

  const cities = [
    'New York',
    'London',
    'Tokyo',
    'Paris',
    'Sydney',
    'Mumbai',
    'São Paulo',
    'Berlin',
    'Toronto',
    'Singapore',
    'Dubai',
    'Los Angeles',
    'Chicago',
    'Amsterdam',
    'Barcelona',
    'Seoul',
    'Bangkok',
    'Mexico City',
  ]

  const handleCityChange = (city: string) => {
    setSelectedCity(city)
  }

  const handleDateRangeChange = (range: { startDate: Date; endDate: Date }) => {
    setDateRange(range)
  }

  const handleNotificationClick = () => {
    // Scroll to insights dashboard or highlight specific insight
    const insightsElement = document.getElementById('insights-dashboard')
    if (insightsElement) {
      insightsElement.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleExport = () => {
    console.log('Exporting insights...')
  }

  const handleRefresh = () => {
    console.log('Refreshing insights...')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Notification System */}
      <InsightsNotificationSystem
        cityId={selectedCity}
        onNotificationClick={handleNotificationClick}
      />

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Weather-Music Insights</h1>
          <p className="text-gray-600">
            Discover actionable insights and recommendations from weather-music correlations
          </p>
        </div>

        {/* Controls */}
        <Card className="mb-6">
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* City Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">City Filter</label>
                <select
                  value={selectedCity}
                  onChange={(e) => handleCityChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Cities</option>
                  {cities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date Range */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date Range</label>
                <DateRangePicker value={dateRange} onChange={handleDateRangeChange} />
              </div>

              {/* View Options */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">View Options</label>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={showPersonalized}
                      onChange={(e) => setShowPersonalized(e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm">Show Personalized Insights</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Personalized Preferences */}
            {showPersonalized && (
              <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                <h3 className="font-medium text-blue-800 mb-3">Personalization Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-blue-700 mb-1">
                      Preferred Cities
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {userPreferences.preferredCities.map((city) => (
                        <span
                          key={city}
                          className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded"
                        >
                          {city}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-blue-700 mb-1">
                      Weather Interests
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {userPreferences.weatherInterests.map((weather) => (
                        <span
                          key={weather}
                          className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded"
                        >
                          {weather}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <div className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">📊</div>
              <div className="text-sm text-gray-600 mt-1">Real-time Analysis</div>
            </div>
          </Card>
          <Card>
            <div className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">🎯</div>
              <div className="text-sm text-gray-600 mt-1">Actionable Insights</div>
            </div>
          </Card>
          <Card>
            <div className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">🔔</div>
              <div className="text-sm text-gray-600 mt-1">Smart Notifications</div>
            </div>
          </Card>
          <Card>
            <div className="p-4 text-center">
              <div className="text-2xl font-bold text-orange-600">📤</div>
              <div className="text-sm text-gray-600 mt-1">Export & Share</div>
            </div>
          </Card>
        </div>

        {/* Main Insights Dashboard */}
        <div id="insights-dashboard">
          <InsightsDashboard
            cityId={selectedCity || undefined}
            dateRange={{ start: dateRange.startDate, end: dateRange.endDate }}
            onExport={handleExport}
            onRefresh={handleRefresh}
          />
        </div>

        {/* Help Section */}
        <Card className="mt-8">
          <div className="p-6">
            <h3 className="text-lg font-semibold mb-4">How to Use Insights</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <h4 className="font-medium text-gray-800 mb-2">📈 Insights</h4>
                <p className="text-gray-600">
                  Discover patterns and correlations between weather conditions and music
                  preferences. Insights are automatically generated from real-time data analysis.
                </p>
              </div>
              <div>
                <h4 className="font-medium text-gray-800 mb-2">💡 Recommendations</h4>
                <p className="text-gray-600">
                  Get actionable recommendations for playlists, marketing strategies, and content
                  based on weather-music correlation patterns.
                </p>
              </div>
              <div>
                <h4 className="font-medium text-gray-800 mb-2">🔔 Notifications</h4>
                <p className="text-gray-600">
                  Enable notifications to get alerted when significant weather-music patterns are
                  detected in your selected cities.
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
