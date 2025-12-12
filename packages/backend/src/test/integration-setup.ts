import { beforeAll, afterAll, vi } from 'vitest'

beforeAll(async () => {
  // Set test environment variables
  process.env.NODE_ENV = 'test'
  process.env.TEST_PORT = '3002'

  // Mock external dependencies for integration tests
  vi.mock('ioredis', () => ({
    default: vi.fn(() => ({
      get: vi.fn(),
      set: vi.fn(),
      del: vi.fn(),
      exists: vi.fn(),
      expire: vi.fn(),
      disconnect: vi.fn(),
    })),
  }))
})

afterAll(async () => {
  vi.clearAllMocks()
})
