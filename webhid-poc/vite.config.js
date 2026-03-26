import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // GitHub Pages serves from /KeyboardSetter/ — must match the repo name
  base: '/KeyboardSetter/',
})
