import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  preview: { host: '127.0.0.1', proxy: { '/api': 'http://127.0.0.1:4000' } },
  server: {
    fs: {
      deny: [
        '.env',
        '.env.*',
        '**/.git/**',
        '**/.local/**',
        '**/tmp/**',
        '**/*.{crt,pem}',
        '**/database/**',
        '**/backend/**',
      ],
    },
    host: '127.0.0.1',
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:4000' },
  },
})
