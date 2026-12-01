import { defineConfig } from 'vite'

// Na Vercel/local o site fica na raiz ("/").
// No GitHub Pages o workflow define VITE_BASE=/ParkCloud/ (nome do repositório).
export default defineConfig({
  base: process.env.VITE_BASE || '/',
})
