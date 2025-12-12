import React from 'react'
import { WeatherDashboard } from '../components/weather/WeatherDashboard'

export const WeatherPage: React.FC = () => {
  return (
    <div className="container mx-auto px-4 py-8">
      <WeatherDashboard />
    </div>
  )
}
