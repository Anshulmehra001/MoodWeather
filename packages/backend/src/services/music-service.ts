import axios, { AxiosInstance } from 'axios'
import { MusicRecord, Track, GenreStats, MusicData } from '../../../shared/src/types/music.js'
import { MusicRecordSchema } from '../../../shared/src/schemas/validation.js'
import { logger } from '../utils/logger.js'
import { CircuitBreaker, CircuitBreakerRegistry } from '../utils/circuit-breaker.js'
import { OfflineCache } from './offline-cache.js'

interface SpotifyAuthResponse {
  access_token: string
  token_type: string
  expires_in: number
}

interface SpotifyTrack {
  id: string
  name: string
  artists: Array<{ name: string }>
  popularity: number
  external_ids?: { isrc?: string }
}

interface SpotifyAudioFeatures {
  id: string
  valence: number
  energy: number
  danceability: number
  acousticness: number
  tempo: number
}

interface SpotifyPlaylistTrack {
  track: SpotifyTrack
}

export class MusicService {
  private client: AxiosInstance
  private accessToken: string | null = null
  private tokenExpiry: Date | null = null
  private cache = new Map<string, { data: MusicData; timestamp: Date }>()
  private readonly CACHE_DURATION = 30 * 60 * 1000 // 30 minutes
  private readonly RATE_LIMIT_DELAY = 100 // 100ms between requests
  private circuitBreaker: CircuitBreaker
  private offlineCache: OfflineCache

  // Genre mapping for categorization
  private readonly GENRE_KEYWORDS = {
    pop: ['pop', 'mainstream', 'chart'],
    rock: ['rock', 'metal', 'punk', 'alternative'],
    'hip-hop': ['hip hop', 'rap', 'trap', 'drill'],
    electronic: ['electronic', 'edm', 'house', 'techno', 'dubstep'],
    'r&b': ['r&b', 'soul', 'funk'],
    country: ['country', 'folk', 'americana'],
    jazz: ['jazz', 'blues', 'swing'],
    classical: ['classical', 'orchestral', 'symphony'],
    latin: ['latin', 'reggaeton', 'salsa', 'bachata'],
    indie: ['indie', 'alternative', 'underground'],
  }

  constructor(redisUrl?: string) {
    this.client = axios.create({
      baseURL: 'https://api.spotify.com/v1',
      timeout: 10000,
    })

    // Add request interceptor for rate limiting
    this.client.interceptors.request.use(async (config) => {
      await this.delay(this.RATE_LIMIT_DELAY)
      return config
    })

    // Initialize circuit breaker
    this.circuitBreaker = CircuitBreakerRegistry.getInstance().register('spotify-api', {
      failureThreshold: 5,
      recoveryTimeout: 60000, // 1 minute
      monitoringPeriod: 30000, // 30 seconds
      expectedErrors: ['ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT', 'TokenExpiredError'],
    })

    // Initialize offline cache
    this.offlineCache = new OfflineCache({
      redisUrl,
      defaultTtl: 1800, // 30 minutes
      maxMemoryEntries: 1000,
      enablePersistence: true,
    })
  }

  private async delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  private async authenticate(): Promise<void> {
    const clientId = process.env.SPOTIFY_CLIENT_ID
    const clientSecret = process.env.SPOTIFY_CLIENT_SECRET

    if (!clientId || !clientSecret) {
      throw new Error('Spotify credentials not configured')
    }

    // Check if token is still valid
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return
    }

    try {
      const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')

      const response = await axios.post<SpotifyAuthResponse>(
        'https://accounts.spotify.com/api/token',
        'grant_type=client_credentials',
        {
          headers: {
            Authorization: `Basic ${credentials}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      )

      this.accessToken = response.data.access_token
      this.tokenExpiry = new Date(Date.now() + (response.data.expires_in - 60) * 1000) // Refresh 1 minute early

      // Set default authorization header
      this.client.defaults.headers.common['Authorization'] = `Bearer ${this.accessToken}`

      logger.info('Spotify authentication successful')
    } catch (error) {
      logger.error('Spotify authentication failed:', error)
      throw new Error('Failed to authenticate with Spotify API')
    }
  }

  private categorizeGenre(trackName: string, artistName: string): string {
    const searchText = `${trackName} ${artistName}`.toLowerCase()

    for (const [genre, keywords] of Object.entries(this.GENRE_KEYWORDS)) {
      if (keywords.some((keyword) => searchText.includes(keyword))) {
        return genre
      }
    }

    return 'other'
  }

  private calculateMoodScore(audioFeatures: SpotifyAudioFeatures): number {
    // Weighted combination of audio features to create mood score
    // Higher valence and energy = higher mood score
    // Higher acousticness and lower tempo can indicate calmer/sadder music
    const happiness = audioFeatures.valence * 0.6
    const energy = audioFeatures.energy * 0.3
    const calmness = (1 - audioFeatures.acousticness) * 0.1

    return Math.max(0, Math.min(1, happiness + energy + calmness))
  }

  private calculateAggregatedMood(tracks: Track[]): {
    happiness: number
    energy: number
    calmness: number
  } {
    if (tracks.length === 0) {
      return { happiness: 0.5, energy: 0.5, calmness: 0.5 }
    }

    const totals = tracks.reduce(
      (acc, track) => ({
        happiness: acc.happiness + track.audioFeatures.valence,
        energy: acc.energy + track.audioFeatures.energy,
        calmness: acc.calmness + track.audioFeatures.acousticness,
      }),
      { happiness: 0, energy: 0, calmness: 0 }
    )

    return {
      happiness: totals.happiness / tracks.length,
      energy: totals.energy / tracks.length,
      calmness: totals.calmness / tracks.length,
    }
  }

  private calculateGenreDistribution(tracks: Track[]): GenreStats[] {
    const genreCounts = new Map<string, number>()

    tracks.forEach((track) => {
      const count = genreCounts.get(track.genre) || 0
      genreCounts.set(track.genre, count + 1)
    })

    const total = tracks.length
    return Array.from(genreCounts.entries())
      .map(([genre, count]) => ({
        genre,
        count,
        percentage: (count / total) * 100,
      }))
      .sort((a, b) => b.count - a.count)
  }

  async fetchMusicTrendsByRegion(region: string): Promise<MusicData> {
    const cacheKey = `music_${region}`
    const cached = this.cache.get(cacheKey)

    if (cached && Date.now() - cached.timestamp.getTime() < this.CACHE_DURATION) {
      logger.info(`Returning cached music data for region: ${region}`)
      return cached.data
    }

    try {
      return await this.circuitBreaker.execute(async () => {
        await this.authenticate()

        // Get regional top tracks playlist (using Global Top 50 as fallback)
        const playlistId = this.getRegionalPlaylistId(region)

        const playlistResponse = await this.client.get<{
          tracks: { items: SpotifyPlaylistTrack[] }
        }>(`/playlists/${playlistId}/tracks?limit=50`)

        const spotifyTracks = playlistResponse.data.tracks.items
          .map((item) => item.track)
          .filter((track) => track && track.id)

        if (spotifyTracks.length === 0) {
          throw new Error(`No tracks found for region: ${region}`)
        }

        // Get audio features for all tracks
        const trackIds = spotifyTracks.map((track) => track.id).join(',')
        const audioFeaturesResponse = await this.client.get<{
          audio_features: SpotifyAudioFeatures[]
        }>(`/audio-features?ids=${trackIds}`)

        // Combine track data with audio features
        const tracks: Track[] = spotifyTracks
          .map((spotifyTrack, index) => {
            const audioFeatures = audioFeaturesResponse.data.audio_features[index]
            if (!audioFeatures) return null

            return {
              trackId: spotifyTrack.id,
              name: spotifyTrack.name,
              artist: spotifyTrack.artists[0]?.name || 'Unknown Artist',
              genre: this.categorizeGenre(spotifyTrack.name, spotifyTrack.artists[0]?.name || ''),
              audioFeatures: {
                valence: audioFeatures.valence,
                energy: audioFeatures.energy,
                danceability: audioFeatures.danceability,
                acousticness: audioFeatures.acousticness,
                tempo: audioFeatures.tempo,
              },
              popularity: spotifyTrack.popularity,
            }
          })
          .filter((track): track is Track => track !== null)

        const genreDistribution = this.calculateGenreDistribution(tracks)
        const aggregatedMood = this.calculateAggregatedMood(tracks)
        const averageMoodScore =
          tracks.reduce((sum, track) => sum + this.calculateMoodScore(track.audioFeatures), 0) /
          tracks.length

        const musicData: MusicData = {
          region,
          topTracks: tracks,
          genreDistribution,
          averageMoodScore,
          listeningVolume: tracks.reduce((sum, track) => sum + track.popularity, 0) / tracks.length,
          timestamp: new Date(),
        }

        // Cache the result in both caches
        this.cache.set(cacheKey, { data: musicData, timestamp: new Date() })
        const musicRecord = await this.createMusicRecordFromData(musicData)
        await this.offlineCache.cacheMusicData(region, [musicRecord])

        logger.info(`Fetched music data for region: ${region}, tracks: ${tracks.length}`)
        return musicData
      })
    } catch (error) {
      logger.error(`Failed to fetch music data for region ${region}:`, error)

      // Try offline cache first
      const offlineCached = await this.offlineCache.getCachedMusicData(region)
      if (offlineCached && offlineCached.length > 0) {
        logger.info(`Returning offline cached music data for region: ${region}`)
        return this.convertMusicRecordToData(offlineCached[0])
      }

      // Return in-memory cached data if available, even if expired
      if (cached) {
        logger.warn(`Returning expired in-memory cached data for region: ${region}`)
        return cached.data
      }

      throw new Error(`Failed to fetch music data for region: ${region}`)
    }
  }

  private getRegionalPlaylistId(region: string): string {
    // Spotify playlist IDs for different regions (Top 50 playlists)
    const regionalPlaylists: Record<string, string> = {
      global: '37i9dQZEVXbMDoHDwVN2tF',
      us: '37i9dQZEVXbLRQDuF5jeBp',
      uk: '37i9dQZEVXbLnolsZ8PSNw',
      de: '37i9dQZEVXbJiZcmkrIHGU',
      fr: '37i9dQZEVXbIPWwFssbupI',
      es: '37i9dQZEVXbNFJfN1Vw8d9',
      it: '37i9dQZEVXbIQnj7RRhdSX',
      br: '37i9dQZEVXbMXbN3EUUhlg',
      mx: '37i9dQZEVXbO3qyFxbkOE1',
      ca: '37i9dQZEVXbKj23U1GF4IR',
      au: '37i9dQZEVXbJPcfkRz0wJ0',
      jp: '37i9dQZEVXbKXQ4mDTEBXq',
      kr: '37i9dQZEVXbNxXF4SkHj9F',
      in: '37i9dQZEVXbLZ52XmnySJg',
    }

    return regionalPlaylists[region.toLowerCase()] || regionalPlaylists['global']
  }

  async createMusicRecord(region: string): Promise<MusicRecord> {
    const musicData = await this.fetchMusicTrendsByRegion(region)

    const record: MusicRecord = {
      id: `music_${region}_${Date.now()}`,
      region: musicData.region,
      tracks: musicData.topTracks,
      aggregatedMood: this.calculateAggregatedMood(musicData.topTracks),
      timestamp: new Date(),
    }

    // Validate the record
    const validationResult = MusicRecordSchema.safeParse(record)
    if (!validationResult.success) {
      logger.error('Music record validation failed:', validationResult.error)
      throw new Error('Invalid music record data')
    }

    return record
  }

  clearCache(): void {
    this.cache.clear()
    logger.info('Music service cache cleared')
  }

  getCacheSize(): number {
    return this.cache.size
  }

  // Helper methods for offline cache integration
  private async createMusicRecordFromData(musicData: MusicData): Promise<MusicRecord> {
    return {
      id: `music_${musicData.region}_${Date.now()}`,
      region: musicData.region,
      tracks: musicData.topTracks,
      aggregatedMood: this.calculateAggregatedMood(musicData.topTracks),
      timestamp: musicData.timestamp,
    }
  }

  private convertMusicRecordToData(record: MusicRecord): MusicData {
    return {
      region: record.region,
      topTracks: record.tracks,
      genreDistribution: this.calculateGenreDistribution(record.tracks),
      averageMoodScore:
        record.tracks.reduce(
          (sum, track) => sum + this.calculateMoodScore(track.audioFeatures),
          0
        ) / record.tracks.length,
      listeningVolume:
        record.tracks.reduce((sum, track) => sum + track.popularity, 0) / record.tracks.length,
      timestamp: record.timestamp,
    }
  }

  // Health check method for system monitoring
  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy' | 'degraded'; message: string }> {
    try {
      await this.circuitBreaker.execute(async () => {
        await this.authenticate()

        // Test API connectivity with a simple request
        const response = await this.client.get('/me', {
          timeout: 5000,
        })
        return response.data
      })

      return {
        status: 'healthy',
        message: 'Spotify API is responding normally',
      }
    } catch (error) {
      const circuitState = this.circuitBreaker.getStats()

      if (circuitState.state === 'OPEN') {
        return {
          status: 'unhealthy',
          message: 'Spotify API circuit breaker is OPEN - service unavailable',
        }
      }

      return {
        status: 'degraded',
        message: `Spotify API experiencing issues: ${error instanceof Error ? error.message : 'Unknown error'}`,
      }
    }
  }

  async disconnect(): Promise<void> {
    await this.offlineCache.disconnect()
  }
}
