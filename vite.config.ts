import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // three.js loads on its own, after the page is readable.
  build: { chunkSizeWarningLimit: 700 },
})
