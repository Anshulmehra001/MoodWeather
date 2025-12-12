import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAppContext } from '../../context/AppContext'
import OfflineIndicator from '../ui/OfflineIndicator'
import SystemHealthIndicator from '../ui/SystemHealthIndicator'

interface NavItem {
  id: string
  label: string
  icon: string
  path: string
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊', path: '/' },
  { id: 'weather', label: 'Weather', icon: '🌤️', path: '/weather' },
  { id: 'music', label: 'Music', icon: '🎵', path: '/music' },
  { id: 'correlations', label: 'Correlations', icon: '🔗', path: '/correlations' },
  { id: 'insights', label: 'Insights', icon: '💡', path: '/insights' },
  { id: 'history', label: 'History', icon: '📈', path: '/history' },
]

export const Navigation: React.FC = () => {
  const location = useLocation()
  const { dispatch } = useAppContext()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const isActive = (path: string) => {
    return location.pathname === path
  }

  const getCurrentNavItem = () => {
    return navItems.find((item) => item.path === location.pathname) || navItems[0]
  }

  const handleNavClick = (itemId: string) => {
    dispatch({ type: 'SET_ACTIVE_TAB', payload: itemId })
    setIsMobileMenuOpen(false)
  }

  return (
    <nav className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center justify-between">
          <div className="flex space-x-8">
            {navItems.map((item) => (
              <Link
                key={item.id}
                to={item.path}
                onClick={() => handleNavClick(item.id)}
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${
                  isActive(item.path)
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </div>

          {/* Status indicators */}
          <div className="flex items-center space-x-4 py-4">
            <OfflineIndicator />
            <SystemHealthIndicator />
          </div>
        </div>

        {/* Mobile Navigation */}
        <div className="md:hidden">
          <div className="flex items-center justify-between py-3">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="flex items-center space-x-2 text-gray-600"
            >
              <span>☰</span>
              <span className="font-medium">Menu</span>
            </button>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{getCurrentNavItem().icon}</span>
              <span>{getCurrentNavItem().label}</span>
            </div>
            <OfflineIndicator className="text-xs" />
          </div>

          {/* Mobile status indicators */}
          <div className="flex items-center justify-center py-2 border-t border-gray-100">
            <SystemHealthIndicator className="text-xs" />
          </div>

          {isMobileMenuOpen && (
            <div className="border-t border-gray-200 py-2">
              {navItems.map((item) => (
                <Link
                  key={item.id}
                  to={item.path}
                  onClick={() => handleNavClick(item.id)}
                  className={`flex items-center space-x-3 w-full px-3 py-2 text-left rounded-md transition-colors duration-200 ${
                    isActive(item.path)
                      ? 'bg-primary-50 text-primary-600'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <span>{item.icon}</span>
                  <span className="font-medium">{item.label}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}
