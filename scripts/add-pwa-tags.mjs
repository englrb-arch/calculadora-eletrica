// Links the web build to its manifest and home-screen icons. Expo's HTML template has no
// placeholder for the base URL (e.g. "/calculadora-eletrica" on GitHub Pages), so the tags are
// added to the exported index.html here, with the same EXPO_BASE_URL the export used.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const file = path.resolve(import.meta.dirname, '../dist/index.html');
const base = process.env.EXPO_BASE_URL ?? '';
const html = await readFile(file, 'utf8');

if (html.includes('rel="manifest"')) {
  console.log('PWA tags already present');
} else {
  const tags = [
    `<link rel="manifest" href="${base}/manifest.webmanifest">`,
    `<link rel="apple-touch-icon" href="${base}/icons/apple-touch-icon.png">`,
    '<meta name="mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-title" content="Calc Elétrica">',
    '<meta name="apple-mobile-web-app-status-bar-style" content="black">',
    // Registers the service worker that keeps the app working offline (see generate-sw.mjs).
    `<script>if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('${base}/sw.js'));</script>`,
  ].join('\n');
  await writeFile(file, html.replace('</head>', `${tags}\n</head>`));
  console.log(`PWA tags added (base URL "${base}")`);
}
