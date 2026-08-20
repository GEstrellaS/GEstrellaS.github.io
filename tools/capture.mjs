// Re-capture project screenshots from the locally running apps.
//   node tools/capture.mjs            # all
//   node tools/capture.mjs name ...   # subset
// Requires `playwright` resolvable from tools/ (see README).
// Env: SP_ORG_EMAIL/SP_ORG_PASSWORD, SP_ADMIN_EMAIL/SP_ADMIN_PASSWORD (SmashPoint demo
// accounts, see smashpoint/README.md), SR_TOKEN_FILE (SmashReplay guest-token JSON), SR_VIDEO.
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../screenshots/', import.meta.url));
const TOOLS = fileURLToPath(new URL('./', import.meta.url));
mkdirSync(OUT, { recursive: true });
const only = new Set(process.argv.slice(2));
const env = process.env;
const srToken = env.SR_TOKEN_FILE ? JSON.parse(readFileSync(env.SR_TOKEN_FILE, 'utf8')).access_token : null;
const SR_VIDEO = env.SR_VIDEO ?? '31';

const hideNextBadge = (page) => page.addStyleTag({ content: 'nextjs-portal{display:none!important}' }).catch(() => {});

async function smashpointLogin(page, email, password) {
  if (!email || !password) throw new Error('missing SmashPoint demo credentials in env');
  await page.goto('http://localhost:3200/login', { waitUntil: 'networkidle' });
  await page.fill('#email', email);
  await page.fill('#current-password', password);
  await Promise.all([
    page.waitForURL(u => !u.pathname.startsWith('/login'), { timeout: 15000 }),
    page.click('button[type=submit]'),
  ]);
  await page.waitForLoadState('networkidle');
}

// Inbox Triage shows the owner's real mail: swap personal text for fictional
// placeholder content before shooting, and hide the "reconnect" error banners.
async function redactInbox(page) {
  await page.evaluate(() => {
    const emailMap = [
      ['gonzalo.diego.estrella.silva@gmail.com', 'gonzalo@example.com'],
      ['ge7659@g.rit.edu', 'work@example.edu'],
    ];
    // Hide the per-account "disconnected … Reconnect" error banners (dev-state noise).
    document.querySelectorAll('div, p, section').forEach(el => {
      if (el.children.length <= 1 && /disconnected|connection expired/i.test(el.textContent || '')) el.style.display = 'none';
    });
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) for (const [a, b] of emailMap) if (n.nodeValue.includes(a)) n.nodeValue = n.nodeValue.split(a).join(b);
    const h = [...document.querySelectorAll('h1,h2,h3')].find(x => /^lease$/i.test(x.textContent.trim()));
    if (h) h.textContent = 'Invoice #2031 — August retainer';
    const body = 'Hi Gonzalo,\n\nCould you confirm the August retainer total (S/ 4,800) so finance can close the month on Friday? If anything changed on your side, just send me the corrected figure.\n\nThanks,\nAna';
    for (const n of nodes) {
      const v = n.nodeValue;
      if (/^Gonzalo Estrella$/.test(v.trim())) n.nodeValue = 'Ana Torres';
      else if (/Time-sensitive payment deadline/.test(v)) n.nodeValue = 'Client asks to confirm the August invoice total before their finance team closes the month on Friday. Needs a short confirmation or a corrected figure.';
      else if (/The deposit is due today/.test(v)) n.nodeValue = body;
      else if (/^Dear Gonzalo,/.test(v.trim())) n.nodeValue = 'Hi Gonzalo,';
      else if (/^Jorge$/.test(v.trim())) n.nodeValue = 'Ana';
      else if (/Get Outlook for iOS/.test(v)) n.nodeValue = '';
    }
    document.querySelectorAll('a[href*="aka.ms"]').forEach(a => a.remove());
  });
}

// The local YumiBackend's restaurant list currently 500s, so the restaurant picker is
// fed a fixture (the two seeded demo restaurants) — the UI itself is real.
async function yumiMock(page) {
  await page.route('**/restaurant/restaurants/', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify([
      { id: 'r1', ruc: '20100123456', name: 'La Mar Cebichería' },
      { id: 'r2', ruc: '20100654321', name: 'Maido' },
    ]),
  }));
}
async function yumiOpenPicker(page) {
  await page.mouse.click(640, 431); // the restaurant dropdown (canvas-rendered, no DOM)
  await page.waitForTimeout(900);
}

const shots = [
  // SmashPoint (Next.js :3200)
  { name: 'smashpoint-landing',    url: 'http://localhost:3200/' },
  { name: 'smashpoint-ranking',    url: 'http://localhost:3200/ranking' },
  { name: 'smashpoint-tournament', url: 'http://localhost:3200/tournaments/12' },
  { name: 'smashpoint-organizer',  url: 'http://localhost:3200/organizador', login: [env.SP_ORG_EMAIL, env.SP_ORG_PASSWORD] },
  { name: 'smashpoint-admin',      url: 'http://localhost:3200/admin', login: [env.SP_ADMIN_EMAIL, env.SP_ADMIN_PASSWORD] },
  // SmashReplay (React/Vite :3201 over API :8010)
  { name: 'smashreplay-home',      url: 'http://localhost:3201/', sr: true },
  { name: 'smashreplay-calibrate', url: `http://localhost:3201/videos/${SR_VIDEO}/calibrate`, sr: true, wait: 4000 },
  { name: 'smashreplay-review',    url: `http://localhost:3201/videos/${SR_VIDEO}`, sr: true, wait: 4000 },
  { name: 'smashreplay-watch',     url: `http://localhost:3201/videos/${SR_VIDEO}/watch`, sr: true, wait: 5000 },
  // Inbox Triage (:3000), Better Lingo (:3100)
  { name: 'inboxtriage-queue',  url: 'http://localhost:3000/', after: redactInbox },
  { name: 'betterlingo-home',   url: 'http://localhost:3100/' },
  { name: 'betterlingo-games',  url: 'http://localhost:3100/games' },
  { name: 'betterlingo-lesson', url: 'http://localhost:3100/lesson', wait: 3000 },
  // Arb study viewers (:4000 Peru, :4100 Brazil)
  { name: 'peru-viewer',   url: 'http://localhost:4000/' },
  { name: 'brazil-viewer', url: 'http://localhost:4100/' },
  // Yumi (API docs :8000, Flutter web build of YumiRestaurants served on :8090)
  { name: 'yumi-api-docs',    url: 'http://localhost:8000/docs' },
  // Flutter web build: `fvm flutter build web` in YumiRestaurants, then serve build/web on
  // localhost:8080 (the only origin YumiBackend's CORS allows).
  { name: 'yumi-restaurants', url: 'http://localhost:8080/', wait: 7000, viewport: { width: 1280, height: 800 }, before: yumiMock, after: yumiOpenPicker },
  // Telegram bridge — static illustration (no web UI to capture)
  { name: 'telegram-bridge', url: 'file://' + TOOLS + 'telegram-mock.html', viewport: { width: 390, height: 844 }, wait: 300 },
];

const browser = await chromium.launch();
for (const s of shots) {
  if (only.size && !only.has(s.name)) continue;
  const ctx = await browser.newContext({ viewport: s.viewport ?? { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: 'light' });
  if (s.sr && srToken) await ctx.addInitScript(t => localStorage.setItem('smashreplay_token', t), srToken);
  const page = await ctx.newPage();
  try {
    if (s.login) await smashpointLogin(page, ...s.login);
    if (s.before) await s.before(page);
    await page.goto(s.url, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForTimeout(s.wait ?? 1500);
    await hideNextBadge(page);
    if (s.after) await s.after(page);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${OUT}${s.name}.png` });
    console.log('ok  ', s.name, page.url());
  } catch (e) { console.log('FAIL', s.name, e.message.split('\n')[0]); }
  await ctx.close();
}
await browser.close();
