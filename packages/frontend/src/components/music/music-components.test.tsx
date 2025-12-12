import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MusicCard } from './MusicCard'
import { MusicDemo } from './MusicDemo'
import { MusicRecord } from '../../../../../packages/shared/src/types/music'

// Mock music data for testing
const mockMusicRecord: MusicRecord = {
  id: 'test-music-1',
  region: 'Test City',
  tracks: [
    {
      trackId: 'track-1',
      name: 'Test Song',
      artist: 'Test Artist',
      genre: 'Pop',
      audioFeatures: {
        valence: 0.8,
        energy: 0.7,
        danceability: 0.6,
        acousticness: 0.3,
        tempo: 120,
      },
      popularity: 85,
    },
    {
      trackId: 'track-2',
      name: 'Another Song',
      artist: 'Another Artist',
      genre: 'Rock',
      audioFeatures: {
        valence: 0.6,
        energy: 0.9,
        danceability: 0.5,
        acousticness: 0.2,
        tempo: 140,
      },
      popularity: 75,
    },
  ],
  aggregatedMood: {
    happiness: 0.75,
    energy: 0.8,
    calmness: 0.4,
  },
  timestamp: new Date('2024-01-01T12:00:00Z'),
}

describe('Music Components', () => {
  it('should render MusicCard with music data', () => {
    render(<MusicCard music={mockMusicRecord} />)

    // Check if region name is displayed
    expect(screen.getByText('Test City')).toBeInTheDocument()

    // Check if track count is displayed
    expect(screen.getByText('2 tracks')).toBeInTheDocument()

    // Check if mood scores are displayed
    expect(screen.getByText('75%')).toBeInTheDocument() // Happiness
    expect(screen.getByText('80%')).toBeInTheDocument() // Energy
    expect(screen.getByText('40%')).toBeInTheDocument() // Calmness

    // Check if top track is displayed
    expect(screen.getByText('Test Song')).toBeInTheDocument()
    expect(screen.getByText('by Test Artist')).toBeInTheDocument()
  })

  it('should render MusicDemo component without errors', () => {
    render(<MusicDemo />)

    // Check if the main heading is present
    expect(screen.getByText('Music Visualization Components Demo')).toBeInTheDocument()

    // Check if component sections are present
    expect(screen.getByText('Music Card Component')).toBeInTheDocument()
    expect(screen.getByText('Mood Score Radar Chart')).toBeInTheDocument()
    expect(screen.getByText('Genre Distribution Chart')).toBeInTheDocument()
    expect(screen.getByText('Music Trend Chart')).toBeInTheDocument()
    expect(screen.getByText('Music Grid Component')).toBeInTheDocument()
  })

  it('should display correct mood icon based on happiness and energy levels', () => {
    // Test happy and energetic mood
    const happyEnergeticMusic = {
      ...mockMusicRecord,
      aggregatedMood: { happiness: 0.8, energy: 0.8, calmness: 0.2 },
    }

    const { rerender } = render(<MusicCard music={happyEnergeticMusic} />)
    expect(screen.getByText('🎉')).toBeInTheDocument()

    // Test sad and calm mood
    const sadCalmMusic = {
      ...mockMusicRecord,
      aggregatedMood: { happiness: 0.2, energy: 0.2, calmness: 0.8 },
    }

    rerender(<MusicCard music={sadCalmMusic} />)
    expect(screen.getByText('😔')).toBeInTheDocument()
  })

  it('should display genre information correctly', () => {
    render(<MusicCard music={mockMusicRecord} />)

    // Check if genres are displayed (Pop and Rock from our mock data)
    expect(screen.getByText('Pop (1)')).toBeInTheDocument()
    expect(screen.getByText('Rock (1)')).toBeInTheDocument()
  })

  it('should show listening volume indicator', () => {
    render(<MusicCard music={mockMusicRecord} />)

    // Check if listening volume is displayed (should be "Low" for 2 tracks)
    expect(screen.getByText('Low')).toBeInTheDocument()
  })
})
