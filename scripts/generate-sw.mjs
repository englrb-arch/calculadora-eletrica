// Generates dist/sw.js, the service worker that lets the web app open without internet. It caches
// the app's files on the first visit; the user's data already lives on the device. Run after
// `expo export` and add-pwa-tags.mjs, so the cached index.html is the final one.
import path from 'node:path';

import { generateSW } from 'workbox-build';

const dist = path.resolve(import.meta.dirname, '../dist');

const { count, size, warnings } = await generateSW({
  globDirectory: dist,
  globPatterns: [
    'index.html',
    'manifest.webmanifest',
    'favicon.ico',
    'icons/*.png',
    '_expo/static/**/*.{js,css}',
    // Only the icon font the app uses; @expo/vector-icons ships dozens.
    'assets/**/MaterialCommunityIcons.*.ttf',
    // Navigation icons (e.g. the back arrow on recharge and expense screens).
    'assets/**/react-navigation/elements/*.png',
  ],
  // Workbox skips node_modules by default, but Expo exports package assets (icon font, navigation
  // icons) under assets/node_modules.
  globIgnores: ['**/*.map'],
  swDest: path.join(dist, 'sw.js'),
  // The JS bundle and the icon font are over Workbox's 2 MB default.
  maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
  // Hashed file names change with their content, so they need no extra revision.
  dontCacheBustURLsMatching: /\.[0-9a-f]{16,}\./,
  // Every screen is the same single page: serve it for any navigation, including deep links.
  navigateFallback: 'index.html',
  cleanupOutdatedCaches: true,
  clientsClaim: true,
  skipWaiting: true,
  // Anything else the app loads from the site (e.g. other assets) is cached the first time.
  runtimeCaching: [
    {
      urlPattern: ({ sameOrigin, url }) => sameOrigin && url.pathname.includes('/assets/'),
      handler: 'CacheFirst',
      options: { cacheName: 'assets' },
    },
  ],
});

for (const warning of warnings) console.warn(warning);
console.log(
  `Service worker: ${count} files, ${(size / 1024 / 1024).toFixed(1)} MB cached for offline use`,
);
