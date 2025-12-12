import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    name: 'integration',
    include: ['**/*.integration.test.ts'],
    environment: 'node',
    testTimeout: 30000,
    hookTimeout: 10000,
    teardownTimeout: 10000,
    globals: true,
    setupFiles: ['./src/test/integration-setup.ts'],
  },
})
