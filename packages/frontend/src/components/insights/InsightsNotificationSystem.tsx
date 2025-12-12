import React, { useState, useEffect } from 'react'
import { Button } from '../ui/Button'

interface InsightNotification {
  id: string
  title: string
  message: string
  type: 'positive' | 'negative' | 'neutral' | 'warning'
  cityId?: string
  timestamp: Date
  data: {
    insightId: string
    confidence: number
    value?: string
  }
}

interface NotificationThresholds {
  correlationStrength: number
  confidence: number
}

interface InsightsNotificationSystemProps {
  cityId?: string
  thresholds?: NotificationThresholds
  onNotificationClick?: (notification: InsightNotification) => void
  maxNotifications?: number
}

export const InsightsNotificationSystem: React.FC<InsightsNotificationSystemProps> = ({
  cityId,
  thresholds = { correlationStrength: 0.7, confidence: 0.8 },
  onNotificationClick,
  maxNotifications = 5,
}) => {
  const [notifications, setNotifications] = useState<InsightNotification[]>([])
  const [isEnabled, setIsEnabled] = useState(false)
  const [lastCheck, setLastCheck] = useState<Date | null>(null)

  const fetchNotifications = async () => {
    if (!isEnabled || !cityId) return

    try {
      const response = await fetch('/api/insights/notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cityId,
          thresholds,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to fetch notifications')
      }

      const data = await response.json()

      // Convert timestamp strings to Date objects
      const processedNotifications = data.notifications.map((notif: any) => ({
        ...notif,
        timestamp: new Date(notif.timestamp),
      }))

      // Only show new notifications (after last check)
      const newNotifications = lastCheck
        ? processedNotifications.filter((notif: InsightNotification) => notif.timestamp > lastCheck)
        : processedNotifications

      if (newNotifications.length > 0) {
        setNotifications((prev) => {
          const combined = [...newNotifications, ...prev]
          return combined.slice(0, maxNotifications)
        })

        // Show browser notification if permission granted
        if (Notification.permission === 'granted' && newNotifications.length > 0) {
          const firstNotif = newNotifications[0]
          new Notification(firstNotif.title, {
            body: firstNotif.message,
            icon: '/favicon.ico',
            tag: firstNotif.id,
          })
        }
      }

      setLastCheck(new Date())
    } catch (error) {
      console.error('Error fetching notifications:', error)
    }
  }

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission()
      return permission === 'granted'
    }
    return false
  }

  const enableNotifications = async () => {
    const hasPermission = await requestNotificationPermission()
    if (hasPermission) {
      setIsEnabled(true)
      setLastCheck(new Date())
      // Start checking for notifications every 5 minutes
      const interval = setInterval(fetchNotifications, 5 * 60 * 1000)
      return () => clearInterval(interval)
    }
  }

  const disableNotifications = () => {
    setIsEnabled(false)
    setNotifications([])
  }

  const dismissNotification = (notificationId: string) => {
    setNotifications((prev) => prev.filter((notif) => notif.id !== notificationId))
  }

  const dismissAllNotifications = () => {
    setNotifications([])
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'positive':
        return '📈'
      case 'negative':
        return '📉'
      case 'warning':
        return '⚠️'
      default:
        return 'ℹ️'
    }
  }

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'positive':
        return 'border-green-200 bg-green-50'
      case 'negative':
        return 'border-red-200 bg-red-50'
      case 'warning':
        return 'border-yellow-200 bg-yellow-50'
      default:
        return 'border-blue-200 bg-blue-50'
    }
  }

  const formatTimestamp = (timestamp: Date) => {
    const now = new Date()
    const diffMs = now.getTime() - timestamp.getTime()
    const diffMins = Math.floor(diffMs / (1000 * 60))

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`
    return timestamp.toLocaleDateString()
  }

  // Check for notifications on mount and when cityId changes
  useEffect(() => {
    if (isEnabled) {
      fetchNotifications()
    }
  }, [cityId, isEnabled])

  return (
    <div className="fixed top-4 right-4 z-50 w-80">
      {/* Control Panel */}
      <div className="mb-2">
        {!isEnabled ? (
          <Button
            onClick={enableNotifications}
            className="text-xs px-3 py-1 bg-blue-600 text-white hover:bg-blue-700"
          >
            🔔 Enable Insights Notifications
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button
              onClick={disableNotifications}
              className="text-xs px-2 py-1 bg-gray-100 text-gray-600 hover:bg-gray-200"
            >
              🔕 Disable
            </Button>
            {notifications.length > 0 && (
              <Button
                onClick={dismissAllNotifications}
                className="text-xs px-2 py-1 bg-gray-100 text-gray-600 hover:bg-gray-200"
              >
                Clear All
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Notifications */}
      <div className="space-y-2">
        {notifications.map((notification) => (
          <div
            key={notification.id}
            className={`p-3 rounded-lg border shadow-lg cursor-pointer transition-all hover:shadow-xl ${getNotificationColor(notification.type)}`}
            onClick={() => onNotificationClick?.(notification)}
          >
            <div className="flex items-start gap-2">
              <span className="text-lg">{getNotificationIcon(notification.type)}</span>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start">
                  <h4 className="font-medium text-sm text-gray-800">{notification.title}</h4>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      dismissNotification(notification.id)
                    }}
                    className="text-gray-400 hover:text-gray-600 text-xs"
                  >
                    ✕
                  </button>
                </div>
                <p className="text-xs text-gray-600 mt-1">{notification.message}</p>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-xs text-gray-500">
                    {formatTimestamp(notification.timestamp)}
                  </span>
                  {notification.data.value && (
                    <span className="text-xs font-bold text-gray-700">
                      {notification.data.value}
                    </span>
                  )}
                </div>
                {notification.cityId && (
                  <div className="text-xs text-gray-500 mt-1">📍 {notification.cityId}</div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Status Indicator */}
      {isEnabled && (
        <div className="mt-2 text-xs text-gray-500 text-center">
          🔔 Notifications enabled
          {lastCheck && <div>Last check: {formatTimestamp(lastCheck)}</div>}
        </div>
      )}
    </div>
  )
}
