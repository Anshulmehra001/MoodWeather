import React, { useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import { LatLngExpression, Icon } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { WeatherRecord, WeatherCondition } from '../../../../../packages/shared/src/types/weather'

// Fix for default markers in react-leaflet
delete (Icon.Default.prototype as any)._getIconUrl
Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

interface WeatherMapProps {
  weatherData: WeatherRecord[]
  selectedCity?: string
  onCitySelect: (cityId: string) => void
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

export const WeatherMap: React.FC<WeatherMapProps> = ({
  weatherData,
  onCitySelect,
  className = '',
}) => {
  const [mapCenter] = useState<LatLngExpression>([20, 0]) // Center on world view
  const [mapZoom] = useState(2)

  return (
    <div className={`weather-map ${className}`}>
      <div className="h-96 w-full rounded-lg overflow-hidden border border-gray-200">
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          style={{ height: '100%', width: '100%' }}
          className="z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {weatherData.map((weather) => (
            <Marker
              key={weather.id}
              position={[weather.coordinates.lat, weather.coordinates.lon]}
              eventHandlers={{
                click: () => onCitySelect(weather.cityId),
              }}
            >
              <Popup>
                <div className="text-center p-2">
                  <div className="text-2xl mb-2">{getWeatherIcon(weather.weather.condition)}</div>
                  <h3 className="font-semibold text-gray-900">
                    {weather.cityName}, {weather.country}
                  </h3>
                  <p className="text-lg font-bold text-gray-800">
                    {Math.round(weather.weather.temperature)}°C
                  </p>
                  <p className="text-sm text-gray-600 capitalize">{weather.weather.condition}</p>
                  <div className="mt-2 text-xs text-gray-500">
                    <div>Humidity: {weather.weather.humidity}%</div>
                    <div>Wind: {weather.weather.windSpeed} km/h</div>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-2 justify-center">
        {(Object.values(WeatherCondition) as WeatherCondition[]).map((condition) => (
          <div
            key={condition}
            className="flex items-center gap-1 px-2 py-1 bg-gray-100 rounded text-xs"
          >
            <span>{getWeatherIcon(condition)}</span>
            <span className="capitalize">{condition}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
