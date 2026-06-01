import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@mirai/shared": "/Users/harsh/project/LMS_Mirai/packages/shared/src"
    }
  },
  server: {
    allowedHosts: true
  }
})
