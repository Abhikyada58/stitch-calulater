import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { globPatterns: ['**/*.{html,js,css,png,ttf,webmanifest}'] },
      manifest: {
        id: '/',
        name: 'Stitch Cost Calculator',
        short_name: 'Stitch Calc',
        description: 'Offline embroidery costing for SADI and SUAT.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#101e35',
        background_color: '#f1f5fa',
        icons: [
          { src: '/icons/stitch-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/stitch-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/stitch-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
