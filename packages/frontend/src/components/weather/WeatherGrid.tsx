import React, { useState, useMemo } from 'react'
import { WeatherRecord, WeatherCondition } from '../../../../../packages/shared/src/types/weather'
import { WeatherCard } from './WeatherCard'
import { Button } from '../ui/Button'
import { clsx } from 'clsx'

interface WeatherGridProps {
  weatherData: WeatherRecord[]
  selectedCity?: string
  onCitySelect: (cityId: string) => void
  className?: string
}

type SortOption = 'name' | 'temperature' | 'humidity' | 'condition'
type FilterOption = 'all' | WeatherCondition

export const WeatherGrid: React.FC<WeatherGridProps> = ({
  weatherData,
  selectedCity,
  onCitySelect,
  className = '',
}) => {
  const [sortBy, setSortBy] = useState<SortOption>('name')
  const [filterBy, setFilterBy] = useState<FilterOption>('all')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')

  const filteredAndSortedData = useMemo(() => {
    let filtered = weatherData

    // Apply filter
    if (filterBy !== 'all') {
      filtered = weatherData.filter((weather) => weather.weather.condition === filterBy)
    }

    // Apply sort
    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0

      switch (sortBy) {
        case 'name':
          comparison = a.cityName.localeCompare(b.cityName)
          break
        case 'temperature':
          comparison = a.weather.temperature - b.weather.temperature
          break
        case 'humidity':
          comparison = a.weather.humidity - b.weather.humidity
          break
        case 'condition':
          comparison = a.weather.condition.localeCompare(b.weather.condition)
          break
      }

      return sortOrder === 'asc' ? comparison : -comparison
    })

    return sorted
  }, [weatherData, sortBy, filterBy, sortOrder])

  const handleSort = (option: SortOption) => {
    if (sortBy === option) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(option)
      setSortOrder('asc')
    }
  }

  const getSortIcon = (option: SortOption) => {
    if (sortBy !== option) return '↕️'
    return sortOrder === 'asc' ? '↑' : '↓'
  }

  return (
    <div className={clsx('weather-grid', className)}>
      {/* Controls */}
      <div className="mb-6 space-y-4">
        {/* Sort Controls */}
        <div className="flex flex-wrap gap-2">
          <span className="text-sm font-medium text-gray-700 self-center">Sort by:</span>
          {[
            { key: 'name' as const, label: 'City Name' },
            { key: 'temperature' as const, label: 'Temperature' },
            { key: 'humidity' as const, label: 'Humidity' },
            { key: 'condition' as const, label: 'Condition' },
          ].map(({ key, label }) => (
            <Button
              key={key}
              variant={sortBy === key ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => handleSort(key)}
              className="text-xs"
            >
              {label} {getSortIcon(key)}
            </Button>
          ))}
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap gap-2">
          <span className="text-sm font-medium text-gray-700 self-center">Filter:</span>
          <Button
            variant={filterBy === 'all' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setFilterBy('all')}
            className="text-xs"
          >
            All ({weatherData.length})
          </Button>
          {(Object.values(WeatherCondition) as WeatherCondition[]).map((condition) => {
            const count = weatherData.filter((w) => w.weather.condition === condition).length
            if (count === 0) return null

            return (
              <Button
                key={condition}
                variant={filterBy === condition ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setFilterBy(condition)}
                className="text-xs capitalize"
              >
                {condition} ({count})
              </Button>
            )
          })}
        </div>
      </div>

      {/* Results Summary */}
      <div className="mb-4 text-sm text-gray-600">
        Showing {filteredAndSortedData.length} of {weatherData.length} cities
      </div>

      {/* Weather Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredAndSortedData.map((weather) => (
          <WeatherCard
            key={weather.id}
            weather={weather}
            isSelected={selectedCity === weather.cityId}
            onClick={() => onCitySelect(weather.cityId)}
          />
        ))}
      </div>

      {/* Empty State */}
      {filteredAndSortedData.length === 0 && (
        <div className="text-center py-12">
          <div className="text-4xl mb-4">🌍</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No weather data found</h3>
          <p className="text-gray-600">
            {filterBy === 'all'
              ? 'No weather data is currently available.'
              : `No cities with ${filterBy} conditions found.`}
          </p>
          {filterBy !== 'all' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setFilterBy('all')}
              className="mt-4"
            >
              Show All Cities
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
