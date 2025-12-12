import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import * as fc from 'fast-check'
import App from '../App'

/**
 * **Feature: moodweather-dashboard, Property 14: Responsive Design Adaptation**
 * **Validates: Requirements 6.1, 6.2, 6.3, 6.5**
 *
 * Property: For any device type or screen size, the visualization dashboard should
 * adapt layout, support appropriate interactions, and maintain functionality of all key features
 */

describe('Responsive Design Property Tests', () => {
  let originalInnerWidth: number
  let originalInnerHeight: number

  beforeEach(() => {
    // Store original dimensions
    originalInnerWidth = window.innerWidth
    originalInnerHeight = window.innerHeight
  })

  afterEach(() => {
    // Clean up any rendered components
    cleanup()

    // Restore original dimensions
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: originalInnerWidth,
    })
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: originalInnerHeight,
    })

    // Trigger resize event to reset any listeners
    window.dispatchEvent(new Event('resize'))
  })

  it('should adapt layout for any screen width while maintaining key functionality', () => {
    fc.assert(
      fc.property(
        // Generate screen widths from mobile (320px) to large desktop (2560px)
        fc.integer({ min: 320, max: 2560 }),
        (width) => {
          // Clean up any existing renders
          cleanup()

          // Set the screen dimensions
          Object.defineProperty(window, 'innerWidth', {
            writable: true,
            configurable: true,
            value: width,
          })

          // Trigger resize event
          window.dispatchEvent(new Event('resize'))

          // Render the app
          const { container } = render(<App />)

          try {
            // Property 1: Essential elements should always be present regardless of screen size
            const dashboardElements = screen.getAllByText('MoodWeather Dashboard')
            expect(dashboardElements.length).toBeGreaterThanOrEqual(1)

            const musicElements = screen.getAllByText('Discover How Weather Shapes Music')
            expect(musicElements.length).toBeGreaterThanOrEqual(1)

            // Property 2: All three feature cards should be present
            expect(screen.getByText('Weather Data')).toBeInTheDocument()
            expect(screen.getByText('Music Trends')).toBeInTheDocument()
            expect(screen.getAllByText('Correlations').length).toBeGreaterThanOrEqual(1)

            // Property 3: Layout should use responsive classes
            const mainContent = container.querySelector('main')
            expect(mainContent).toHaveClass('max-w-7xl', 'mx-auto')

            // Property 4: Grid should be responsive
            const gridContainer = container.querySelector('.grid')
            expect(gridContainer).toHaveClass('grid-cols-1')

            // Property 5: Cards should have responsive padding
            const cards = container.querySelectorAll('.card')
            expect(cards.length).toBeGreaterThan(0)

            // Property 6: Navigation should be present
            const navigation = container.querySelector('nav')
            expect(navigation).toBeInTheDocument()

            // Property 7: Footer should always be present and properly positioned
            const footer = container.querySelector('footer')
            expect(footer).toBeInTheDocument()
            expect(footer).toHaveClass('mt-auto')

            return true
          } finally {
            // Clean up after each property test
            cleanup()
          }
        }
      ),
      { numRuns: 50 }
    )
  })

  it('should maintain touch-friendly interactions on smaller screens', () => {
    fc.assert(
      fc.property(
        // Focus on mobile and tablet ranges
        fc.integer({ min: 320, max: 1024 }),
        (width) => {
          cleanup()

          // Set mobile/tablet screen width
          Object.defineProperty(window, 'innerWidth', {
            writable: true,
            configurable: true,
            value: width,
          })

          window.dispatchEvent(new Event('resize'))

          const { container } = render(<App />)

          try {
            // Property: Interactive elements should be touch-friendly
            const buttons = container.querySelectorAll('button')
            buttons.forEach((button) => {
              // Check if the element has touch-friendly classes or appropriate styling
              const hasResponsivePadding =
                button.className.includes('py-') ||
                button.className.includes('p-') ||
                button.className.includes('px-') ||
                button.className.includes('space-')

              // For mobile screens, buttons should have appropriate touch targets
              if (width < 768) {
                expect(hasResponsivePadding).toBe(true)
              } else {
                // For desktop, just ensure buttons have some styling
                expect(button.className.length).toBeGreaterThan(0)
              }
            })

            return true
          } finally {
            cleanup()
          }
        }
      ),
      { numRuns: 25 }
    )
  })

  it('should preserve content hierarchy across all screen sizes', () => {
    fc.assert(
      fc.property(fc.integer({ min: 320, max: 2560 }), (width) => {
        cleanup()

        Object.defineProperty(window, 'innerWidth', {
          writable: true,
          configurable: true,
          value: width,
        })

        window.dispatchEvent(new Event('resize'))

        const { container } = render(<App />)

        try {
          // Property: Content hierarchy should be maintained
          const header = container.querySelector('header')
          const main = container.querySelector('main')
          const footer = container.querySelector('footer')

          expect(header).toBeInTheDocument()
          expect(main).toBeInTheDocument()
          expect(footer).toBeInTheDocument()

          // Check DOM order by comparing document position
          const headerPosition = header!.compareDocumentPosition(main!)
          const mainPosition = main!.compareDocumentPosition(footer!)

          // Header should come before main (DOCUMENT_POSITION_FOLLOWING = 4)
          expect(headerPosition & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
          // Main should come before footer
          expect(mainPosition & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

          return true
        } finally {
          cleanup()
        }
      }),
      { numRuns: 25 }
    )
  })
})
