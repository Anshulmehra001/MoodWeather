import React, { useState, useEffect } from 'react'

interface ProgressiveLoaderProps {
  isLoading: boolean
  progress?: number
  total?: number
  message?: string
  showDetails?: boolean
  className?: string
}

export const ProgressiveLoader: React.FC<ProgressiveLoaderProps> = ({
  isLoading,
  progress = 0,
  total = 100,
  message = 'Loading...',
  showDetails = true,
  className = '',
}) => {
  const [animatedProgress, setAnimatedProgress] = useState(0)

  // Animate progress changes
  useEffect(() => {
    if (isLoading) {
      const targetProgress = total > 0 ? (progress / total) * 100 : 0
      const timer = setTimeout(() => {
        setAnimatedProgress(targetProgress)
      }, 100)
      return () => clearTimeout(timer)
    } else {
      setAnimatedProgress(0)
    }
  }, [isLoading, progress, total])

  if (!isLoading) {
    return null
  }

  return (
    <div className={`bg-white rounded-lg border shadow-sm p-4 ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-900">{message}</span>
        {showDetails && total > 0 && (
          <span className="text-xs text-gray-500">
            {progress} / {total}
          </span>
        )}
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
        <div
          className="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-out"
          style={{ width: `${Math.min(100, Math.max(0, animatedProgress))}%` }}
        />
      </div>

      {/* Loading Animation */}
      <div className="flex items-center gap-2">
        <div className="flex space-x-1">
          <div
            className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"
            style={{ animationDelay: '0ms' }}
          />
          <div
            className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"
            style={{ animationDelay: '150ms' }}
          />
          <div
            className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"
            style={{ animationDelay: '300ms' }}
          />
        </div>
        <span className="text-xs text-gray-500">
          {animatedProgress < 100 ? 'Loading data progressively...' : 'Finalizing...'}
        </span>
      </div>

      {/* Connection Speed Indicator */}
      {showDetails && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>Connection:</span>
            <span
              className={`font-medium ${
                animatedProgress > 80
                  ? 'text-green-600'
                  : animatedProgress > 40
                    ? 'text-yellow-600'
                    : 'text-red-600'
              }`}
            >
              {animatedProgress > 80 ? 'Fast' : animatedProgress > 40 ? 'Moderate' : 'Slow'}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProgressiveLoader
