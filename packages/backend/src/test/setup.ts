// Test setup file for backend
import { beforeAll, afterAll } from 'vitest'

beforeAll(() => {
  // Setup test environment
  process.env.NODE_ENV = 'test'
})

afterAll(() => {
  // Cleanup after tests
})
