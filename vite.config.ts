import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath } from 'node:url'
import { resolve, dirname } from 'node:path'


const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const src = (p: string) => resolve(__dirname, 'src', p)

export default defineConfig(({ mode }) => {
  const isAndroid = mode === 'android'
  return {
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      disable: isAndroid,
    registerType: 'autoUpdate',
    includeAssets: ['favicon.svg', 'pwa-192.svg', 'pwa-512.svg'],
    manifest: {
      name: 'LGS Rota',
      short_name: 'LGS Rota',
      description: '7. ve 8. sınıf öğrencileri için LGS sınav hazırlık platformu',
      theme_color: '#6366f1',
      background_color: '#0f0f1a',
      display: 'standalone',
      orientation: 'portrait-primary',
      scope: '/',
      start_url: '/',
      lang: 'tr',
      icons: [
        { src: 'pwa-192.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any' },
        { src: 'pwa-512.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'any maskable' },
      ],
      categories: ['education'],
      shortcuts: [
        { name: 'Quiz Başlat', url: '/quiz', icons: [{ src: 'pwa-192.svg', sizes: '192x192' }] },
        { name: 'LGS Sınavı', url: '/lgs-arena', icons: [{ src: 'pwa-192.svg', sizes: '192x192' }] },
      ],
    },
    workbox: {
      maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      cleanupOutdatedCaches: true,
      skipWaiting: true,
      clientsClaim: true,
      runtimeCaching: [
        {
          // Google Fonts stylesheet — network first, fallback cache
          urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
          handler: 'StaleWhileRevalidate',
          options: { cacheName: 'google-fonts-stylesheets' },
        },
        {
          // Google Fonts woff2 files — cache first (immutable)
          urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
          handler: 'CacheFirst',
          options: {
            cacheName: 'google-fonts-webfonts',
            expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
          },
        },
      ],
      navigateFallback: '/index.html',
      navigateFallbackDenylist: [/^\/api\//, /^\/assets\//, /^\/lgs-pages\//, /^\/lgs-questions\//, /^\/bank-questions\//],
    },
    devOptions: { enabled: false },
  })],
  resolve: {
    alias: {
      '@': src(''),
      '@app': src('app'),
      '@core': src('core'),
      '@components': src('components'),
      '@features': src('features'),
      '@engines': src('engines'),
      '@storage': src('storage'),
      '@hooks': src('hooks'),
      '@utils': src('utils'),
      '@styles': src('styles'),
      '@platform': src('platform'),
      '@data': src('data'),
    },
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('react-dom') || id.includes('react/')) return 'react-vendor'
          if (id.includes('react-router')) return 'router'
          if (id.includes('zustand') || id.includes('immer')) return 'state'
          if (id.includes('recharts')) return 'charts'
          if (id.includes('framer-motion')) return 'motion'
          if (id.includes('dexie')) return 'db'
          if (id.includes('lucide-react')) return 'icons'
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    exclude: ['**/node_modules/**', '**/dist/**', 'tests/e2e/**'],
  },
  }
})