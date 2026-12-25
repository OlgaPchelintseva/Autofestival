import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.DOCKER ? 'http://backend:8000' : 'http://localhost:8000',
        changeOrigin: false,
      },
      '/media': {
        target: process.env.DOCKER ? 'http://backend:8000' : 'http://localhost:8000',
        changeOrigin: false,
      },
    },
  },
})
