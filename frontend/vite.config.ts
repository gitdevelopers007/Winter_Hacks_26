import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const SPA_ROUTES = [
  'dashboard',
  'monitoring',
  'zones',
  'analytics',
  'environment',
  'alerts',
  'devices',
  'reports',
  'weather',
  'mobile-preview',
  'settings',
]

function spaRouteHtmlFallback() {
  return {
    name: 'spa-route-html-fallback',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist')
      const indexHtml = path.join(distDir, 'index.html')
      if (!fs.existsSync(indexHtml)) return
      const html = fs.readFileSync(indexHtml, 'utf-8')
      fs.writeFileSync(path.join(distDir, '404.html'), html)
      for (const route of SPA_ROUTES) {
        const routeDir = path.join(distDir, route)
        fs.mkdirSync(routeDir, { recursive: true })
        fs.writeFileSync(path.join(routeDir, 'index.html'), html)
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), spaRouteHtmlFallback()],
  server: { port: 5174, proxy: { '/api': 'http://127.0.0.1:8770' } },
})
