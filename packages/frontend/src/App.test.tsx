import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('renders the main heading', () => {
    render(<App />)
    expect(screen.getByText('MoodWeather Dashboard')).toBeInTheDocument()
  })

  it('renders the subtitle', () => {
    render(<App />)
    expect(screen.getByText('Discover How Weather Shapes Music')).toBeInTheDocument()
  })

  it('renders all three feature cards', () => {
    render(<App />)
    expect(screen.getByText('Weather Data')).toBeInTheDocument()
    expect(screen.getByText('Music Trends')).toBeInTheDocument()
    // Use getAllByText since "Correlations" appears in both navigation and card
    expect(screen.getAllByText('Correlations')).toHaveLength(2)
  })
})
