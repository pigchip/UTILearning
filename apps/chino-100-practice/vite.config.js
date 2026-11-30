import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  base: '/chino-100-practice/',
  plugins: [
    react(),
    // Precaches the whole app (fonts, audio, IME dictionary) on the first visit so it works offline right away.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        name: 'Chino 100 · Práctica',
        short_name: 'Chino 100 Práctica',
        lang: 'es',
        display: 'standalone',
        background_color: '#faf8f3',
        theme_color: '#2f6f8f',
        icons: [{ src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2,mp3,json}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // Audio URLs carry a ?v= cache-busting param; match them to the precached files.
        ignoreURLParametersMatching: [/^v$/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
  ],
})
