import { useState, useEffect } from 'react'

interface BreakpointState {
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
  screenWidth: number
}

export const useResponsive = (): BreakpointState => {
  const [state, setState] = useState<BreakpointState>({
    isMobile: false,
    isTablet: false,
    isDesktop: false,
    screenWidth: 0,
  })

  useEffect(() => {
    const updateState = () => {
      const width = window.innerWidth
      setState({
        isMobile: width < 768,
        isTablet: width >= 768 && width < 1024,
        isDesktop: width >= 1024,
        screenWidth: width,
      })
    }

    // Initial check
    updateState()

    // Add event listener
    window.addEventListener('resize', updateState)

    // Cleanup
    return () => window.removeEventListener('resize', updateState)
  }, [])

  return state
}
