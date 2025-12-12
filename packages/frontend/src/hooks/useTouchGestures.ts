import { useEffect, useRef, useState } from 'react'

interface TouchGestureState {
  isPinching: boolean
  isSwipeEnabled: boolean
  scale: number
  translateX: number
  translateY: number
}

interface TouchGestureHandlers {
  onPinchStart?: () => void
  onPinchMove?: (scale: number) => void
  onPinchEnd?: () => void
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
  onSwipeUp?: () => void
  onSwipeDown?: () => void
}

export const useTouchGestures = (
  elementRef: React.RefObject<HTMLElement>,
  handlers: TouchGestureHandlers = {}
) => {
  const [gestureState, setGestureState] = useState<TouchGestureState>({
    isPinching: false,
    isSwipeEnabled: true,
    scale: 1,
    translateX: 0,
    translateY: 0,
  })

  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null)
  const initialDistanceRef = useRef<number>(0)
  const initialScaleRef = useRef<number>(1)

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    const getDistance = (touch1: Touch, touch2: Touch): number => {
      const dx = touch1.clientX - touch2.clientX
      const dy = touch1.clientY - touch2.clientY
      return Math.sqrt(dx * dx + dy * dy)
    }

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        // Single touch - prepare for swipe
        const touch = e.touches[0]
        touchStartRef.current = {
          x: touch.clientX,
          y: touch.clientY,
          time: Date.now(),
        }
      } else if (e.touches.length === 2) {
        // Two touches - prepare for pinch
        e.preventDefault()
        const distance = getDistance(e.touches[0], e.touches[1])
        initialDistanceRef.current = distance
        initialScaleRef.current = gestureState.scale

        setGestureState((prev) => ({ ...prev, isPinching: true }))
        handlers.onPinchStart?.()
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && gestureState.isPinching) {
        // Pinch gesture
        e.preventDefault()
        const distance = getDistance(e.touches[0], e.touches[1])
        const scale = (distance / initialDistanceRef.current) * initialScaleRef.current

        // Constrain scale between 0.5x and 3x
        const constrainedScale = Math.min(Math.max(scale, 0.5), 3)

        setGestureState((prev) => ({ ...prev, scale: constrainedScale }))
        handlers.onPinchMove?.(constrainedScale)
      }
    }

    const handleTouchEnd = (e: TouchEvent) => {
      if (gestureState.isPinching && e.touches.length < 2) {
        // End pinch gesture
        setGestureState((prev) => ({ ...prev, isPinching: false }))
        handlers.onPinchEnd?.()
      } else if (e.touches.length === 0 && touchStartRef.current && gestureState.isSwipeEnabled) {
        // Handle swipe gesture
        const touchEnd = e.changedTouches[0]
        const touchStart = touchStartRef.current

        const deltaX = touchEnd.clientX - touchStart.x
        const deltaY = touchEnd.clientY - touchStart.y
        const deltaTime = Date.now() - touchStart.time

        // Minimum swipe distance and maximum time for swipe detection
        const minSwipeDistance = 50
        const maxSwipeTime = 300

        if (deltaTime < maxSwipeTime) {
          const absDeltaX = Math.abs(deltaX)
          const absDeltaY = Math.abs(deltaY)

          if (absDeltaX > minSwipeDistance && absDeltaX > absDeltaY) {
            // Horizontal swipe
            if (deltaX > 0) {
              handlers.onSwipeRight?.()
            } else {
              handlers.onSwipeLeft?.()
            }
          } else if (absDeltaY > minSwipeDistance && absDeltaY > absDeltaX) {
            // Vertical swipe
            if (deltaY > 0) {
              handlers.onSwipeDown?.()
            } else {
              handlers.onSwipeUp?.()
            }
          }
        }

        touchStartRef.current = null
      }
    }

    // Add event listeners with passive: false for preventDefault to work
    element.addEventListener('touchstart', handleTouchStart, { passive: false })
    element.addEventListener('touchmove', handleTouchMove, { passive: false })
    element.addEventListener('touchend', handleTouchEnd, { passive: false })

    return () => {
      element.removeEventListener('touchstart', handleTouchStart)
      element.removeEventListener('touchmove', handleTouchMove)
      element.removeEventListener('touchend', handleTouchEnd)
    }
  }, [elementRef, handlers, gestureState.isPinching, gestureState.isSwipeEnabled])

  const resetGestures = () => {
    setGestureState({
      isPinching: false,
      isSwipeEnabled: true,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })
  }

  const setSwipeEnabled = (enabled: boolean) => {
    setGestureState((prev) => ({ ...prev, isSwipeEnabled: enabled }))
  }

  return {
    gestureState,
    resetGestures,
    setSwipeEnabled,
  }
}
