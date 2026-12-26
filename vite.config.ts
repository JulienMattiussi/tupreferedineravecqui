import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { devApi } from './server/devApi.ts'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), devApi()],
  resolve: {
    alias: {
      '@': `${import.meta.dirname}/src`,
    },
  },
  server: {
    port: 4903,
    strictPort: true,
  },
  preview: {
    port: 4903,
    strictPort: true,
  },
})
