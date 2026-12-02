import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// Моки лежат в backend/mocks/synthetic — разрешаем читать их из корня репозитория
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@mocks': path.resolve(__dirname, '../../backend/mocks/synthetic') } },
  server: { fs: { allow: [path.resolve(__dirname, '../..')] } },
})
