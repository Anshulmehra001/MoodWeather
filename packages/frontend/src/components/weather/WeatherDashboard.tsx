import React, { useState, useEffect } from 'react'
import { WeatherRecord } from '../../../../../packages/shared/src/types/weather'
import { WeatherMap } from './WeatherMap'
import { WeatherGrid } from './WeatherGrid'
import { WeatherDetailView } from './WeatherDetailView'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { LoadingSpinner } from '../ui/LoadingSpinner'

interface WeatherDashboardProps {
  className?: string
}

type ViewMode = 'map' | 'grid'

export const WeatherDashboard: React.FC<WeatherDashboardProps> = ({ className = '' }) => {
  const [weatherData, setWeatherData] = useState<WeatherRecord[]>([])
  const [selectedCity, setSelectedCity] = useState<string | undefined>()
  const [viewMode, setViewMode] = useState<ViewMode>('map')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Mock data for development - replace with actual API call
  useEffect(() => {
    const fetchWeatherData = async () => {
      try {
        setLoading(true)
        setError(null)

        // TODO: Replace with actual API call
        // const response = await fetch('/api/weather');
        // const data = await response.json();

        // Mock data for now
        const mockData: WeatherRecord[] = [
          {
            id: '1',
            cityId: 'london',
            cityName: 'London',
            country: 'UK',
            coordinates: { lat: 51.5074, lon: -0.1278 },
            weather: {
              temperature: 15,
              humidity: 65,
              pressure: 1013,
              condition: 'cloudy' as any,
              windSpeed: 12,
              cloudCover: 70,
            },
            timestamp: new Date(),
          },
          {
            id: '2',
            cityId: 'tokyo',
            cityName: 'Tokyo',
            country: 'Japan',
            coordinates: { lat: 35.6762, lon: 139.6503 },
            weather: {
              temperature: 22,
              humidity: 55,
              pressure: 1020,
              condition: 'sunny' as any,
              windSpeed: 8,
              cloudCover: 20,
            },
            timestamp: new Date(),
          },
          {
            id: '3',
            cityId: 'newyork',
            cityName: 'New York',
            country: 'USA',
            coordinates: { lat: 40.7128, lon: -74.006 },
            weather: {
              temperature: 18,
              humidity: 72,
              pressure: 1008,
              condition: 'rainy' as any,
              windSpeed: 15,
              cloudCover: 85,
            },
            timestamp: new Date(),
          },
          {
            id: '4',
            cityId: 'sydney',
            cityName: 'Sydney',
            country: 'Australia',
            coordinates: { lat: -33.8688, lon: 151.2093 },
            weather: {
              temperature: 25,
              humidity: 60,
              pressure: 1015,
              condition: 'sunny' as any,
              windSpeed: 10,
              cloudCover: 30,
            },
            timestamp: new Date(),
          },
          {
            id: '5',
            cityId: 'mumbai',
            cityName: 'Mumbai',
            country: 'India',
            coordinates: { lat: 19.076, lon: 72.8777 },
            weather: {
              temperature: 28,
              humidity: 85,
              pressure: 1005,
              condition: 'stormy' as any,
              windSpeed: 25,
              cloudCover: 90,
            },
            timestamp: new Date(),
          },
        ]

        setWeatherData(mockData)
      } catch (err) {
        setError('Failed to load weather data')
        console.error('Weather data fetch error:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchWeatherData()
  }, [])

  const selectedWeather = weatherData.find((w) => w.cityId === selectedCity) || null

  const handleCitySelect = (cityId: string) => {
    setSelectedCity(cityId === selectedCity ? undefined : cityId)
  }

  const handleCloseDetail = () => {
    setSelectedCity(undefined)
  }

  if (loading) {
    return (
      <Card className={`text-center py-12 ${className}`}>
        <LoadingSpinner />
        <p className="mt-4 text-gray-600">Loading weather data...</p>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className={`text-center py-12 ${className}`}>
        <div className="text-4xl mb-4">⚠️</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Weather Data Unavailable</h3>
        <p className="text-gray-600 mb-4">{error}</p>
        <Button variant="primary" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </Card>
    )
  }

  return (
    <div className={`weather-dashboard space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Weather Dashboard</h1>
          <p className="text-gray-600">
            Real-time weather conditions from {weatherData.length} cities worldwide
          </p>
        </div>

        {/* View Mode Toggle */}
        <div className="flex bg-gray-100 rounded-lg p-1">
          <Button
            variant={viewMode === 'map' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('map')}
            className="rounded-md"
          >
            🗺️ Map View
          </Button>
          <Button
            variant={viewMode === 'grid' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('grid')}
            className="rounded-md"
          >
            📋 Grid View
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weather Visualization */}
        <div className="lg:col-span-2">
          {viewMode === 'map' ? (
            <Card title="Global Weather Map" className="h-full">
              <WeatherMap
                weatherData={weatherData}
                selectedCity={selectedCity}
                onCitySelect={handleCitySelect}
              />
            </Card>
          ) : (
            <Card title="Weather Grid" className="h-full">
              <WeatherGrid
                weatherData={weatherData}
                selectedCity={selectedCity}
                onCitySelect={handleCitySelect}
              />
            </Card>
          )}
        </div>

        {/* Detail View */}
        <div className="lg:col-span-1">
          <WeatherDetailView weather={selectedWeather} onClose={handleCloseDetail} />
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="text-center">
          <div className="text-2xl font-bold text-blue-600">{weatherData.length}</div>
          <div className="text-sm text-gray-600">Cities Monitored</div>
        </Card>

        <Card className="text-center">
          <div className="text-2xl font-bold text-green-600">
            {Math.round(
              weatherData.reduce((sum, w) => sum + w.weather.temperature, 0) / weatherData.length
            )}
            °C
          </div>
          <div className="text-sm text-gray-600">Avg Temperature</div>
        </Card>

        <Card className="text-center">
          <div className="text-2xl font-bold text-purple-600">
            {Math.round(
              weatherData.reduce((sum, w) => sum + w.weather.humidity, 0) / weatherData.length
            )}
            %
          </div>
          <div className="text-sm text-gray-600">Avg Humidity</div>
        </Card>

        <Card className="text-center">
          <div className="text-2xl font-bold text-orange-600">
            {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
          <div className="text-sm text-gray-600">Last Updated</div>
        </Card>
      </div>
    </div>
  )
}
