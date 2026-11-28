import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Served from the root of https://dariagiotina.github.io/ (repo named dariagiotina.github.io).
// If you add a custom domain later, nothing here needs to change.
export default defineConfig({
  plugins: [react()],
  base: '/',
})
