import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'logo.png'], // public folder में मौजूद अपने logo का नाम लिखें
      manifest: {
        name: 'NexaVault Logistics TMS',
        short_name: 'NexaVault',
        description: 'NexaVault Logistics Operations & TMS Portal',
        theme_color: '#0f172a',
        background_color: '#ffffff',
        display: 'standalone', // इससे मोबाइल में browser की address bar हट जाएगी और यह असली ऐप जैसा दिखेगा
        start_url: '/',
        icons: [
          {
            src: '/logo.png', // सुनिश्चित करें कि public/logo.png मौजूद हो (कम से कम 192x192 या 512x512)
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/logo.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
    }),
  ],
});