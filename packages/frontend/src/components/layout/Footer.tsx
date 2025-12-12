import React from 'react'

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-gray-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <div className="flex items-center space-x-4 text-sm text-gray-600">
            <span>© 2024 MoodWeather Dashboard</span>
            <span className="hidden md:inline">•</span>
            <span className="hidden md:inline">AI for Bharat Hackathon</span>
          </div>

          <div className="flex items-center space-x-6 text-sm text-gray-600">
            <div className="flex items-center space-x-2">
              <span>Data Sources:</span>
              <span className="text-blue-600">OpenWeather</span>
              <span>•</span>
              <span className="text-green-600">Spotify</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
