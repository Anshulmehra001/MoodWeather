import React, { useState, useEffect } from 'react'

interface ErrorRecoveryProps {
  error: Error | null
  onRetry: () => void
  onReset?: () => void
  showDetails?: boolean
  className?: string
}

interface RetryOptions {
  maxRetries: number
  retryDelay: number
  backoffMultiplier: number
}

export function ErrorRecovery({
  error,
  onRetry,
  onReset,
  showDetails = false,
  className = '',
}: ErrorRecoveryProps) {
  const [retryCount, setRetryCount] = useState(0)
  const [isRetrying, setIsRetrying] = useState(false)
  const [showFullError, setShowFullError] = useState(false)

  const retryOptions: RetryOptions = {
    maxRetries: 3,
    retryDelay: 1000,
    backoffMultiplier: 2,
  }

  useEffect(() => {
    if (!error) {
      setRetryCount(0)
      setIsRetrying(false)
    }
  }, [error])

  const handleRetry = async () => {
    if (retryCount >= retryOptions.maxRetries) {
      return
    }

    setIsRetrying(true)

    // Calculate delay with exponential backoff
    const delay = retryOptions.retryDelay * Math.pow(retryOptions.backoffMultiplier, retryCount)

    setTimeout(() => {
      setRetryCount((prev) => prev + 1)
      onRetry()
      setIsRetrying(false)
    }, delay)
  }

  const handleReset = () => {
    setRetryCount(0)
    setIsRetrying(false)
    setShowFullError(false)
    onReset?.()
  }

  const getErrorType = (error: Error): string => {
    if (error.message.includes('fetch')) return 'Network Error'
    if (error.message.includes('timeout')) return 'Timeout Error'
    if (error.message.includes('401') || error.message.includes('403'))
      return 'Authentication Error'
    if (error.message.includes('404')) return 'Not Found Error'
    if (error.message.includes('500')) return 'Server Error'
    return 'Application Error'
  }

  const getErrorIcon = (error: Error): string => {
    if (error.message.includes('fetch') || error.message.includes('network')) return '🌐'
    if (error.message.includes('timeout')) return '⏱️'
    if (error.message.includes('401') || error.message.includes('403')) return '🔒'
    if (error.message.includes('404')) return '🔍'
    if (error.message.includes('500')) return '🔧'
    return '⚠️'
  }

  const getRecoveryMessage = (error: Error): string => {
    if (error.message.includes('fetch') || error.message.includes('network')) {
      return 'Check your internet connection and try again.'
    }
    if (error.message.includes('timeout')) {
      return 'The request took too long. Please try again.'
    }
    if (error.message.includes('401') || error.message.includes('403')) {
      return 'Authentication failed. Please refresh the page.'
    }
    if (error.message.includes('404')) {
      return 'The requested resource was not found.'
    }
    if (error.message.includes('500')) {
      return 'Server error occurred. Please try again later.'
    }
    return 'An unexpected error occurred. Please try again.'
  }

  if (!error) {
    return null
  }

  const canRetry = retryCount < retryOptions.maxRetries
  const errorType = getErrorType(error)
  const errorIcon = getErrorIcon(error)
  const recoveryMessage = getRecoveryMessage(error)

  return (
    <div className={`bg-red-50 border border-red-200 rounded-lg p-4 ${className}`}>
      <div className="flex items-start space-x-3">
        <div className="text-2xl">{errorIcon}</div>

        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-medium text-red-800 mb-1">{errorType}</h3>

          <p className="text-red-700 mb-3">{recoveryMessage}</p>

          {showDetails && (
            <div className="mb-3">
              <button
                onClick={() => setShowFullError(!showFullError)}
                className="text-sm text-red-600 hover:text-red-800 underline"
              >
                {showFullError ? 'Hide' : 'Show'} technical details
              </button>

              {showFullError && (
                <div className="mt-2 p-2 bg-red-100 rounded text-xs font-mono text-red-800 overflow-auto max-h-32">
                  <div className="font-semibold mb-1">Error Message:</div>
                  <div className="mb-2">{error.message}</div>

                  {error.stack && (
                    <>
                      <div className="font-semibold mb-1">Stack Trace:</div>
                      <pre className="whitespace-pre-wrap">{error.stack}</pre>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center space-x-2">
            {canRetry && (
              <button
                onClick={handleRetry}
                disabled={isRetrying}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isRetrying ? (
                  <span className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Retrying...</span>
                  </span>
                ) : (
                  `Retry (${retryOptions.maxRetries - retryCount} left)`
                )}
              </button>
            )}

            {onReset && (
              <button
                onClick={handleReset}
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white text-sm font-medium rounded transition-colors"
              >
                Reset
              </button>
            )}

            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded transition-colors"
            >
              Refresh Page
            </button>
          </div>

          {!canRetry && (
            <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded">
              <p className="text-sm text-yellow-800">
                <strong>Maximum retries reached.</strong> Please refresh the page or contact support
                if the problem persists.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ErrorRecovery
