import { describe, it } from 'vitest'
import { render } from '@testing-library/react'
import * as fc from 'fast-check'
import { WeatherCard } from './WeatherCard'
import { WeatherDetailView } from './WeatherDetailView'
import { WeatherCondition } from '../../../../../packages/shared/src/types/weather'

/**
 * **Feature: moodweather-dashboard, Property 3: Comprehensive Data Rendering**
 * **Validates: Requirements 2.1, 2.2**
 *
 * For any weather or music data input, the visualization dashboard should display
 * all required data fields (temperature, humidity, precipitation for weather;
 * mood scores, genre distribution, volume for music)
 */

// Generator for valid weather conditions
const weatherConditionArb = fc.constantFrom(
  WeatherCondition.SUNNY,
  WeatherCondition.CLOUDY,
  WeatherCondition.RAINY,
  WeatherCondition.STORMY,
  WeatherCondition.SNOWY,
  WeatherCondition.FOGGY
)

// Generator for valid coordinates
const coordinatesArb = fc.record({
  lat: fc.float({ min: -90, max: 90 }),
  lon: fc.float({ min: -180, max: 180 }),
})

// Generator for weather data
const weatherDataArb = fc.record({
  temperature: fc.float({ min: -50, max: 60 }), // Realistic temperature range
  humidity: fc.integer({ min: 0, max: 100 }),
  pressure: fc.integer({ min: 900, max: 1100 }), // Realistic pressure range
  condition: weatherConditionArb,
  windSpeed: fc.float({ min: 0, max: 200 }), // Realistic wind speed
  cloudCover: fc.integer({ min: 0, max: 100 }),
})

// Generator for complete weather record
const weatherRecordArb = fc.record({
  id: fc.string({ minLength: 1 }),
  cityId: fc.string({ minLength: 1 }),
  cityName: fc.string({ minLength: 1 }),
  country: fc.string({ minLength: 1 }),
  coordinates: coordinatesArb,
  weather: weatherDataArb,
  timestamp: fc.date(),
})

describe('Weather Data Rendering Properties', () => {
  it('Property 3: WeatherCard displays all required weather data fields', () => {
    fc.assert(
      fc.property(weatherRecordArb, (weatherRecord) => {
        const { container } = render(<WeatherCard weather={weatherRecord} />)

        const renderedText = container.textContent || ''

        // Check that all required weather data fields are displayed
        const hasTemperature = renderedText.includes(
          Math.round(weatherRecord.weather.temperature).toString()
        )
        const hasHumidity = renderedText.includes(weatherRecord.weather.humidity.toString())
        const hasPressure = renderedText.includes(weatherRecord.weather.pressure.toString())
        const hasWindSpeed = renderedText.includes(weatherRecord.weather.windSpeed.toString())
        const hasCondition = renderedText
          .toLowerCase()
          .includes(weatherRecord.weather.condition.toLowerCase())
        const hasCityName = renderedText.includes(weatherRecord.cityName)
        const hasCountry = renderedText.includes(weatherRecord.country)

        // All required fields must be present
        return (
          hasTemperature &&
          hasHumidity &&
          hasPressure &&
          hasWindSpeed &&
          hasCondition &&
          hasCityName &&
          hasCountry
        )
      }),
      { numRuns: 100 }
    )
  })

  it('Property 3: WeatherDetailView displays comprehensive weather information', () => {
    fc.assert(
      fc.property(weatherRecordArb, (weatherRecord) => {
        const { container } = render(
          <WeatherDetailView weather={weatherRecord} onClose={() => {}} />
        )

        const renderedText = container.textContent || ''

        // Check that all comprehensive weather data is displayed
        const hasTemperature = renderedText.includes(
          Math.round(weatherRecord.weather.temperature).toString()
        )
        const hasHumidity = renderedText.includes(weatherRecord.weather.humidity.toString())
        const hasPressure = renderedText.includes(weatherRecord.weather.pressure.toString())
        const hasWindSpeed = renderedText.includes(weatherRecord.weather.windSpeed.toString())
        const hasCloudCover = renderedText.includes(weatherRecord.weather.cloudCover.toString())
        const hasCondition = renderedText
          .toLowerCase()
          .includes(weatherRecord.weather.condition.toLowerCase())
        const hasCityName = renderedText.includes(weatherRecord.cityName)
        const hasCountry = renderedText.includes(weatherRecord.country)
        const hasCoordinates =
          renderedText.includes(weatherRecord.coordinates.lat.toFixed(2)) &&
          renderedText.includes(weatherRecord.coordinates.lon.toFixed(2))

        // All comprehensive fields must be present in detail view
        return (
          hasTemperature &&
          hasHumidity &&
          hasPressure &&
          hasWindSpeed &&
          hasCloudCover &&
          hasCondition &&
          hasCityName &&
          hasCountry &&
          hasCoordinates
        )
      }),
      { numRuns: 100 }
    )
  })

  it('Property 3: Weather data rendering handles edge cases correctly', () => {
    fc.assert(
      fc.property(weatherRecordArb, (weatherRecord) => {
        // Test with extreme but valid values
        const extremeWeather = {
          ...weatherRecord,
          weather: {
            ...weatherRecord.weather,
            temperature: weatherRecord.weather.temperature < 0 ? -40 : 50,
            humidity: weatherRecord.weather.humidity > 50 ? 100 : 0,
            windSpeed: weatherRecord.weather.windSpeed > 50 ? 150 : 0,
          },
        }

        const { container } = render(<WeatherCard weather={extremeWeather} />)

        // Should not crash and should still display the data
        const renderedText = container.textContent || ''

        // Basic rendering check - should contain city name and some weather data
        const hasCityName = renderedText.includes(extremeWeather.cityName)
        const hasTemperature = renderedText.includes(
          Math.round(extremeWeather.weather.temperature).toString()
        )

        return hasCityName && hasTemperature
      }),
      { numRuns: 100 }
    )
  })

  it('Property 3: Weather condition icons are consistently displayed', () => {
    fc.assert(
      fc.property(weatherConditionArb, weatherRecordArb, (condition, baseRecord) => {
        const weatherRecord = {
          ...baseRecord,
          weather: {
            ...baseRecord.weather,
            condition: condition,
          },
        }

        const { container } = render(<WeatherCard weather={weatherRecord} />)

        // Should contain weather condition text and appropriate visual indicators
        const renderedText = container.textContent || ''
        const hasConditionText = renderedText.toLowerCase().includes(condition.toLowerCase())

        // Check that the component renders without errors
        const hasBasicStructure = container.querySelector('.card') !== null

        return hasConditionText && hasBasicStructure
      }),
      { numRuns: 100 }
    )
  })
})
