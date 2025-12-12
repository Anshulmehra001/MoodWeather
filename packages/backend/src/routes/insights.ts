import express from 'express'
import { WeatherMusicInsightsEngine, UserPreferences } from '../services/insights-engine.js'
import { CorrelationAnalysisEngine } from '../services/correlation-engine.js'
import { logger } from '../utils/logger.js'

const router = express.Router()
const insightsEngine = new WeatherMusicInsightsEngine()
const correlationEngine = new CorrelationAnalysisEngine()

/**
 * GET /api/insights
 * Get insights for a specific city or all cities
 */
router.get('/', async (req, res) => {
  try {
    const { cityId, dateRange } = req.query

    // Parse date range if provided
    let parsedDateRange
    if (dateRange && typeof dateRange === 'string') {
      try {
        parsedDateRange = JSON.parse(dateRange)
        parsedDateRange.start = new Date(parsedDateRange.start)
        parsedDateRange.end = new Date(parsedDateRange.end)
      } catch (error) {
        return res.status(400).json({ error: 'Invalid date range format' })
      }
    }

    // Get correlation data
    const correlations = cityId
      ? await correlationEngine.getCachedCorrelations(cityId as string, parsedDateRange)
      : await correlationEngine.getCachedCorrelations('all', parsedDateRange)

    if (correlations.length === 0) {
      return res.json({
        insights: [],
        recommendations: [],
        summary: {
          totalInsights: 0,
          significantPatterns: 0,
          strongestCorrelation: 0,
          mostInfluentialWeather: 'Unknown',
          topCity: 'Unknown',
          recommendations: 0,
        },
      })
    }

    // Generate insights and recommendations
    const insights = await insightsEngine.generateInsights(correlations)
    const recommendations = await insightsEngine.generateRecommendations(insights, correlations)
    const summary = insightsEngine.getInsightsSummary(insights, recommendations)

    logger.info(
      `Generated ${insights.length} insights and ${recommendations.length} recommendations`
    )

    res.json({
      insights,
      recommendations,
      summary,
    })
  } catch (error) {
    logger.error('Error generating insights:', error)
    res.status(500).json({ error: 'Failed to generate insights' })
  }
})

/**
 * GET /api/insights/personalized
 * Get personalized insights based on user preferences
 */
router.get('/personalized', async (req, res) => {
  try {
    const { preferences, cityId, dateRange } = req.query

    if (!preferences) {
      return res.status(400).json({ error: 'User preferences are required' })
    }

    let userPreferences: UserPreferences
    try {
      userPreferences = JSON.parse(preferences as string)
    } catch (error) {
      return res.status(400).json({ error: 'Invalid preferences format' })
    }

    // Parse date range if provided
    let parsedDateRange
    if (dateRange && typeof dateRange === 'string') {
      try {
        parsedDateRange = JSON.parse(dateRange)
        parsedDateRange.start = new Date(parsedDateRange.start)
        parsedDateRange.end = new Date(parsedDateRange.end)
      } catch (error) {
        return res.status(400).json({ error: 'Invalid date range format' })
      }
    }

    // Get correlation data
    const correlations = cityId
      ? await correlationEngine.getCachedCorrelations(cityId as string, parsedDateRange)
      : await correlationEngine.getCachedCorrelations('all', parsedDateRange)

    if (correlations.length === 0) {
      return res.json({
        insights: [],
        message: 'No correlation data available for personalized insights',
      })
    }

    // Generate personalized insights
    const personalizedInsights = await insightsEngine.getPersonalizedInsights(
      correlations,
      userPreferences
    )

    logger.info(`Generated ${personalizedInsights.length} personalized insights`)

    res.json({
      insights: personalizedInsights,
      preferences: userPreferences,
    })
  } catch (error) {
    logger.error('Error generating personalized insights:', error)
    res.status(500).json({ error: 'Failed to generate personalized insights' })
  }
})

/**
 * GET /api/insights/export
 * Export insights and recommendations as JSON
 */
router.get('/export', async (req, res) => {
  try {
    const { cityId, dateRange, format = 'json' } = req.query

    // Parse date range if provided
    let parsedDateRange
    if (dateRange && typeof dateRange === 'string') {
      try {
        parsedDateRange = JSON.parse(dateRange)
        parsedDateRange.start = new Date(parsedDateRange.start)
        parsedDateRange.end = new Date(parsedDateRange.end)
      } catch (error) {
        return res.status(400).json({ error: 'Invalid date range format' })
      }
    }

    // Get correlation data
    const correlations = cityId
      ? await correlationEngine.getCachedCorrelations(cityId as string, parsedDateRange)
      : await correlationEngine.getCachedCorrelations('all', parsedDateRange)

    if (correlations.length === 0) {
      return res.status(404).json({ error: 'No data available for export' })
    }

    // Generate insights and recommendations
    const insights = await insightsEngine.generateInsights(correlations)
    const recommendations = await insightsEngine.generateRecommendations(insights, correlations)

    // Export data
    const exportData = insightsEngine.exportInsights(insights, recommendations)

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json')
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="weather-music-insights-${new Date().toISOString().split('T')[0]}.json"`
      )
      res.send(exportData)
    } else {
      res.status(400).json({ error: 'Unsupported export format' })
    }

    logger.info(
      `Exported ${insights.length} insights and ${recommendations.length} recommendations`
    )
  } catch (error) {
    logger.error('Error exporting insights:', error)
    res.status(500).json({ error: 'Failed to export insights' })
  }
})

/**
 * POST /api/insights/notification
 * Create insight-based notifications
 */
router.post('/notification', async (req, res) => {
  try {
    const { cityId, thresholds } = req.body

    if (!cityId) {
      return res.status(400).json({ error: 'City ID is required' })
    }

    // Default thresholds
    const defaultThresholds = {
      correlationStrength: 0.7,
      confidence: 0.8,
      ...thresholds,
    }

    // Get recent correlations
    const recentCorrelations = await correlationEngine.getCachedCorrelations(cityId, {
      start: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
      end: new Date(),
    })

    if (recentCorrelations.length === 0) {
      return res.json({
        notifications: [],
        message: 'No recent data available for notifications',
      })
    }

    // Generate insights
    const insights = await insightsEngine.generateInsights(recentCorrelations)

    // Filter insights that meet notification thresholds
    const notificationInsights = insights.filter(
      (insight) =>
        insight.confidence >= defaultThresholds.confidence &&
        (insight.type === 'positive' || insight.type === 'negative')
    )

    // Create notifications
    const notifications = notificationInsights.map((insight) => ({
      id: `notification-${insight.id}`,
      title: `Weather-Music Alert: ${insight.title}`,
      message: insight.description,
      type: insight.type,
      cityId: insight.cityId,
      timestamp: new Date(),
      data: {
        insightId: insight.id,
        confidence: insight.confidence,
        value: insight.value,
      },
    }))

    logger.info(`Created ${notifications.length} notifications for city ${cityId}`)

    res.json({
      notifications,
      thresholds: defaultThresholds,
      totalInsights: insights.length,
    })
  } catch (error) {
    logger.error('Error creating notifications:', error)
    res.status(500).json({ error: 'Failed to create notifications' })
  }
})

/**
 * GET /api/insights/summary
 * Get insights summary for dashboard
 */
router.get('/summary', async (req, res) => {
  try {
    const { cityId } = req.query

    // Get recent correlations (last 7 days)
    const recentCorrelations = await correlationEngine.getCachedCorrelations(
      (cityId as string) || 'all',
      {
        start: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        end: new Date(),
      }
    )

    if (recentCorrelations.length === 0) {
      return res.json({
        summary: {
          totalInsights: 0,
          significantPatterns: 0,
          strongestCorrelation: 0,
          mostInfluentialWeather: 'Unknown',
          topCity: 'Unknown',
          recommendations: 0,
        },
        trends: {
          correlationTrend: 'stable',
          significanceTrend: 'stable',
        },
      })
    }

    // Generate insights and recommendations
    const insights = await insightsEngine.generateInsights(recentCorrelations)
    const recommendations = await insightsEngine.generateRecommendations(
      insights,
      recentCorrelations
    )
    const summary = insightsEngine.getInsightsSummary(insights, recommendations)

    // Calculate trends (simplified)
    const trends = {
      correlationTrend:
        summary.strongestCorrelation > 0.7
          ? 'increasing'
          : summary.strongestCorrelation < 0.3
            ? 'decreasing'
            : 'stable',
      significanceTrend:
        summary.significantPatterns > insights.length * 0.5
          ? 'increasing'
          : summary.significantPatterns < insights.length * 0.2
            ? 'decreasing'
            : 'stable',
    }

    res.json({
      summary,
      trends,
      lastUpdated: new Date(),
    })
  } catch (error) {
    logger.error('Error generating insights summary:', error)
    res.status(500).json({ error: 'Failed to generate insights summary' })
  }
})

export default router
