import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
    proxy: {
      '/auth': {
        target: 'https://backend-fastapi-d97b775d.fastapicloud.dev',
        changeOrigin: true,
        secure: true,
      },
      '/api': {
        target: 'https://backend-fastapi-d97b775d.fastapicloud.dev',
        changeOrigin: true,
        secure: true,
      },
      '/health': {
        target: 'https://backend-fastapi-d97b775d.fastapicloud.dev',
        changeOrigin: true,
        secure: true,
      },
    },
  },
})
