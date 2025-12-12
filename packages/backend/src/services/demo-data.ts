import { WeatherRecord, WeatherCondition } from '../../../shared/src/types/weather.js'
import { MusicRecord, Track, AudioFeatures } from '../../../shared/src/types/music.js'
import { CorrelationRecord } from '../../../shared/src/types/correlation.js'

// Demo weather data for major cities
export const demoWeatherData: WeatherRecord[] = [
  {
    id: 'weather_nyc_demo',
    city: 'New York',
    country: 'US',
    latitude: 40.7128,
    longitude: -74.006,
    temperature: 22.5,
    humidity: 65,
    pressure: 1013.25,
    windSpeed: 5.2,
    windDirection: 180,
    condition: WeatherCondition.PARTLY_CLOUDY,
    visibility: 10,
    uvIndex: 6,
    timestamp: new Date().toISOString(),
  },
  {
    id: 'weather_london_demo',
    city: 'London',
    country: 'GB',
    latitude: 51.5074,
    longitude: -0.1278,
    temperature: 15.8,
    humidity: 78,
    pressure: 1008.5,
    windSpeed: 3.1,
    windDirection: 225,
    condition: WeatherCondition.RAINY,
    visibility: 8,
    uvIndex: 3,
    timestamp: new Date().toISOString(),
  },
  {
    id: 'weather_tokyo_demo',
    city: 'Tokyo',
    country: 'JP',
    latitude: 35.6762,
    longitude: 139.6503,
    temperature: 28.3,
    humidity: 72,
    pressure: 1016.8,
    windSpeed: 2.8,
    windDirection: 90,
    condition: WeatherCondition.SUNNY,
    visibility: 12,
    uvIndex: 8,
    timestamp: new Date().toISOString(),
  },
  {
    id: 'weather_sydney_demo',
    city: 'Sydney',
    country: 'AU',
    latitude: -33.8688,
    longitude: 151.2093,
    temperature: 19.7,
    humidity: 68,
    pressure: 1019.2,
    windSpeed: 4.5,
    windDirection: 135,
    condition: WeatherCondition.PARTLY_CLOUDY,
    visibility: 15,
    uvIndex: 5,
    timestamp: new Date().toISOString(),
  },
  {
    id: 'weather_mumbai_demo',
    city: 'Mumbai',
    country: 'IN',
    latitude: 19.076,
    longitude: 72.8777,
    temperature: 32.1,
    humidity: 85,
    pressure: 1005.3,
    windSpeed: 6.2,
    windDirection: 270,
    condition: WeatherCondition.THUNDERSTORM,
    visibility: 6,
    uvIndex: 9,
    timestamp: new Date().toISOString(),
  },
]

// Demo music data
export const demoMusicData: MusicRecord[] = [
  {
    id: 'music_nyc_demo',
    region: 'New York',
    country: 'US',
    timestamp: new Date().toISOString(),
    tracks: [
      {
        id: 'track_1',
        name: 'Sunny Disposition',
        artist: 'Demo Artist',
        genre: 'Pop',
        popularity: 85,
        audioFeatures: {
          danceability: 0.75,
          energy: 0.68,
          valence: 0.82,
          tempo: 128,
          acousticness: 0.15,
          instrumentalness: 0.02,
          liveness: 0.12,
          speechiness: 0.08,
        },
      },
      {
        id: 'track_2',
        name: 'Rainy Day Blues',
        artist: 'Weather Sounds',
        genre: 'Blues',
        popularity: 72,
        audioFeatures: {
          danceability: 0.45,
          energy: 0.35,
          valence: 0.28,
          tempo: 85,
          acousticness: 0.65,
          instrumentalness: 0.25,
          liveness: 0.18,
          speechiness: 0.05,
        },
      },
    ],
    totalListeningVolume: 1250000,
    averageMoodScore: 0.65,
    topGenres: ['Pop', 'Blues', 'Rock', 'Electronic', 'Jazz'],
  },
  {
    id: 'music_london_demo',
    region: 'London',
    country: 'GB',
    timestamp: new Date().toISOString(),
    tracks: [
      {
        id: 'track_3',
        name: 'London Rain',
        artist: 'British Band',
        genre: 'Alternative',
        popularity: 78,
        audioFeatures: {
          danceability: 0.55,
          energy: 0.42,
          valence: 0.38,
          tempo: 95,
          acousticness: 0.45,
          instrumentalness: 0.15,
          liveness: 0.22,
          speechiness: 0.12,
        },
      },
    ],
    totalListeningVolume: 980000,
    averageMoodScore: 0.48,
    topGenres: ['Alternative', 'Indie', 'Rock', 'Electronic', 'Folk'],
  },
]

// Demo correlation data
export const demoCorrelationData: CorrelationRecord[] = [
  {
    id: 'correlation_temp_mood_demo',
    weatherMetric: 'temperature',
    musicMetric: 'averageMoodScore',
    correlationCoefficient: 0.73,
    pValue: 0.002,
    isSignificant: true,
    sampleSize: 150,
    timeRange: {
      start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      end: new Date().toISOString(),
    },
    regions: ['New York', 'London', 'Tokyo', 'Sydney', 'Mumbai'],
    timestamp: new Date().toISOString(),
    metadata: {
      algorithm: 'pearson',
      confidence: 0.95,
      description: 'Strong positive correlation between temperature and music mood',
    },
  },
  {
    id: 'correlation_humidity_energy_demo',
    weatherMetric: 'humidity',
    musicMetric: 'energy',
    correlationCoefficient: -0.45,
    pValue: 0.018,
    isSignificant: true,
    sampleSize: 150,
    timeRange: {
      start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      end: new Date().toISOString(),
    },
    regions: ['New York', 'London', 'Tokyo', 'Sydney', 'Mumbai'],
    timestamp: new Date().toISOString(),
    metadata: {
      algorithm: 'spearman',
      confidence: 0.95,
      description: 'Moderate negative correlation between humidity and music energy',
    },
  },
]

// Generate random variations of demo data
export function generateRandomWeatherData(): WeatherRecord[] {
  return demoWeatherData.map((record) => ({
    ...record,
    id: `${record.id}_${Date.now()}`,
    temperature: record.temperature + (Math.random() - 0.5) * 10,
    humidity: Math.max(0, Math.min(100, record.humidity + (Math.random() - 0.5) * 20)),
    pressure: record.pressure + (Math.random() - 0.5) * 20,
    windSpeed: Math.max(0, record.windSpeed + (Math.random() - 0.5) * 5),
    timestamp: new Date().toISOString(),
  }))
}

export function generateRandomMusicData(): MusicRecord[] {
  return demoMusicData.map((record) => ({
    ...record,
    id: `${record.id}_${Date.now()}`,
    totalListeningVolume: Math.floor(record.totalListeningVolume * (0.8 + Math.random() * 0.4)),
    averageMoodScore: Math.max(
      0,
      Math.min(1, record.averageMoodScore + (Math.random() - 0.5) * 0.3)
    ),
    timestamp: new Date().toISOString(),
    tracks: record.tracks.map((track) => ({
      ...track,
      popularity: Math.max(0, Math.min(100, track.popularity + (Math.random() - 0.5) * 20)),
      audioFeatures: {
        ...track.audioFeatures,
        valence: Math.max(
          0,
          Math.min(1, track.audioFeatures.valence + (Math.random() - 0.5) * 0.2)
        ),
        energy: Math.max(0, Math.min(1, track.audioFeatures.energy + (Math.random() - 0.5) * 0.2)),
      },
    })),
  }))
}
