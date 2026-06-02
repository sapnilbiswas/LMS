import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: true,
    port: 3000,
    strictPort: true,
  },
  resolve: {
    alias: {
      "@mirai/shared": "/Users/harsh/project/LMS_Mirai/packages/shared/src"
    }
  },
  server: {
    allowedHosts: true
  }
})
