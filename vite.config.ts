import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const artifact = process.env.VITE_TARGET === 'artifact';

export default defineConfig({
  // The Artifact build is served from a sub-path with relative URLs and inlines fonts and images.
  base: artifact ? './' : '/',
  build: artifact
    ? { outDir: 'dist-artifact', assetsInlineLimit: (file: string) => (/\.(woff2|png|svg)$/.test(file) ? true : undefined) }
    : undefined,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      disable: artifact,
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Fruits Atlas',
        short_name: 'Fruits Atlas',
        description: 'Collect every fruit you eat. Discover the ones you haven’t tried yet.',
        theme_color: '#f7f1e6',
        background_color: '#f7f1e6',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
});
