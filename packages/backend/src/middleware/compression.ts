import compression from 'compression'
import { Request, Response } from 'express'

// Custom compression configuration for production
export const compressionMiddleware = compression({
  // Only compress responses larger than 1KB
  threshold: 1024,

  // Compression level (1-9, 6 is default)
  level: 6,

  // Memory level (1-9, 8 is default)
  memLevel: 8,

  // Custom filter function
  filter: (req: Request, res: Response) => {
    // Don't compress if the client doesn't support it
    if (req.headers['x-no-compression']) {
      return false
    }

    // Don't compress already compressed responses
    const contentType = res.getHeader('content-type') as string
    if (
      contentType &&
      (contentType.includes('image/') ||
        contentType.includes('video/') ||
        contentType.includes('audio/') ||
        contentType.includes('application/zip') ||
        contentType.includes('application/gzip'))
    ) {
      return false
    }

    // Use compression for text-based responses
    return compression.filter(req, res)
  },
})

// Response optimization middleware
export const responseOptimization = (req: Request, res: Response, next: any) => {
  // Set cache headers for static assets
  if (req.url.match(/\.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$/)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
  }

  // Set cache headers for API responses
  if (req.url.startsWith('/api/')) {
    // Short cache for dynamic data
    res.setHeader('Cache-Control', 'public, max-age=60')

    // Add ETag for conditional requests
    res.setHeader('ETag', `"${Date.now()}"`)
  }

  // Security headers
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('X-XSS-Protection', '1; mode=block')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')

  // CORS headers for production
  if (process.env.NODE_ENV === 'production') {
    const allowedOrigins = process.env.CORS_ORIGIN?.split(',') || []
    const origin = req.headers.origin

    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin)
    }
  }

  next()
}
