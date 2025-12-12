import React, { useRef } from 'react'
import { Card } from '../ui/Card'
import { useTouchGestures } from '../../hooks/useTouchGestures'
import { useResponsive } from '../../hooks/useResponsive'

interface ChartContainerProps {
  title?: string
  subtitle?: string
  children: React.ReactNode
  loading?: boolean
  error?: string
  className?: string
  enableTouchGestures?: boolean
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
  onZoomChange?: (scale: number) => void
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  title,
  subtitle,
  children,
  loading = false,
  error,
  className,
  enableTouchGestures = true,
  onSwipeLeft,
  onSwipeRight,
  onZoomChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const { isMobile, isTablet } = useResponsive()

  const { gestureState } = useTouchGestures(containerRef, {
    onSwipeLeft,
    onSwipeRight,
    onPinchMove: onZoomChange,
  })

  const isTouchDevice = isMobile || isTablet

  return (
    <Card title={title} subtitle={subtitle} loading={loading} error={error} className={className}>
      <div
        ref={containerRef}
        className="h-64 md:h-80 w-full touch-manipulation relative"
        style={{
          transform: gestureState.scale !== 1 ? `scale(${gestureState.scale})` : undefined,
          transformOrigin: 'center',
          transition: gestureState.isPinching ? 'none' : 'transform 0.2s ease-out',
        }}
      >
        {isTouchDevice && enableTouchGestures && (
          <div className="absolute top-2 right-2 z-10 flex items-center space-x-1 text-xs text-gray-500 bg-white/80 rounded px-2 py-1">
            <span>📱</span>
            <span className="hidden sm:inline">Pinch to zoom • Swipe to navigate</span>
            <span className="sm:hidden">Touch gestures enabled</span>
          </div>
        )}
        {children}
      </div>
    </Card>
  )
}
