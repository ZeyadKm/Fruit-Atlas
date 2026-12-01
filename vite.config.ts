import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { execSync } from 'node:child_process';

const artifact = process.env.VITE_TARGET === 'artifact';
/** Public path. GitHub Pages serves the app from /<repo>/, so CI sets VITE_BASE=/fruits-atlas/. */
const base = artifact ? './' : (process.env.VITE_BASE ?? '/');

/** "1 Dec 2026 · 493f838": shown in Me so anyone can tell which version they have. */
function buildStamp(): string {
  let sha = process.env.GITHUB_SHA?.slice(0, 7) ?? '';
  if (!sha) {
    try {
      sha = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    } catch {
      sha = 'dev';
    }
  }
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return `${date} · ${sha}`;
}

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(buildStamp()) },
  // The Artifact build is served from a sub-path with relative URLs and inlines fonts and images.
  base,
  build: artifact
    ? { outDir: 'dist-artifact', assetsInlineLimit: (file: string) => (/\.(woff2|png|svg)$/.test(file) ? true : undefined) }
    : { modulePreload: { polyfill: false, resolveDependencies: () => [] } },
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
        theme_color: '#f3eff6',
        background_color: '#f3eff6',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // The link-preview image is for chat apps, not the offline app.
        globIgnores: ['**/og-image.png'],
        navigateFallback: `${base}index.html`,
        // A new version takes over as soon as it is downloaded, even on phones still running an
        // old copy whose code would otherwise wait for a tap on "Reload". The page then reloads at
        // a safe moment (src/pwa/UpdatePrompt.tsx).
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
});
