// Render the site itself (served locally) in light/dark, desktop/mobile, plus the lightbox,
// into tools/preview/*.png for a quick visual check.
//   python3 -m http.server 8765   (in the repo root)   then   node tools/preview.mjs
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('./preview/', import.meta.url));
mkdirSync(OUT, { recursive: true });
const BASE = process.env.SITE_URL ?? 'http://127.0.0.1:8765/';
const browser = await chromium.launch();
const errors = [];

async function shoot(name, { viewport, colorScheme, fullPage = false, action } = {}) {
  const ctx = await browser.newContext({ viewport, colorScheme, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') errors.push(`${name}: console ${m.text()}`); });
  page.on('response', r => { if (r.status() >= 400) errors.push(`${name}: ${r.status()} ${r.url()}`); });
  await page.goto(BASE, { waitUntil: 'networkidle' });
  if (action) await action(page);
  if (fullPage) { // trigger lazy images
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0, 0); });
    await page.waitForLoadState('networkidle');
  }
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}${name}.png`, fullPage });
  console.log('ok', name);
  await ctx.close();
}

await shoot('desktop-light', { viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
await shoot('desktop-light-full', { viewport: { width: 1440, height: 900 }, colorScheme: 'light', fullPage: true });
await shoot('desktop-dark', { viewport: { width: 1440, height: 900 }, colorScheme: 'dark',
  action: p => p.evaluate(() => window.scrollTo(0, 700)) });
await shoot('mobile-light', { viewport: { width: 375, height: 812 }, colorScheme: 'light', fullPage: true });
await shoot('lightbox', { viewport: { width: 1440, height: 900 }, colorScheme: 'dark',
  action: async p => { await p.locator('#smashreplay .shot').first().click(); await p.waitForTimeout(400); } });
await shoot('toggle-to-dark', { viewport: { width: 1440, height: 900 }, colorScheme: 'light',
  action: async p => { await p.click('.theme-toggle'); await p.waitForTimeout(200); } });

await browser.close();
if (errors.length) { console.log('ERRORS:'); errors.forEach(e => console.log(' -', e)); process.exitCode = 1; }
else console.log('no page/console/network errors');
