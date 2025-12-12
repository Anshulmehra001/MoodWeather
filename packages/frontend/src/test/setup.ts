import '@testing-library/jest-dom'
import { beforeAll, afterAll } from 'vitest'

// Mock canvas for chart.js
HTMLCanvasElement.prototype.getContext = () => null

beforeAll(() => {
  // Setup test environment
  process.env.NODE_ENV = 'test'
})

afterAll(() => {
  // Cleanup after tests
})
