import { InfluxDB, Point, WriteApi, QueryApi } from '@influxdata/influxdb-client'
import {
  WeatherRecord,
  MusicRecord,
  CorrelationRecord,
  WeatherCondition,
} from '../../../shared/src/index.js'
import { logger } from '../utils/logger.js'

export interface DateRange {
  start: Date
  end: Date
}

export interface StorageConfig {
  url: string
  token: string
  org: string
  bucket: string
}

export class DataStorage {
  private influxDB: InfluxDB
  private writeApi: WriteApi
  private queryApi: QueryApi
  private bucket: string
  private org: string

  constructor(config: StorageConfig) {
    this.influxDB = new InfluxDB({ url: config.url, token: config.token })
    this.writeApi = this.influxDB.getWriteApi(config.org, config.bucket)
    this.queryApi = this.influxDB.getQueryApi(config.org)
    this.bucket = config.bucket
    this.org = config.org

    // Configure write options
    this.writeApi.useDefaultTags({ service: 'moodweather-dashboard' })
  }

  /**
   * Store weather data with proper timestamping
   */
  async storeWeatherData(weatherRecord: WeatherRecord): Promise<void> {
    try {
      const point = new Point('weather')
        .tag('cityId', weatherRecord.cityId)
        .tag('cityName', weatherRecord.cityName)
        .tag('country', weatherRecord.country)
        .tag('condition', weatherRecord.weather.condition)
        .floatField('temperature', weatherRecord.weather.temperature)
        .floatField('humidity', weatherRecord.weather.humidity)
        .floatField('pressure', weatherRecord.weather.pressure)
        .floatField('windSpeed', weatherRecord.weather.windSpeed)
        .floatField('cloudCover', weatherRecord.weather.cloudCover)
        .floatField('latitude', weatherRecord.coordinates.lat)
        .floatField('longitude', weatherRecord.coordinates.lon)
        .timestamp(weatherRecord.timestamp)

      this.writeApi.writePoint(point)
      await this.writeApi.flush()

      logger.info(`Stored weather data for ${weatherRecord.cityName}`)
    } catch (error) {
      logger.error('Error storing weather data:', error)
      throw error
    }
  }

  /**
   * Store music data with proper timestamping
   */
  async storeMusicData(musicRecord: MusicRecord): Promise<void> {
    try {
      const point = new Point('music')
        .tag('region', musicRecord.region)
        .floatField('happiness', musicRecord.aggregatedMood.happiness)
        .floatField('energy', musicRecord.aggregatedMood.energy)
        .floatField('calmness', musicRecord.aggregatedMood.calmness)
        .intField('trackCount', musicRecord.tracks.length)
        .timestamp(musicRecord.timestamp)

      // Store individual track data
      for (const track of musicRecord.tracks) {
        const trackPoint = new Point('track')
          .tag('region', musicRecord.region)
          .tag('trackId', track.trackId)
          .tag('artist', track.artist)
          .tag('genre', track.genre)
          .stringField('name', track.name)
          .floatField('valence', track.audioFeatures.valence)
          .floatField('energy', track.audioFeatures.energy)
          .floatField('danceability', track.audioFeatures.danceability)
          .floatField('acousticness', track.audioFeatures.acousticness)
          .floatField('tempo', track.audioFeatures.tempo)
          .intField('popularity', track.popularity)
          .timestamp(musicRecord.timestamp)

        this.writeApi.writePoint(trackPoint)
      }

      await this.writeApi.flush()
      logger.info(`Stored music data for ${musicRecord.region}`)
    } catch (error) {
      logger.error('Error storing music data:', error)
      throw error
    }
  }

  /**
   * Store correlation data with proper timestamping
   */
  async storeCorrelationData(correlationRecord: CorrelationRecord): Promise<void> {
    try {
      const point = new Point('correlation')
        .tag('cityId', correlationRecord.cityId)
        .tag('weatherCondition', correlationRecord.weatherCondition)
        .floatField('musicMoodScore', correlationRecord.musicMoodScore)
        .floatField('correlationStrength', correlationRecord.correlationStrength)
        .floatField('statisticalSignificance', correlationRecord.statisticalSignificance)
        .intField('sampleSize', correlationRecord.sampleSize)
        .stringField('insights', JSON.stringify(correlationRecord.insights))
        .timestamp(correlationRecord.timeWindow.end)

      this.writeApi.writePoint(point)
      await this.writeApi.flush()

      logger.info(`Stored correlation data for ${correlationRecord.cityId}`)
    } catch (error) {
      logger.error('Error storing correlation data:', error)
      throw error
    }
  }

  /**
   * Query historical weather data with date range filtering
   */
  async getHistoricalWeatherData(cityId: string, dateRange: DateRange): Promise<WeatherRecord[]> {
    try {
      const query = `
        from(bucket: "${this.bucket}")
          |> range(start: ${dateRange.start.toISOString()}, stop: ${dateRange.end.toISOString()})
          |> filter(fn: (r) => r._measurement == "weather")
          |> filter(fn: (r) => r.cityId == "${cityId}")
          |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
      `

      const results: WeatherRecord[] = []

      return new Promise((resolve, reject) => {
        this.queryApi.queryRows(query, {
          next: (row, tableMeta) => {
            const record = tableMeta.toObject(row) as any

            const weatherRecord: WeatherRecord = {
              id: `${record.cityId}-${record._time}`,
              cityId: record.cityId,
              cityName: record.cityName,
              country: record.country,
              coordinates: {
                lat: record.latitude,
                lon: record.longitude,
              },
              weather: {
                temperature: record.temperature,
                humidity: record.humidity,
                pressure: record.pressure,
                condition: record.condition,
                windSpeed: record.windSpeed,
                cloudCover: record.cloudCover,
              },
              timestamp: new Date(record._time),
            }

            results.push(weatherRecord)
          },
          error: (error) => {
            logger.error('Error querying historical weather data:', error)
            reject(error)
          },
          complete: () => {
            logger.info(`Retrieved ${results.length} historical weather records for ${cityId}`)
            resolve(results)
          },
        })
      })
    } catch (error) {
      logger.error('Error in getHistoricalWeatherData:', error)
      throw error
    }
  }

  /**
   * Query historical music data with date range filtering
   */
  async getHistoricalMusicData(region: string, dateRange: DateRange): Promise<MusicRecord[]> {
    try {
      const query = `
        from(bucket: "${this.bucket}")
          |> range(start: ${dateRange.start.toISOString()}, stop: ${dateRange.end.toISOString()})
          |> filter(fn: (r) => r._measurement == "music")
          |> filter(fn: (r) => r.region == "${region}")
          |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
      `

      const results: MusicRecord[] = []

      return new Promise((resolve, reject) => {
        this.queryApi.queryRows(query, {
          next: (row, tableMeta) => {
            const record = tableMeta.toObject(row) as any

            const musicRecord: MusicRecord = {
              id: `${record.region}-${record._time}`,
              region: record.region,
              tracks: [], // Tracks would need separate query
              aggregatedMood: {
                happiness: record.happiness,
                energy: record.energy,
                calmness: record.calmness,
              },
              timestamp: new Date(record._time),
            }

            results.push(musicRecord)
          },
          error: (error) => {
            logger.error('Error querying historical music data:', error)
            reject(error)
          },
          complete: () => {
            logger.info(`Retrieved ${results.length} historical music records for ${region}`)
            resolve(results)
          },
        })
      })
    } catch (error) {
      logger.error('Error in getHistoricalMusicData:', error)
      throw error
    }
  }

  /**
   * Query historical correlation data with date range filtering
   */
  async getHistoricalCorrelationData(
    cityId: string,
    dateRange: DateRange
  ): Promise<CorrelationRecord[]> {
    try {
      const query = `
        from(bucket: "${this.bucket}")
          |> range(start: ${dateRange.start.toISOString()}, stop: ${dateRange.end.toISOString()})
          |> filter(fn: (r) => r._measurement == "correlation")
          |> filter(fn: (r) => r.cityId == "${cityId}")
          |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
      `

      const results: CorrelationRecord[] = []

      return new Promise((resolve, reject) => {
        this.queryApi.queryRows(query, {
          next: (row, tableMeta) => {
            const record = tableMeta.toObject(row) as any

            const correlationRecord: CorrelationRecord = {
              id: `${record.cityId}-${record._time}`,
              cityId: record.cityId,
              weatherCondition: record.weatherCondition,
              musicMoodScore: record.musicMoodScore,
              correlationStrength: record.correlationStrength,
              statisticalSignificance: record.statisticalSignificance,
              sampleSize: record.sampleSize,
              timeWindow: {
                start: new Date(record._time),
                end: new Date(record._time),
              },
              insights: JSON.parse(record.insights || '[]'),
            }

            results.push(correlationRecord)
          },
          error: (error) => {
            logger.error('Error querying historical correlation data:', error)
            reject(error)
          },
          complete: () => {
            logger.info(`Retrieved ${results.length} historical correlation records for ${cityId}`)
            resolve(results)
          },
        })
      })
    } catch (error) {
      logger.error('Error in getHistoricalCorrelationData:', error)
      throw error
    }
  }

  /**
   * Export data in JSON format
   */
  async exportData(
    dataType: 'weather' | 'music' | 'correlation',
    dateRange: DateRange
  ): Promise<string> {
    try {
      const query = `
        from(bucket: "${this.bucket}")
          |> range(start: ${dateRange.start.toISOString()}, stop: ${dateRange.end.toISOString()})
          |> filter(fn: (r) => r._measurement == "${dataType}")
          |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
      `

      const results: any[] = []

      return new Promise((resolve, reject) => {
        this.queryApi.queryRows(query, {
          next: (row, tableMeta) => {
            const record = tableMeta.toObject(row)
            results.push(record)
          },
          error: (error) => {
            logger.error(`Error exporting ${dataType} data:`, error)
            reject(error)
          },
          complete: () => {
            const jsonData = JSON.stringify(results, null, 2)
            logger.info(`Exported ${results.length} ${dataType} records`)
            resolve(jsonData)
          },
        })
      })
    } catch (error) {
      logger.error('Error in exportData:', error)
      throw error
    }
  }

  /**
   * Implement data retention policies and cleanup
   */
  async cleanupOldData(retentionDays: number): Promise<void> {
    try {
      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays)

      const deleteQuery = `
        from(bucket: "${this.bucket}")
          |> range(start: 1970-01-01T00:00:00Z, stop: ${cutoffDate.toISOString()})
          |> drop()
      `

      // Note: InfluxDB deletion requires special permissions and setup
      // This is a placeholder for the deletion logic
      logger.info(
        `Would delete data older than ${retentionDays} days (before ${cutoffDate.toISOString()})`
      )

      // In a real implementation, you would use the InfluxDB delete API
      // or configure retention policies at the bucket level
    } catch (error) {
      logger.error('Error in cleanupOldData:', error)
      throw error
    }
  }

  /**
   * Close the connection
   */
  async close(): Promise<void> {
    try {
      await this.writeApi.close()
      logger.info('InfluxDB connection closed')
    } catch (error) {
      logger.error('Error closing InfluxDB connection:', error)
      throw error
    }
  }
}

// Factory function to create DataStorage instance
export function createDataStorage(): DataStorage {
  const config: StorageConfig = {
    url: process.env.INFLUXDB_URL || 'http://localhost:8086',
    token: process.env.INFLUXDB_TOKEN || 'development-token',
    org: process.env.INFLUXDB_ORG || 'moodweather',
    bucket: process.env.INFLUXDB_BUCKET || 'moodweather-data',
  }

  return new DataStorage(config)
}
