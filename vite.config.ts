import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/LifeApp/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'LifeApp — Personal Planner',
        short_name: 'LifeApp',
        description: 'A calm, private planner for your day.',
        theme_color: '#173d32',
        background_color: '#f5f4ef',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/LifeApp/',
        scope: '/LifeApp/',
        icons: [
          { src: '/LifeApp/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
        navigateFallback: 'index.html'
      }
    })
  ]
})