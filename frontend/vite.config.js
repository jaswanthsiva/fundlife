import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base path ensures assets load cleanly on GitHub Pages subpaths
export default defineConfig({
  base: './',
  plugins: [react()],
})
