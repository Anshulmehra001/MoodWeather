import jwt from 'jsonwebtoken'
import { Request, Response, NextFunction } from 'express'
import { logger } from '../utils/logger.js'

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string
    role: string
  }
}

// Simple API key authentication for demo purposes
export const apiKeyAuth = (req: Request, res: Response, next: NextFunction) => {
  const apiKey = req.headers['x-api-key'] as string
  const validApiKey = process.env.API_KEY

  // If no API key is configured, allow all requests (development mode)
  if (!validApiKey) {
    logger.warn('No API_KEY configured - allowing all requests')
    return next()
  }

  if (!apiKey) {
    logger.warn(`API key missing for request to ${req.path} from IP: ${req.ip}`)
    return res.status(401).json({
      success: false,
      error: 'API key required',
      message: 'Please provide a valid API key in the X-API-Key header',
    })
  }

  if (apiKey !== validApiKey) {
    logger.warn(`Invalid API key for request to ${req.path} from IP: ${req.ip}`)
    return res.status(401).json({
      success: false,
      error: 'Invalid API key',
      message: 'The provided API key is not valid',
    })
  }

  next()
}

// JWT authentication middleware (optional, for future use)
export const jwtAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  const jwtSecret = process.env.JWT_SECRET

  if (!jwtSecret) {
    logger.warn('No JWT_SECRET configured - skipping JWT authentication')
    return next()
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required',
      message: 'Please provide a valid JWT token',
    })
  }

  try {
    const decoded = jwt.verify(token, jwtSecret) as any
    req.user = {
      id: decoded.id,
      role: decoded.role || 'user',
    }
    next()
  } catch (error) {
    logger.warn(`Invalid JWT token from IP: ${req.ip}`)
    return res.status(401).json({
      success: false,
      error: 'Invalid token',
      message: 'The provided token is not valid or has expired',
    })
  }
}

// Optional authentication - allows both authenticated and unauthenticated requests
export const optionalAuth = (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  const jwtSecret = process.env.JWT_SECRET

  if (!token || !jwtSecret) {
    return next()
  }

  try {
    const decoded = jwt.verify(token, jwtSecret) as any
    req.user = {
      id: decoded.id,
      role: decoded.role || 'user',
    }
  } catch (error) {
    // Continue without authentication
    logger.debug(`Optional auth failed for IP: ${req.ip}`)
  }

  next()
}
