import { Request, Response, NextFunction } from 'express'
import { logger } from '../utils/logger.js'

export interface ApiError extends Error {
  statusCode?: number
  isOperational?: boolean
}

export class AppError extends Error implements ApiError {
  public readonly statusCode: number
  public readonly isOperational: boolean

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message)
    this.statusCode = statusCode
    this.isOperational = isOperational

    Error.captureStackTrace(this, this.constructor)
  }
}

// Async error handler wrapper
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

// Global error handling middleware
export const globalErrorHandler = (
  err: ApiError,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  let error = { ...err }
  error.message = err.message

  // Log error details
  logger.error('Error occurred:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
  })

  // Default error values
  let statusCode = error.statusCode || 500
  let message = error.message || 'Internal Server Error'

  // Handle specific error types
  if (err.name === 'ValidationError') {
    statusCode = 400
    message = 'Validation Error'
  }

  if (err.name === 'CastError') {
    statusCode = 400
    message = 'Invalid ID format'
  }

  if (err.name === 'JsonWebTokenError') {
    statusCode = 401
    message = 'Invalid token'
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401
    message = 'Token expired'
  }

  // Handle axios errors (API failures)
  if (err.message?.includes('Request failed') || err.message?.includes('Network Error')) {
    statusCode = 503
    message = 'External service unavailable'
  }

  // Handle rate limiting errors
  if (err.message?.includes('Too many requests')) {
    statusCode = 429
    message = 'Too many requests'
  }

  const response: any = {
    success: false,
    error: message,
    timestamp: new Date().toISOString(),
  }

  // Include stack trace in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack
    response.details = err.message
  }

  // Include request ID if available
  if (req.headers['x-request-id']) {
    response.requestId = req.headers['x-request-id']
  }

  res.status(statusCode).json(response)
}

// 404 handler
export const notFoundHandler = (req: Request, res: Response) => {
  const message = `Route ${req.originalUrl} not found`

  logger.warn(`404 - ${message}`, {
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
  })

  res.status(404).json({
    success: false,
    error: 'Route not found',
    message,
    timestamp: new Date().toISOString(),
  })
}

// Validation error helper
export const createValidationError = (message: string) => {
  return new AppError(message, 400)
}

// Service unavailable error helper
export const createServiceError = (service: string, originalError?: Error) => {
  const message = `${service} service is currently unavailable`
  logger.error(`Service error: ${service}`, originalError)
  return new AppError(message, 503)
}
