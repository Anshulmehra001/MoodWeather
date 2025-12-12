import { WeatherRecord, WeatherData, WeatherCondition } from '../types/weather.js'
import { MusicRecord, MusicData, Track } from '../types/music.js'
import { CorrelationRecord, CorrelationResult } from '../types/correlation.js'

/**
 * Transform raw weather API response to WeatherRecord
 */
export function transformWeatherApiResponse(apiResponse: any, cityId: string): WeatherRecord {
  return {
    id: `${cityId}-${Date.now()}`,
    cityId,
    cityName: apiResponse.name,
    country: apiResponse.sys.country,
    coordinates: {
      lat: apiResponse.coord.lat,
      lon: apiResponse.coord.lon,
    },
    weather: {
      temperature: apiResponse.main.temp,
      humidity: apiResponse.main.humidity,
      pressure: apiResponse.main.pressure,
      condition: mapWeatherCondition(apiResponse.weather[0].main),
      windSpeed: apiResponse.wind?.speed || 0,
      cloudCover: apiResponse.clouds?.all || 0,
    },
    timestamp: new Date(),
  }
}

/**
 * Transform WeatherRecord to simplified WeatherData for API responses
 */
export function transformWeatherRecordToData(record: WeatherRecord): WeatherData {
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
 * Map OpenWeatherMap weather conditions to our enum
 */
export function mapWeatherCondition(apiCondition: string): WeatherCondition {
  const conditionMap: Record<string, WeatherCondition> = {
    Clear: WeatherCondition.SUNNY,
    Clouds: WeatherCondition.CLOUDY,
    Rain: WeatherCondition.RAINY,
    Drizzle: WeatherCondition.RAINY,
    Thunderstorm: WeatherCondition.STORMY,
    Snow: WeatherCondition.SNOWY,
    Mist: WeatherCondition.FOGGY,
    Fog: WeatherCondition.FOGGY,
    Haze: WeatherCondition.FOGGY,
  }

  return conditionMap[apiCondition] || WeatherCondition.CLOUDY
}

/**
 * Calculate mood score from audio features
 */
export function calculateMoodScore(audioFeatures: Track['audioFeatures']): number {
  // Weighted combination of audio features to create mood score
  // Higher valence and energy = higher mood score
  // Higher acousticness and lower tempo can indicate calmer/sadder music
  const moodScore =
    audioFeatures.valence * 0.4 +
    audioFeatures.energy * 0.3 +
    audioFeatures.danceability * 0.2 +
    (1 - audioFeatures.acousticness) * 0.1

  return Math.max(0, Math.min(1, moodScore))
}

/**
 * Calculate aggregated mood from tracks
 */
export function calculateAggregatedMood(tracks: Track[]): MusicRecord['aggregatedMood'] {
  if (tracks.length === 0) {
    return { happiness: 0, energy: 0, calmness: 0 }
  }

  const totals = tracks.reduce(
    (acc, track) => ({
      valence: acc.valence + track.audioFeatures.valence,
      energy: acc.energy + track.audioFeatures.energy,
      acousticness: acc.acousticness + track.audioFeatures.acousticness,
    }),
    { valence: 0, energy: 0, acousticness: 0 }
  )

  const count = tracks.length
  return {
    happiness: totals.valence / count,
    energy: totals.energy / count,
    calmness: totals.acousticness / count,
  }
}

/**
 * Transform Spotify API response to Track
 */
export function transformSpotifyTrack(spotifyTrack: any, audioFeatures: any): Track {
  return {
    trackId: spotifyTrack.id,
    name: spotifyTrack.name,
    artist: spotifyTrack.artists[0]?.name || 'Unknown Artist',
    genre: spotifyTrack.genres?.[0] || 'Unknown',
    audioFeatures: {
      valence: audioFeatures.valence,
      energy: audioFeatures.energy,
      danceability: audioFeatures.danceability,
      acousticness: audioFeatures.acousticness,
      tempo: audioFeatures.tempo,
    },
    popularity: spotifyTrack.popularity,
  }
}

/**
 * Normalize temperature to 0-1 range for correlation analysis
 */
export function normalizeTemperature(temperature: number): number {
  // Assuming temperature range from -40°C to 50°C
  const minTemp = -40
  const maxTemp = 50
  return Math.max(0, Math.min(1, (temperature - minTemp) / (maxTemp - minTemp)))
}

/**
 * Normalize humidity (already 0-100, convert to 0-1)
 */
export function normalizeHumidity(humidity: number): number {
  return Math.max(0, Math.min(1, humidity / 100))
}

/**
 * Normalize pressure for correlation analysis
 */
export function normalizePressure(pressure: number): number {
  // Typical pressure range: 950-1050 hPa
  const minPressure = 950
  const maxPressure = 1050
  return Math.max(0, Math.min(1, (pressure - minPressure) / (maxPressure - minPressure)))
}

/**
 * Create correlation result from correlation record
 */
export function transformCorrelationRecordToResult(record: CorrelationRecord): CorrelationResult {
  return {
    cityId: record.cityId,
    weatherPattern: record.weatherCondition,
    musicMoodScore: record.musicMoodScore,
    correlationCoefficient: record.correlationStrength,
    confidence: record.statisticalSignificance,
    sampleSize: record.sampleSize,
    timestamp: record.timeWindow.end,
  }
}

/**
 * Validate correlation coefficient range
 */
export function isValidCorrelationCoefficient(coefficient: number): boolean {
  return coefficient >= -1 && coefficient <= 1 && !isNaN(coefficient)
}

/**
 * Categorize correlation strength
 */
export function categorizeCorrelationStrength(coefficient: number): string {
  const abs = Math.abs(coefficient)
  if (abs >= 0.9) return 'Very Strong'
  if (abs >= 0.7) return 'Strong'
  if (abs >= 0.5) return 'Moderate'
  if (abs >= 0.3) return 'Weak'
  return 'Very Weak'
}

/**
 * Generate unique ID for records
 */
export function generateRecordId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}
