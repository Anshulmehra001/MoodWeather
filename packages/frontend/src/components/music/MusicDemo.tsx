import React from 'react'
import { MusicRecord, Track } from '../../../../../packages/shared/src/types/music'
import { MusicCard } from './MusicCard'
import { MusicTrendChart } from './MusicTrendChart'
import { MoodScoreVisualization } from './MoodScoreVisualization'
import { GenreDistributionChart } from './GenreDistributionChart'
import { MusicGrid } from './MusicGrid'

// Mock data for demonstration
const createMockTrack = (id: number, genre: string): Track => ({
  trackId: `track-${id}`,
  name: `Track ${id}`,
  artist: `Artist ${id}`,
  genre,
  audioFeatures: {
    valence: Math.random(),
    energy: Math.random(),
    danceability: Math.random(),
    acousticness: Math.random(),
    tempo: 80 + Math.random() * 120,
  },
  popularity: Math.floor(Math.random() * 100),
})

const createMockMusicRecord = (region: string, id: number): MusicRecord => {
  const genres = ['Pop', 'Rock', 'Hip-Hop', 'Electronic', 'Jazz', 'Classical', 'Country', 'R&B']
  const tracks = Array.from({ length: 20 + Math.floor(Math.random() * 30) }, (_, i) =>
    createMockTrack(i, genres[Math.floor(Math.random() * genres.length)])
  )

  const happiness = Math.random()
  const energy = Math.random()
  const calmness = 1 - energy // Inverse relationship for demo

  return {
    id: `music-${id}`,
    region,
    tracks,
    aggregatedMood: {
      happiness,
      energy,
      calmness,
    },
    timestamp: new Date(Date.now() - Math.random() * 3600000), // Random time within last hour
  }
}

const mockMusicData: MusicRecord[] = [
  createMockMusicRecord('New York', 1),
  createMockMusicRecord('London', 2),
  createMockMusicRecord('Tokyo', 3),
  createMockMusicRecord('Sydney', 4),
  createMockMusicRecord('Berlin', 5),
  createMockMusicRecord('São Paulo', 6),
]

export const MusicDemo: React.FC = () => {
  const [selectedMusic, setSelectedMusic] = React.useState<MusicRecord>(mockMusicData[0])

  return (
    <div className="space-y-8 p-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Music Visualization Components Demo
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Interactive demonstration of music data visualization components with mock data. These
          components will display real music streaming trends and mood analysis.
        </p>
      </div>

      {/* Individual Component Demos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Music Card Demo */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Music Card Component</h2>
          <MusicCard music={selectedMusic} isSelected={true} className="max-w-sm" />
        </div>

        {/* Mood Score Visualization Demo */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Mood Score Radar Chart</h2>
          <MoodScoreVisualization musicData={selectedMusic} width={300} height={300} />
        </div>
      </div>

      {/* Genre Distribution Chart */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Genre Distribution Chart</h2>
        <div className="max-w-2xl">
          <GenreDistributionChart musicData={selectedMusic} height={400} />
        </div>
      </div>

      {/* Music Trend Chart */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Music Trend Chart</h2>
        <MusicTrendChart musicData={mockMusicData} height={400} />
      </div>

      {/* Music Grid */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Music Grid Component</h2>
        <MusicGrid
          musicData={mockMusicData}
          onMusicSelect={setSelectedMusic}
          selectedMusicId={selectedMusic.id}
          columns={3}
        />
      </div>

      {/* Interactive Features Demo */}
      <div className="bg-blue-50 p-6 rounded-lg">
        <h3 className="text-lg font-semibold text-blue-900 mb-2">Interactive Features</h3>
        <ul className="text-blue-800 space-y-1">
          <li>• Click on music cards in the grid to see detailed visualizations</li>
          <li>• Sort music data by region, happiness, energy, or timestamp</li>
          <li>• Hover over charts for detailed tooltips</li>
          <li>• Responsive design adapts to different screen sizes</li>
          <li>• Real-time data updates (when connected to backend)</li>
        </ul>
      </div>
    </div>
  )
}
