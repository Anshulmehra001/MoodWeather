import React from 'react'
import { WeatherRecord, WeatherCondition } from '../../../../../packages/shared/src/types/weather'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { clsx } from 'clsx'

interface WeatherDetailViewProps {
  weather: WeatherRecord | null
  onClose: () => void
  className?: string
}

const getWeatherIcon = (condition: WeatherCondition): string => {
  const iconMap = {
    [WeatherCondition.SUNNY]: '☀️',
    [WeatherCondition.CLOUDY]: '☁️',
    [WeatherCondition.RAINY]: '🌧️',
    [WeatherCondition.STORMY]: '⛈️',
    [WeatherCondition.SNOWY]: '❄️',
    [WeatherCondition.FOGGY]: '🌫️',
  }
  return iconMap[condition] || '🌤️'
}

const getTemperatureColor = (temp: number): string => {
  if (temp >= 30) return 'text-red-600'
  if (temp >= 20) return 'text-orange-500'
  if (temp >= 10) return 'text-yellow-500'
  if (temp >= 0) return 'text-blue-500'
  return 'text-blue-700'
}

const getWindDirection = (speed: number): string => {
  if (speed < 5) return 'Calm'
  if (speed < 15) return 'Light breeze'
  if (speed < 25) return 'Moderate breeze'
  if (speed < 35) return 'Strong breeze'
  return 'High wind'
}

const getCloudCoverDescription = (cloudCover: number): string => {
  if (cloudCover < 10) return 'Clear sky'
  if (cloudCover < 25) return 'Few clouds'
  if (cloudCover < 50) return 'Partly cloudy'
  if (cloudCover < 75) return 'Mostly cloudy'
  return 'Overcast'
}

export const WeatherDetailView: React.FC<WeatherDetailViewProps> = ({
  weather,
  onClose,
  className = '',
}) => {
  if (!weather) {
    return (
      <Card className={clsx('text-center py-12', className)}>
        <div className="text-4xl mb-4">🌍</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Select a City</h3>
        <p className="text-gray-600">
          Choose a city from the map or grid to view detailed weather information.
        </p>
      </Card>
    )
  }

  const formattedTime = new Date(weather.timestamp).toLocaleString()

  return (
    <Card className={clsx('weather-detail-view', className)}>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {weather.cityName}, {weather.country}
          </h2>
          <p className="text-sm text-gray-500">
            {weather.coordinates.lat.toFixed(2)}°, {weather.coordinates.lon.toFixed(2)}°
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={onClose}
          className="text-gray-500 hover:text-gray-700"
        >
          ✕
        </Button>
      </div>

      {/* Main Weather Display */}
      <div className="text-center mb-8">
        <div className="text-6xl mb-4">{getWeatherIcon(weather.weather.condition)}</div>
        <div
          className={clsx(
            'text-4xl font-bold mb-2',
            getTemperatureColor(weather.weather.temperature)
          )}
        >
          {Math.round(weather.weather.temperature)}°C
        </div>
        <div className="text-xl text-gray-700 capitalize mb-2">{weather.weather.condition}</div>
        <div className="text-sm text-gray-500">Last updated: {formattedTime}</div>
      </div>

      {/* Weather Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Atmospheric Conditions */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
            Atmospheric Conditions
          </h3>

          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Humidity</span>
              <div className="text-right">
                <div className="font-medium text-gray-900">{weather.weather.humidity}%</div>
                <div className="w-24 bg-gray-200 rounded-full h-2 mt-1">
                  <div
                    className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${weather.weather.humidity}%` }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-600">Pressure</span>
              <div className="text-right">
                <div className="font-medium text-gray-900">{weather.weather.pressure} hPa</div>
                <div className="text-xs text-gray-500">
                  {weather.weather.pressure > 1013
                    ? 'High'
                    : weather.weather.pressure < 1000
                      ? 'Low'
                      : 'Normal'}
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-600">Cloud Cover</span>
              <div className="text-right">
                <div className="font-medium text-gray-900">{weather.weather.cloudCover}%</div>
                <div className="text-xs text-gray-500">
                  {getCloudCoverDescription(weather.weather.cloudCover)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Wind & Movement */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
            Wind & Movement
          </h3>

          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Wind Speed</span>
              <div className="text-right">
                <div className="font-medium text-gray-900">{weather.weather.windSpeed} km/h</div>
                <div className="text-xs text-gray-500">
                  {getWindDirection(weather.weather.windSpeed)}
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-600">Condition</span>
              <div className="text-right">
                <div className="font-medium text-gray-900 capitalize">
                  {weather.weather.condition}
                </div>
                <div className="text-xs text-gray-500">
                  {weather.weather.condition === WeatherCondition.SUNNY
                    ? 'Perfect weather'
                    : weather.weather.condition === WeatherCondition.RAINY
                      ? 'Bring an umbrella'
                      : weather.weather.condition === WeatherCondition.STORMY
                        ? 'Stay indoors'
                        : weather.weather.condition === WeatherCondition.SNOWY
                          ? 'Winter conditions'
                          : weather.weather.condition === WeatherCondition.FOGGY
                            ? 'Limited visibility'
                            : 'Partly cloudy'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Weather Insights */}
      <div className="mt-8 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-medium text-gray-900 mb-2">Weather Insights</h4>
        <div className="text-sm text-gray-600 space-y-1">
          {weather.weather.temperature > 25 && (
            <p>🌡️ It's quite warm today - perfect for outdoor activities!</p>
          )}
          {weather.weather.temperature < 5 && <p>🧥 Bundle up! It's quite cold outside.</p>}
          {weather.weather.humidity > 80 && <p>💧 High humidity levels - it might feel muggy.</p>}
          {weather.weather.windSpeed > 30 && <p>💨 Strong winds today - secure loose items.</p>}
          {weather.weather.condition === WeatherCondition.RAINY && (
            <p>☔ Rain expected - don't forget your umbrella!</p>
          )}
          {weather.weather.condition === WeatherCondition.SUNNY &&
            weather.weather.cloudCover < 20 && (
              <p>☀️ Beautiful clear skies - great day to be outside!</p>
            )}
        </div>
      </div>
    </Card>
  )
}
