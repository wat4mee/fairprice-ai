import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// Моки лежат в backend/mocks/synthetic — разрешаем читать их из корня репозитория.
// VITE_BASE: подпуть, где лежит приложение (production: /app/)
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  resolve: { alias: { '@mocks': path.resolve(__dirname, '../../backend/mocks/synthetic') } },
  server: { fs: { allow: [path.resolve(__dirname, '../..')] } },
  test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'], globals: true },
  build: { sourcemap: false, chunkSizeWarningLimit: 600 },
})
