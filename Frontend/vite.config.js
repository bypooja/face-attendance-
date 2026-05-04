import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://34.14.210.203:5000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
