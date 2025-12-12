import { WeatherRecord, WeatherData, MusicData } from 'shared'

/**
 * Convert WeatherRecord to WeatherData format for correlation analysis
 */
export function weatherRecordToData(record: WeatherRecord): WeatherData {
  return {
    cityId: record.cityId,
    cityName: record.cityName,
    country: record.country,
    temperature: record.weather.temperature,
    humidity: record.weather.humidity,
    pressure: record.weather.pressure,
    weatherCondition: record.weather.condition,
    timestamp: record.timestamp,
  }
}

/**
 * Convert array of WeatherRecords to WeatherData array
 */
export function weatherRecordsToData(records: WeatherRecord[]): WeatherData[] {
  return records.map(weatherRecordToData)
}

/**
 * Convert MusicData map to array for correlation analysis
 */
export function musicDataMapToArray(dataMap: Record<string, MusicData>): MusicData[] {
  return Object.values(dataMap)
}

/**
 * Convert MusicData array to format expected by correlation engine
 */
export function musicRecordsToData(musicDataArray: MusicData[]): MusicData[] {
  return musicDataArray
}
