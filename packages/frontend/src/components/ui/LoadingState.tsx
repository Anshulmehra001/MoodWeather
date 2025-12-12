import React from 'react'
import { LoadingSpinner } from './LoadingSpinner'
import { clsx } from 'clsx'

interface LoadingStateProps {
  loading?: boolean
  error?: string | null
  children: React.ReactNode
  loadingText?: string
  errorFallback?: React.ReactNode
  className?: string
  spinnerSize?: 'sm' | 'md' | 'lg'
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  loading = false,
  error,
  children,
  loadingText = 'Loading...',
  errorFallback,
  className,
  spinnerSize = 'md',
}) => {
  if (loading) {
    return (
      <div className={clsx('flex items-center justify-center p-8', className)}>
        <LoadingSpinner size={spinnerSize} text={loadingText} />
      </div>
    )
  }

  if (error) {
    if (errorFallback) {
      return <>{errorFallback}</>
    }

    return (
      <div className={clsx('flex items-center justify-center p-8', className)}>
        <div className="text-center">
          <div className="text-4xl mb-2">⚠️</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Something went wrong</h3>
          <p className="text-gray-600 text-sm">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
