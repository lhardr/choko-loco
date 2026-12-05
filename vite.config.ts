import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/choko-loco/',
  plugins: [
    react(),
    VitePWA({
      // The manifest is a static file in public/ (public/manifest.webmanifest).
      manifest: false,
      // Registration is done by the inline script in index.html.
      injectRegister: false,
      registerType: 'autoUpdate',
      workbox: {
        // Precache the whole build, including the self-hosted fonts and icons,
        // so the designer works offline once it has been opened.
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
})
