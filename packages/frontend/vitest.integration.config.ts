import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    name: 'frontend-integration',
    include: ['**/*.integration.test.{ts,tsx}'],
    environment: 'jsdom',
    testTimeout: 15000,
    hookTimeout: 10000,
    globals: true,
    setupFiles: ['./src/test/integration-setup.ts'],
  },
})
