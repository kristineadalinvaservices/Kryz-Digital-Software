/** Captures store/teaser screenshots with clearly fictional sample data. Run after a build: node tests/glowkit/screenshots.mjs [outDir] */
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { serve } from './serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] ?? 'apps/glowkit/screenshots';
await mkdir(out, { recursive: true });
const { url, close } = await serve('apps/glowkit/dist');
const browser = await chromium.launch();

const key = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const all = [0, 1, 2, 3, 4, 5, 6];
const am = { id: 'am', name: 'Morning routine', period: 'am', days: all, time: '07:30', reminder: true, steps: [{ id: 'a1', name: 'Gentle cleanse', productId: 'p1' }, { id: 'a2', name: 'Vitamin C serum', productId: 'p2' }, { id: 'a3', name: 'Moisturize', productId: 'p3' }, { id: 'a4', name: 'Sunscreen', productId: 'p4' }] };
const pm = { id: 'pm', name: 'Evening routine', period: 'pm', days: all, time: '21:30', reminder: true, steps: [{ id: 'b1', name: 'Remove makeup' }, { id: 'b2', name: 'Gentle cleanse', productId: 'p1' }, { id: 'b3', name: 'Night cream', productId: 'p5' }] };
const mask = { id: 'mk', name: 'Sunday reset', period: 'custom', days: [0], time: '18:00', reminder: false, steps: [{ id: 'c1', name: 'Clay mask' }, { id: 'c2', name: 'Lip balm' }] };
const completions = {};
for (let i = 1; i <= 9; i++) completions[key(i)] = { am: am.steps.map((s) => s.id), pm: i === 4 ? ['b1'] : pm.steps.map((s) => s.id), mk: mask.steps.map((s) => s.id) };
completions[key(0)] = { am: ['a1', 'a2', 'a3'] };
const product = (id, name, category, openedAgo, pao, extra = {}) => ({ id, name, brand: '', category, openedOn: key(openedAgo), paoMonths: pao, notes: '', finished: false, createdAt: 1, ...extra });
const state = {
  schemaVersion: 1,
  routines: [am, pm, mask],
  products: [
    product('p1', 'Gentle gel cleanser', 'Cleanser', 60, 12),
    product('p2', 'Vitamin C serum', 'Serum', 170, 6),
    product('p3', 'Daily moisturizer', 'Moisturizer', 90, 12),
    product('p4', 'Mineral sunscreen SPF 50', 'Sunscreen', 40, 12),
    product('p5', 'Rich night cream', 'Moisturizer', 120, 12),
    product('p6', 'Hydrating sheet masks', 'Mask', 400, 12),
    product('p7', 'Tinted lip balm', 'Lip care', 20, 24),
  ],
  journal: [
    { id: 'j0', date: key(0), skin: 5, mood: 4, tags: ['Glowing', 'Hydrated', 'Good sleep'], note: 'Skin feels calm and bright today.' },
    { id: 'j1', date: key(1), skin: 4, mood: 4, tags: ['Hydrated', 'Calm'], note: 'Drank more water.' },
    { id: 'j2', date: key(2), skin: 4, mood: 3, tags: ['Hydrated'], note: '' },
    { id: 'j3', date: key(3), skin: 3, mood: 3, tags: ['Dry', 'Stressed'], note: 'Long day, skipped the evening routine.' },
    { id: 'j4', date: key(4), skin: 3, mood: 4, tags: ['Tried new product'], note: 'Started the night cream.' },
    { id: 'j5', date: key(5), skin: 2, mood: 3, tags: ['Dry', 'Redness'], note: '' },
    { id: 'j6', date: key(6), skin: 3, mood: 4, tags: ['Calm', 'Good sleep'], note: '' },
  ],
  completions,
  settings: { theme: 'light', reduceMotion: true, notifications: false, expiryAlerts: true, expiryAlertDays: 14, onboarded: true },
  lastNotified: {},
};

async function shoot(theme, shots) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: theme === 'signature' ? 'dark' : 'light' });
  const page = await ctx.newPage();
  await page.goto(url + '#/today');
  await page.evaluate(
    (s) =>
      new Promise((res) => {
        const r = indexedDB.open('glowkit', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => {
          const t = r.result.transaction('kv', 'readwrite');
          t.objectStore('kv').put(s, 'state');
          t.oncomplete = () => (r.result.close(), res());
        };
      }),
    { ...state, settings: { ...state.settings, theme } },
  );
  for (const [name, hash, action] of shots) {
    await page.goto(url + '#/' + hash);
    await page.reload();
    await page.waitForTimeout(500);
    if (action) await action(page);
    await page.screenshot({ path: `${out}/${name}-${theme}.png` });
  }
  await ctx.close();
}

await shoot('light', [['1-today', 'today'], ['3-shelf', 'shelf'], ['4-journal', 'journal'], ['5-insights', 'insights'], ['6-add-product', 'shelf', (p) => p.getByRole('button', { name: 'Add product' }).click().then(() => p.waitForTimeout(400))]]);
await shoot('signature', [['1-today', 'today'], ['2-routines', 'routines'], ['3-shelf', 'shelf'], ['5-insights', 'insights'], ['7-settings', 'settings']]);

// Welcome screen on a fresh device
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.goto(url);
await page.getByRole('heading', { name: /your glow/i }).waitFor();
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/0-welcome.png` });

await browser.close();
await close();
console.log(`Screenshots saved to ${out}`);
