import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // TAMBAHKAN BAGIAN SERVER INI
  server: {
    allowedHosts: true, // Ini akan mengizinkan semua host, termasuk Ngrok
  },
  
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['logo.png', 'sawah.webp', 'aksa.png'],
      manifest: {
        name: 'Agro Celebes',
        short_name: 'AgroCelebes',
        description: 'Infrastruktur kliring rantai pasok dan pembiayaan input prapanen terverifikasi satelit.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#16a34a',
        background_color: '#ffffff',
        icons: [
          {
            src: '/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}'],
        maximumFileSizeToCacheInBytes: 2.5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/agrocelebes-backend\.vercel\.app\/api\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              networkTimeoutSeconds: 5,
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 7
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      }
    })
  ]
});