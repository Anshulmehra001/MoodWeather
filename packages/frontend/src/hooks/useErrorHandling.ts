import { useState, useCallback, useEffect } from 'react'

export interface ErrorInfo {
  id: string
  message: string
  type: 'network' | 'validation' | 'server' | 'client' | 'unknown'
  timestamp: Date
  context?: Record<string, any>
  stack?: string
  recovered: boolean
}

export interface ErrorHandlingOptions {
  enableRetry?: boolean
  maxRetries?: number
  retryDelay?: number
  enableLogging?: boolean
  enableRecovery?: boolean
}

interface UseErrorHandlingReturn {
  errors: ErrorInfo[]
  currentError: ErrorInfo | null
  hasErrors: boolean
  isRetrying: boolean
  addError: (error: Error | string, context?: Record<string, any>) => string
  removeError: (errorId: string) => void
  clearErrors: () => void
  retryLastOperation: () => Promise<void>
  markErrorRecovered: (errorId: string) => void
  getErrorsByType: (type: ErrorInfo['type']) => ErrorInfo[]
}

export function useErrorHandling(options: ErrorHandlingOptions = {}): UseErrorHandlingReturn {
  const {
    enableRetry = true,
    maxRetries = 3,
    retryDelay = 1000,
    enableLogging = true,
    enableRecovery = true,
  } = options

  const [errors, setErrors] = useState<ErrorInfo[]>([])
  const [isRetrying, setIsRetrying] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [lastOperation, setLastOperation] = useState<(() => Promise<void>) | null>(null)

  const currentError = errors.length > 0 ? errors[errors.length - 1] : null
  const hasErrors = errors.length > 0

  // Classify error type based on error message and properties
  const classifyError = useCallback((error: Error | string): ErrorInfo['type'] => {
    const message = typeof error === 'string' ? error : error.message

    if (
      message.includes('fetch') ||
      message.includes('network') ||
      message.includes('NetworkError')
    ) {
      return 'network'
    }
    if (
      message.includes('validation') ||
      message.includes('invalid') ||
      message.includes('required')
    ) {
      return 'validation'
    }
    if (
      message.includes('500') ||
      message.includes('502') ||
      message.includes('503') ||
      message.includes('server')
    ) {
      return 'server'
    }
    if (
      message.includes('400') ||
      message.includes('401') ||
      message.includes('403') ||
      message.includes('404')
    ) {
      return 'client'
    }

    return 'unknown'
  }, [])

  // Add error to the list
  const addError = useCallback(
    (error: Error | string, context?: Record<string, any>): string => {
      const errorId = `error_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`
      const message = typeof error === 'string' ? error : error.message
      const stack = typeof error === 'string' ? undefined : error.stack
      const type = classifyError(error)

      const errorInfo: ErrorInfo = {
        id: errorId,
        message,
        type,
        timestamp: new Date(),
        context,
        stack,
        recovered: false,
      }

      setErrors((prev) => [...prev, errorInfo])

      // Log error if enabled
      if (enableLogging) {
        console.error('Error recorded:', errorInfo)

        // Send to error monitoring service if available
        if (typeof window !== 'undefined' && (window as any).errorMonitor) {
          ;(window as any).errorMonitor.recordError(errorInfo)
        }
      }

      return errorId
    },
    [classifyError, enableLogging]
  )

  // Remove specific error
  const removeError = useCallback((errorId: string) => {
    setErrors((prev) => prev.filter((error) => error.id !== errorId))
  }, [])

  // Clear all errors
  const clearErrors = useCallback(() => {
    setErrors([])
    setRetryCount(0)
  }, [])

  // Mark error as recovered
  const markErrorRecovered = useCallback((errorId: string) => {
    setErrors((prev) =>
      prev.map((error) => (error.id === errorId ? { ...error, recovered: true } : error))
    )
  }, [])

  // Retry last operation
  const retryLastOperation = useCallback(async () => {
    if (!enableRetry || !lastOperation || retryCount >= maxRetries) {
      return
    }

    setIsRetrying(true)

    try {
      // Wait for retry delay with exponential backoff
      const delay = retryDelay * Math.pow(2, retryCount)
      await new Promise((resolve) => setTimeout(resolve, delay))

      await lastOperation()

      // If successful, clear errors and reset retry count
      clearErrors()
      setLastOperation(null)
    } catch (error) {
      // Add new error and increment retry count
      addError(error as Error, { retryAttempt: retryCount + 1 })
      setRetryCount((prev) => prev + 1)
    } finally {
      setIsRetrying(false)
    }
  }, [enableRetry, lastOperation, retryCount, maxRetries, retryDelay, clearErrors, addError])

  // Get errors by type
  const getErrorsByType = useCallback(
    (type: ErrorInfo['type']) => {
      return errors.filter((error) => error.type === type)
    },
    [errors]
  )

  // Set up operation tracking for retry functionality
  const trackOperation = useCallback((operation: () => Promise<void>) => {
    setLastOperation(() => operation)
    setRetryCount(0)
  }, [])

  // Auto-recovery for certain error types
  useEffect(() => {
    if (!enableRecovery || !currentError) return

    const recoveryStrategies: Record<ErrorInfo['type'], () => void> = {
      network: () => {
        // For network errors, try to recover after a delay
        setTimeout(() => {
          if (navigator.onLine) {
            markErrorRecovered(currentError.id)
          }
        }, 5000)
      },
      validation: () => {
        // Validation errors usually require user action, no auto-recovery
      },
      server: () => {
        // For server errors, try to recover after a longer delay
        setTimeout(() => {
          markErrorRecovered(currentError.id)
        }, 10000)
      },
      client: () => {
        // Client errors usually require user action or page refresh
      },
      unknown: () => {
        // Unknown errors, try generic recovery
        setTimeout(() => {
          markErrorRecovered(currentError.id)
        }, 15000)
      },
    }

    const strategy = recoveryStrategies[currentError.type]
    if (strategy) {
      strategy()
    }
  }, [currentError, enableRecovery, markErrorRecovered])

  // Clean up old errors periodically
  useEffect(() => {
    const cleanup = setInterval(
      () => {
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
        setErrors((prev) =>
          prev.filter((error) => error.timestamp > oneHourAgo || !error.recovered)
        )
      },
      5 * 60 * 1000
    ) // Clean up every 5 minutes

    return () => clearInterval(cleanup)
  }, [])

  return {
    errors,
    currentError,
    hasErrors,
    isRetrying,
    addError,
    removeError,
    clearErrors,
    retryLastOperation,
    markErrorRecovered,
    getErrorsByType,
  }
}
