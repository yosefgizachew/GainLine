import adapter from '@sveltejs/adapter-static';
import tailwindcss from '@tailwindcss/vite';
import { withPwa } from '@vite-pwa/sveltekit';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    tailwindcss(),
    withPwa(
      {
        adapter: adapter({
          pages: 'build',
          assets: 'build',
          fallback: '404.html',
          precompress: false,
          strict: false,
        }),
        paths: {
          relative: true,
        },
      },
      {
        registerType: 'autoUpdate',
        manifest: {
          name: 'TrackFuel',
          short_name: 'TrackFuel',
          description: 'Adaptive nutrition, lifting, cardio, and training engine.',
          start_url: './',
          scope: './',
          display: 'standalone',
          background_color: '#09090b',
          theme_color: '#09090b',
          icons: [
            {
              src: 'icon-192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'icon-512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: 'icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        generateSW: {
          navigateFallback: 'index.html',
          globIgnores: ['**/media/exercises/**', '**/data/**'],
          runtimeCaching: [
            {
              urlPattern: /\.(?:mp4|webm|gif|png|jpg|jpeg|webp)$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'exercise-media-cache',
                expiration: { maxEntries: 250, maxAgeSeconds: 60 * 60 * 24 * 30 },
              },
            },
            {
              urlPattern: /\/data\/.*\.json$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'food-index-cache',
                expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 * 30 },
              },
            },
          ],
        },
      },
    ),
  ],
  test: {
    include: ['src/**/*.{test,spec}.{js,ts}'],
    environment: 'node',
  },
});
