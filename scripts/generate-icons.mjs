// Renders assets/icon-source/icon.svg into every icon the app needs (web/PWA, iOS, Android).
// Run with `npm run icons` after changing the SVG; the PNGs are committed.
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { chromium } from '@playwright/test';

const root = path.resolve(import.meta.dirname, '..');
const svg = await readFile(path.join(root, 'assets/icon-source/icon.svg'), 'utf8');

/** The full icon, the mark alone on transparency, or the mark as a white silhouette. */
function variant(kind, scale = 1) {
  let content = svg;
  if (kind !== 'full') content = content.replace(/<rect[^>]*\/>/, '');
  if (kind === 'monochrome') {
    content = content
      .replace(/stroke="url\(#arc\)"/, 'stroke="#ffffff"')
      .replace(/#10b981"/g, '#ffffff"');
  }
  return content.replace(
    '<g id="mark">',
    `<g id="mark" transform="translate(512 512) scale(${scale}) translate(-512 -512)">`,
  );
}

const outputs = [
  // Web / PWA (served from public/)
  { file: 'public/icons/icon-192.png', size: 192, kind: 'full' },
  { file: 'public/icons/icon-512.png', size: 512, kind: 'full' },
  { file: 'public/icons/maskable-512.png', size: 512, kind: 'full' },
  // iOS adds its own rounded corners, so the touch icon is a full square.
  { file: 'public/icons/apple-touch-icon.png', size: 180, kind: 'full' },
  { file: 'assets/images/favicon.png', size: 48, kind: 'full' },
  // Native app icons
  { file: 'assets/images/icon.png', size: 1024, kind: 'full' },
  // Android adaptive icons crop to the inner ~66%, so the mark is scaled down a little.
  { file: 'assets/images/android-icon-foreground.png', size: 1024, kind: 'mark', scale: 0.9 },
  { file: 'assets/images/android-icon-monochrome.png', size: 1024, kind: 'monochrome', scale: 0.9 },
  { file: 'assets/images/splash-icon.png', size: 1024, kind: 'mark' },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const { file, size, kind, scale } of outputs) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${variant(kind, scale)}`,
  );
  await page.locator('svg').screenshot({ path: path.join(root, file), omitBackground: true });
  console.log(`${file} (${size}px)`);
}
await browser.close();
