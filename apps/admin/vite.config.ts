import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
    port: 3001,
    strictPort: true,
  },
  resolve: {
    alias: {
      "@mirai/shared": fileURLToPath(new URL('../../packages/shared/src', import.meta.url))
    }
  },
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/react-router')) return 'vendor-react';
          if (id.includes('/jszip/') || id.includes('/turndown/')) return 'vendor-tools';
          if (id.includes('/lucide-react/')) return 'vendor-icons';
        }
      }
    }
  }
})
