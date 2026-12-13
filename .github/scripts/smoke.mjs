#!/usr/bin/env node
/**
 * Browser smoke test. `node .github/scripts/smoke.mjs <baseUrl>` — exits 1 on any failure.
 * Per page: no uncaught errors / console.error, no same-origin script/data 4xx-5xx,
 * largest <canvas> actually renders (screenshot has >= 8 distinct colors: works for 2D and WebGL).
 * Sandbox also proves the game loop runs (T jumps the clock to AM, D moves the player).
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = (process.argv[2] || '').replace(/\/$/, '');
if (!base) { console.error('usage: node .github/scripts/smoke.mjs <baseUrl>'); process.exit(2); }
const OUT = 'smoke-artifacts';
mkdirSync(OUT, { recursive: true });

const hasIndex = (await fetch(`${base}/index.html`).catch(() => null))?.status === 200;
const pages = [
  { name: 'root', path: '/' },
  { name: 'sandbox', path: '/src/crime/sandbox.html', sandbox: true },
  ...(hasIndex ? [{ name: 'index', path: '/index.html' }] : []),
];

const browser = await chromium.launch();
const results = [];

for (const p of pages) {
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  // Network failures are caught below with the URL; Chrome's generic "Failed to load resource" log adds nothing.
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(`console.error: ${m.text()}`); });
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (r.status() >= 400 && u.origin === new URL(base).origin && /\.(m?js|json|css)$/.test(u.pathname)) errors.push(`HTTP ${r.status()}: ${u.pathname}`);
  });
  page.on('requestfailed', (r) => { if (new URL(r.url()).origin === new URL(base).origin) errors.push(`request failed: ${r.url()} (${r.failure()?.errorText})`); });

  try {
    await page.goto(base + p.path, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(3000);

    const canvas = await largestCanvas(page);
    if (!canvas) {
      // Local http.server shows a directory listing at / until index.html exists; that's fine.
      if (p.name === 'root' && !hasIndex) console.log('  root: no canvas and no index.html (directory listing), skipping canvas check');
      else errors.push('no <canvas> on page');
    } else {
      const colors = await distinctColors(page, await canvas.screenshot());
      if (colors < 8) errors.push(`canvas looks blank (${colors} distinct colors)`);
      else console.log(`  ${p.name}: canvas renders (${colors} distinct colors)`);
    }

    if (p.sandbox && !errors.length) {
      await page.mouse.click(640, 360);
      await page.keyboard.press('KeyT');
      await page.keyboard.down('KeyD');
      await page.waitForTimeout(1000);
      await page.keyboard.up('KeyD');
      const clock = await page.textContent('#clock');
      if (!/AM/.test(clock || '')) errors.push(`game loop not running: #clock = "${clock}" after T`);
      else console.log(`  sandbox: game loop runs (#clock = "${clock}")`);
    }
  } catch (e) {
    errors.push(`exception: ${/** @type {Error} */ (e).message}`);
  }
  await page.screenshot({ path: `${OUT}/${p.name}.png` }).catch(() => {});
  await page.close();
  results.push({ ...p, errors });
}
await browser.close();

console.log('\nSmoke summary');
for (const r of results) {
  console.log(`  ${r.errors.length ? 'FAIL' : 'ok  '} ${r.path}`);
  for (const e of r.errors) console.log(`        ${e}`);
}
const failed = results.filter((r) => r.errors.length).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

async function largestCanvas(page) {
  /** @type {any} playwright ElementHandle (playwright is untyped here: CI installs it ad hoc) */
  let best = null;
  let bestArea = 0;
  for (const c of await page.$$('canvas')) {
    const b = await c.boundingBox();
    if (b && b.width * b.height > bestArea) { best = c; bestArea = b.width * b.height; }
  }
  return best;
}

/** Decode the PNG screenshot in the browser and count distinct colors (sampled grid). */
async function distinctColors(page, png) {
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    g.drawImage(img, 0, 0);
    const { data } = g.getImageData(0, 0, c.width, c.height);
    const seen = new Set();
    const step = Math.max(1, Math.floor((c.width * c.height) / 20000)) * 4;
    for (let i = 0; i < data.length; i += step) seen.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
    return seen.size;
  }, png.toString('base64'));
}
