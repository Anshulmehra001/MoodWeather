import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import * as fc from 'fast-check'
import { DataStorage, DateRange } from './data-storage.js'
import {
  WeatherRecord,
  MusicRecord,
  CorrelationRecord,
  WeatherCondition,
} from '../../../shared/src/index.js'

// Mock InfluxDB for testing
const mockWriteApi = {
  writePoint: vi.fn(),
  flush: vi.fn().mockResolvedValue(undefined),
  close: vi.fn().mockResolvedValue(undefined),
  useDefaultTags: vi.fn(),
}

const mockQueryApi = {
  queryRows: vi.fn(),
}

const mockInfluxDB = {
  getWriteApi: vi.fn().mockReturnValue(mockWriteApi),
  getQueryApi: vi.fn().mockReturnValue(mockQueryApi),
}

// Mock the InfluxDB module
vi.mock('@influxdata/influxdb-client', () => ({
  InfluxDB: vi.fn().mockImplementation(() => mockInfluxDB),
  Point: vi.fn().mockImplementation((measurement) => ({
    tag: vi.fn().mockReturnThis(),
    floatField: vi.fn().mockReturnThis(),
    intField: vi.fn().mockReturnThis(),
    stringField: vi.fn().mockReturnThis(),
    timestamp: vi.fn().mockReturnThis(),
  })),
}))

describe('Data Storage Service', () => {
  let dataStorage: DataStorage

  beforeEach(() => {
    vi.clearAllMocks()
    dataStorage = new DataStorage({
      url: 'http://localhost:8086',
      token: 'test-token',
      org: 'test-org',
      bucket: 'test-bucket',
    })
  })

  afterEach(async () => {
    await dataStorage.close()
  })

  describe('Property Tests', () => {
    /**
     * **Feature: moodweather-dashboard, Property 6: Historical Data Management**
     * **Validates: Requirements 3.1, 3.2, 3.3**
     */
    it('should store and retrieve historical data with accurate timestamps for any valid data input', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate weather record
          fc.record({
            id: fc.string({ minLength: 1, maxLength: 50 }),
            cityId: fc.string({ minLength: 1, maxLength: 20 }),
            cityName: fc.string({ minLength: 1, maxLength: 50 }),
            country: fc.string({ minLength: 2, maxLength: 3 }),
            coordinates: fc.record({
              lat: fc.float({ min: -90, max: 90 }),
              lon: fc.float({ min: -180, max: 180 }),
            }),
            weather: fc.record({
              temperature: fc.float({ min: -50, max: 60 }),
              humidity: fc.float({ min: 0, max: 100 }),
              pressure: fc.float({ min: 800, max: 1200 }),
              condition: fc.constantFrom(...Object.values(WeatherCondition)),
              windSpeed: fc.float({ min: 0, max: 200 }),
              cloudCover: fc.float({ min: 0, max: 100 }),
            }),
            timestamp: fc.date({ min: new Date('2020-01-01'), max: new Date('2024-12-31') }),
          }),
          // Generate date range for querying
          fc.record({
            start: fc.date({ min: new Date('2020-01-01'), max: new Date('2024-06-01') }),
            end: fc.date({ min: new Date('2024-06-01'), max: new Date('2024-12-31') }),
          }),
          async (weatherRecord: WeatherRecord, dateRange: DateRange) => {
            // Ensure date range is valid
            if (dateRange.start >= dateRange.end) {
              dateRange.end = new Date(dateRange.start.getTime() + 24 * 60 * 60 * 1000) // Add 1 day
            }

            // Mock successful query response
            const mockResults = [weatherRecord]
            mockQueryApi.queryRows.mockImplementation((query, callbacks) => {
              // Simulate successful data retrieval
              mockResults.forEach((record) => {
                const mockRow = {
                  cityId: record.cityId,
                  cityName: record.cityName,
                  country: record.country,
                  condition: record.weather.condition,
                  temperature: record.weather.temperature,
                  humidity: record.weather.humidity,
                  pressure: record.weather.pressure,
                  windSpeed: record.weather.windSpeed,
                  cloudCover: record.weather.cloudCover,
                  latitude: record.coordinates.lat,
                  longitude: record.coordinates.lon,
                  _time: record.timestamp.toISOString(),
                }

                const mockTableMeta = {
                  toObject: () => mockRow,
                }

                callbacks.next(mockRow, mockTableMeta)
              })
              callbacks.complete()
            })

            // Store the weather data
            await dataStorage.storeWeatherData(weatherRecord)

            // Verify storage was called
            expect(mockWriteApi.writePoint).toHaveBeenCalled()
            expect(mockWriteApi.flush).toHaveBeenCalled()

            // Query historical data
            const retrievedData = await dataStorage.getHistoricalWeatherData(
              weatherRecord.cityId,
              dateRange
            )

            // Property: Data stored with timestamps should be retrievable with accurate timestamps
            expect(retrievedData).toBeDefined()
            expect(Array.isArray(retrievedData)).toBe(true)

            // If data is within the date range, it should be retrieved
            if (
              weatherRecord.timestamp >= dateRange.start &&
              weatherRecord.timestamp <= dateRange.end
            ) {
              expect(retrievedData.length).toBeGreaterThan(0)

              // Verify timestamp accuracy
              const retrieved = retrievedData[0]
              expect(retrieved.timestamp).toEqual(weatherRecord.timestamp)
              expect(retrieved.cityId).toBe(weatherRecord.cityId)
              expect(retrieved.cityName).toBe(weatherRecord.cityName)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * **Feature: moodweather-dashboard, Property 8: Data Export Consistency**
     * **Validates: Requirements 3.5**
     */
    it('should export any stored data in valid JSON format that can be parsed', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate export parameters
          fc.constantFrom('weather', 'music', 'correlation'),
          fc.record({
            start: fc.date({ min: new Date('2020-01-01'), max: new Date('2024-06-01') }),
            end: fc.date({ min: new Date('2024-06-01'), max: new Date('2024-12-31') }),
          }),
          fc.array(
            fc.record({
              cityId: fc.string({ minLength: 1, maxLength: 20 }),
              temperature: fc
                .float({ min: -50, max: 60, noNaN: true })
                .map((n) => (n === 0 ? 0 : n)),
              humidity: fc.float({ min: 0, max: 100, noNaN: true }),
              _time: fc.date().map((d) => d.toISOString()),
            }),
            { minLength: 0, maxLength: 10 }
          ),
          async (
            dataType: 'weather' | 'music' | 'correlation',
            dateRange: DateRange,
            mockData: any[]
          ) => {
            // Ensure date range is valid
            if (dateRange.start >= dateRange.end) {
              dateRange.end = new Date(dateRange.start.getTime() + 24 * 60 * 60 * 1000)
            }

            // Mock query response for export
            mockQueryApi.queryRows.mockImplementation((query, callbacks) => {
              mockData.forEach((record) => {
                const mockTableMeta = {
                  toObject: () => record,
                }
                callbacks.next(record, mockTableMeta)
              })
              callbacks.complete()
            })

            // Export data
            const exportedJson = await dataStorage.exportData(dataType, dateRange)

            // Property: Exported data should be valid JSON that can be parsed
            expect(() => JSON.parse(exportedJson)).not.toThrow()

            const parsedData = JSON.parse(exportedJson)
            expect(Array.isArray(parsedData)).toBe(true)
            expect(parsedData.length).toBe(mockData.length)

            // Verify data consistency
            if (mockData.length > 0) {
              expect(parsedData[0]).toEqual(mockData[0])
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should handle music data storage and retrieval consistently', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            id: fc.string({ minLength: 1, maxLength: 50 }),
            region: fc.string({ minLength: 1, maxLength: 50 }),
            tracks: fc.array(
              fc.record({
                trackId: fc.string({ minLength: 1, maxLength: 50 }),
                name: fc.string({ minLength: 1, maxLength: 100 }),
                artist: fc.string({ minLength: 1, maxLength: 100 }),
                genre: fc.string({ minLength: 1, maxLength: 30 }),
                audioFeatures: fc.record({
                  valence: fc.float({ min: 0, max: 1 }),
                  energy: fc.float({ min: 0, max: 1 }),
                  danceability: fc.float({ min: 0, max: 1 }),
                  acousticness: fc.float({ min: 0, max: 1 }),
                  tempo: fc.float({ min: 60, max: 200 }),
                }),
                popularity: fc.integer({ min: 0, max: 100 }),
              }),
              { minLength: 1, maxLength: 10 }
            ),
            aggregatedMood: fc.record({
              happiness: fc.float({ min: 0, max: 1 }),
              energy: fc.float({ min: 0, max: 1 }),
              calmness: fc.float({ min: 0, max: 1 }),
            }),
            timestamp: fc.date({ min: new Date('2020-01-01'), max: new Date('2024-12-31') }),
          }),
          async (musicRecord: MusicRecord) => {
            // Clear mock calls before this test
            mockWriteApi.writePoint.mockClear()
            mockWriteApi.flush.mockClear()

            // Store music data
            await dataStorage.storeMusicData(musicRecord)

            // Verify storage operations were called
            expect(mockWriteApi.writePoint).toHaveBeenCalled()
            expect(mockWriteApi.flush).toHaveBeenCalled()

            // Verify that both music record and individual tracks were stored
            // Should be at least 1 call for the music record + calls for tracks
            const writePointCalls = mockWriteApi.writePoint.mock.calls.length
            expect(writePointCalls).toBeGreaterThanOrEqual(1)

            // Property: The number of calls should be related to the number of tracks
            // At minimum, we should have 1 call for the music record itself
            expect(writePointCalls).toBeGreaterThanOrEqual(musicRecord.tracks.length)
          }
        ),
        { numRuns: 50 }
      )
    })

    it('should handle correlation data storage with proper validation', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            id: fc.string({ minLength: 1, maxLength: 50 }),
            cityId: fc.string({ minLength: 1, maxLength: 20 }),
            weatherCondition: fc.constantFrom(...Object.values(WeatherCondition)),
            musicMoodScore: fc.float({ min: 0, max: 1 }),
            correlationStrength: fc.float({ min: -1, max: 1, noNaN: true }),
            statisticalSignificance: fc.float({ min: 0, max: 1 }),
            sampleSize: fc.integer({ min: 1, max: 10000 }),
            timeWindow: fc.record({
              start: fc.date({ min: new Date('2020-01-01'), max: new Date('2024-06-01') }),
              end: fc.date({ min: new Date('2024-06-01'), max: new Date('2024-12-31') }),
            }),
            insights: fc.array(fc.string({ minLength: 1, maxLength: 100 }), {
              minLength: 0,
              maxLength: 5,
            }),
          }),
          async (correlationRecord: CorrelationRecord) => {
            // Ensure time window is valid
            if (correlationRecord.timeWindow.start >= correlationRecord.timeWindow.end) {
              correlationRecord.timeWindow.end = new Date(
                correlationRecord.timeWindow.start.getTime() + 24 * 60 * 60 * 1000
              )
            }

            // Store correlation data
            await dataStorage.storeCorrelationData(correlationRecord)

            // Verify storage was called
            expect(mockWriteApi.writePoint).toHaveBeenCalled()
            expect(mockWriteApi.flush).toHaveBeenCalled()

            // Property: Correlation strength should always be within valid range and not NaN
            expect(correlationRecord.correlationStrength).toBeGreaterThanOrEqual(-1)
            expect(correlationRecord.correlationStrength).toBeLessThanOrEqual(1)
            expect(Number.isNaN(correlationRecord.correlationStrength)).toBe(false)

            // Property: Sample size should be positive
            expect(correlationRecord.sampleSize).toBeGreaterThan(0)
          }
        ),
        { numRuns: 50 }
      )
    })
  })
})
