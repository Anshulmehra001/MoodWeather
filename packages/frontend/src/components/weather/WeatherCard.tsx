import React from 'react'
import { WeatherRecord, WeatherCondition } from '../../../../../packages/shared/src/types/weather'
import { Card } from '../ui/Card'
import { clsx } from 'clsx'

interface WeatherCardProps {
  weather: WeatherRecord
  isSelected?: boolean
  onClick?: () => void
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

const getHumidityLevel = (humidity: number): string => {
  if (humidity >= 80) return 'Very High'
  if (humidity >= 60) return 'High'
  if (humidity >= 40) return 'Moderate'
  if (humidity >= 20) return 'Low'
  return 'Very Low'
}

export const WeatherCard: React.FC<WeatherCardProps> = ({
  weather,
  isSelected = false,
  onClick,
  className = '',
}) => {
  const formattedTime = new Date(weather.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <Card
      className={clsx(
        'cursor-pointer transition-all duration-200 hover:shadow-md',
        isSelected && 'ring-2 ring-blue-500 shadow-md',
        className
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-gray-900 text-sm">{weather.cityName}</h3>
          <p className="text-xs text-gray-500">{weather.country}</p>
        </div>
        <div className="text-2xl">{getWeatherIcon(weather.weather.condition)}</div>
      </div>

      <div className="space-y-3">
        {/* Temperature */}
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-600">Temperature</span>
          <span
            className={clsx('text-lg font-bold', getTemperatureColor(weather.weather.temperature))}
          >
            {Math.round(weather.weather.temperature)}°C
          </span>
        </div>

        {/* Weather Condition */}
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-600">Condition</span>
          <span className="text-sm font-medium text-gray-800 capitalize">
            {weather.weather.condition}
          </span>
        </div>

        {/* Humidity */}
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-600">Humidity</span>
          <div className="text-right">
            <div className="text-sm font-medium text-gray-800">{weather.weather.humidity}%</div>
            <div className="text-xs text-gray-500">
              {getHumidityLevel(weather.weather.humidity)}
            </div>
          </div>
        </div>

        {/* Precipitation (if rainy/stormy/snowy) */}
        {[WeatherCondition.RAINY, WeatherCondition.STORMY, WeatherCondition.SNOWY].includes(
          weather.weather.condition
        ) && (
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-600">Precipitation</span>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="text-sm text-gray-800">Active</span>
            </div>
          </div>
        )}

        {/* Additional Details */}
        <div className="pt-2 border-t border-gray-100">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-gray-500">Wind</span>
              <div className="font-medium text-gray-800">{weather.weather.windSpeed} km/h</div>
            </div>
            <div>
              <span className="text-gray-500">Pressure</span>
              <div className="font-medium text-gray-800">{weather.weather.pressure} hPa</div>
            </div>
          </div>
        </div>

        {/* Timestamp */}
        <div className="text-xs text-gray-400 text-center pt-1">Updated {formattedTime}</div>
      </div>
    </Card>
  )
}
