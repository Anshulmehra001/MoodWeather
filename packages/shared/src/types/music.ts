export interface Track {
  trackId: string
  name: string
  artist: string
  genre: string
  audioFeatures: {
    valence: number // 0-1 (sad to happy)
    energy: number // 0-1 (calm to energetic)
    danceability: number // 0-1
    acousticness: number // 0-1
    tempo: number // BPM
  }
  popularity: number
}

export interface MusicRecord {
  id: string
  region: string
  tracks: Track[]
  aggregatedMood: {
    happiness: number
    energy: number
    calmness: number
  }
  timestamp: Date
}

export interface MusicData {
  region: string
  topTracks: Track[]
  genreDistribution: GenreStats[]
  averageMoodScore: number
  listeningVolume: number
  timestamp: Date
}

export interface GenreStats {
  genre: string
  count: number
  percentage: number
}
