import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { WeatherManager } from './weather-manager.js'

// Mock the WeatherService to avoid real API calls
vi.mock('./weather-service.js', () => ({
  WeatherService: vi.fn().mockImplementation(() => ({
    getWeatherForAllCities: vi.fn().mockResolvedValue([
      {
        id: 'test_1',
        cityId: 'nyc',
        cityName: 'New York',
        country: 'US',
        coordinates: { lat: 40.7128, lon: -74.006 },
        weather: {
          temperature: 22.5,
          humidity: 65,
          pressure: 1013.25,
          condition: 'sunny',
          windSpeed: 5.2,
          cloudCover: 20,
        },
        timestamp: new Date(),
      },
    ]),
    getWeatherForCity: vi.fn().mockResolvedValue({
      id: 'test_1',
      cityId: 'nyc',
      cityName: 'New York',
      country: 'US',
      coordinates: { lat: 40.7128, lon: -74.006 },
      weather: {
        temperature: 22.5,
        humidity: 65,
        pressure: 1013.25,
        condition: 'sunny',
        windSpeed: 5.2,
        cloudCover: 20,
      },
      timestamp: new Date(),
    }),
    getCityList: vi
      .fn()
      .mockReturnValue([
        { id: 'nyc', name: 'New York', country: 'US', lat: 40.7128, lon: -74.006 },
      ]),
    disconnect: vi.fn().mockResolvedValue(undefined),
  })),
}))

describe('Weather Integration', () => {
  let weatherManager: WeatherManager

  beforeEach(() => {
    weatherManager = new WeatherManager('test-api-key')
  })

  afterEach(async () => {
    await weatherManager.shutdown()
  })

  it('should initialize weather manager successfully', async () => {
    await expect(weatherManager.initialize()).resolves.not.toThrow()
  })

  it('should fetch weather data for all cities', async () => {
    const weatherData = await weatherManager.getCurrentWeatherData()

    expect(weatherData).toHaveLength(1)
    expect(weatherData[0]).toHaveProperty('cityId', 'nyc')
    expect(weatherData[0]).toHaveProperty('weather')
    expect(weatherData[0].weather).toHaveProperty('temperature')
    expect(weatherData[0].weather).toHaveProperty('condition')
  })

  it('should fetch weather data for specific city', async () => {
    const weatherData = await weatherManager.getWeatherForCity('nyc')

    expect(weatherData).toHaveProperty('cityId', 'nyc')
    expect(weatherData).toHaveProperty('cityName', 'New York')
    expect(weatherData.weather.temperature).toBeTypeOf('number')
  })

  it('should return city list', () => {
    const cities = weatherManager.getCityList()

    expect(cities).toHaveLength(1)
    expect(cities[0]).toHaveProperty('id', 'nyc')
    expect(cities[0]).toHaveProperty('name', 'New York')
  })

  it('should shutdown gracefully', async () => {
    await expect(weatherManager.shutdown()).resolves.not.toThrow()
  })
})
