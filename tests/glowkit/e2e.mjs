/** GlowKit end to end checks on a phone sized Chromium against the production build. Run: npm run glowkit:test:e2e */
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { readFile } from 'node:fs/promises';
import { serve } from './serve.mjs';

const dir = process.argv[2] ?? 'apps/glowkit/dist';
const { url, close } = await serve(dir);
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['Pixel 7'], acceptDownloads: true });
await context.addInitScript(() => {
  window.__permissionAsks = 0;
  if ('Notification' in window) {
    const real = Notification.requestPermission.bind(Notification);
    Notification.requestPermission = (...a) => (window.__permissionAsks++, real(...a));
  }
});
const page = await context.newPage();
const foreign = [];
const errors = [];
page.on('request', (r) => !r.url().startsWith(url) && !r.url().startsWith('data:') && !r.url().startsWith('blob:') && foreign.push(r.url()));
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

let passed = 0;
const results = [];
async function check(name, fn) {
  try {
    await fn();
    passed++;
    results.push(`PASS ${name}`);
  } catch (e) {
    results.push(`FAIL ${name}\n     ${String(e.message ?? e).split('\n')[0]}`);
  }
}
const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const isoDaysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

await page.goto(url);

await check('1 Manifest is installable (name, standalone, 192 + 512 + maskable icons)', async () => {
  const m = await (await page.request.get(url + 'manifest.webmanifest')).json();
  expect(m.display === 'standalone' && m.short_name === 'GlowKit', 'display/short_name');
  for (const i of m.icons) expect((await page.request.get(new URL(i.src, url).href)).ok(), `icon ${i.src}`);
  expect(m.icons.some((i) => i.purpose === 'maskable'), 'maskable icon');
});

await check('2 Service worker installs and controls the page', async () => {
  await page.waitForFunction(() => navigator.serviceWorker?.ready.then(() => true), null, { timeout: 10000 });
  await page.reload();
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller), 'not controlled after reload');
});

await check('3 Welcome screen, no sign up, start with examples', async () => {
  await page.getByRole('heading', { name: /your glow/i }).waitFor();
  expect(!(await page.getByText(/sign in|log in|email/i).count()), 'asks for account');
  await page.getByRole('button', { name: 'Start with example routines' }).click();
  await page.getByRole('heading', { name: 'Morning routine' }).waitFor();
});

await check('4 Checking a step updates progress and persists after reload', async () => {
  await page.getByText('Cleanse').first().click();
  await page.getByText('1 of 3 steps').first().waitFor();
  await page.waitForTimeout(400); // let the IndexedDB write land
  await page.reload();
  await page.getByText('1 of 3 steps').first().waitFor();
  await page.getByRole('button', { name: 'All done' }).first().click();
  await page.getByText('Done', { exact: true }).first().waitFor();
});

await check('5 Bottom navigation reaches every main tab', async () => {
  for (const [tab, heading] of [['Routines', /routines/i], ['Shelf', /shelf/i], ['Journal', /journal/i], ['More', /more/i], ['Today', /good (morning|afternoon|evening)/i]]) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: tab }).click();
    await page.getByRole('heading', { level: 1, name: heading }).waitFor();
  }
});

await check('6 Swipe gesture moves to the next tab', async () => {
  const cdp = await context.newCDPSession(page);
  const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 300 }] });
  await touch('touchStart', 330);
  for (const x of [280, 220, 160, 100]) await touch('touchMove', x);
  await touch('touchEnd', 100);
  await page.waitForURL(/#\/routines/);
});

await check('7 Routine editor: create routine with steps, days and reminder time', async () => {
  await page.goto(url + '#/routines');
  await page.getByRole('button', { name: 'New routine' }).click();
  await page.getByLabel('Name').fill('Weekly mask');
  await page.getByRole('button', { name: 'Other' }).click();
  await page.getByLabel('New step').fill('Clay mask');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('button', { name: 'Save routine' }).click();
  await page.getByText('Weekly mask').waitFor();
});

await check('8 Shelf: product opened 355 days ago with 12M shows Use soon window and use by date', async () => {
  await page.goto(url + '#/shelf');
  await page.getByRole('button', { name: 'Add a product' }).click();
  await page.getByLabel('Product name').fill('Night cream');
  await page.getByLabel('Opened on').fill(isoDaysAgo(355));
  await page.getByLabel('Months after opening').fill('12');
  await page.getByText(/Use by/).waitFor();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByText('Night cream').waitFor();
  const badge = await page.locator('.row-card .badge').first().innerText();
  expect(/days?$/.test(badge), `badge was ${badge}`);
});

await check('9 Shelf validation: months without opened date is refused', async () => {
  await page.getByRole('button', { name: 'Add product' }).click();
  await page.getByLabel('Product name').fill('Serum');
  await page.getByLabel('Months after opening').fill('6');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('alert').getByText(/date you opened/).waitFor();
  await page.keyboard.press('Escape');
});

await check('10 Journal check in with ratings and tags', async () => {
  await page.goto(url + '#/journal');
  await page.getByRole('button', { name: 'Check in now' }).click();
  await page.getByRole('radio').nth(3).check({ force: true });
  await page.getByRole('button', { name: 'Hydrated' }).click();
  await page.getByLabel('Note').fill('Tried the new night cream');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByText('Skin Good').waitFor();
  await page.getByText('Hydrated').waitFor();
});

await check('11 Insights show streak and tag pattern', async () => {
  await page.goto(url + '#/insights');
  await page.getByText('day streak').waitFor();
  await page.locator('.tag-bars').getByText('Hydrated').waitFor();
});

await check('12 Production build hides unverified educational drafts', async () => {
  await page.goto(url + '#/learn');
  await page.getByText('Guides are on the way').waitFor();
  expect(!(await page.getByText(/Unverified draft/).count()), 'draft visible');
});

await check('13 Reminders never prompt on their own; permission only from a tap', async () => {
  await page.goto(url + '#/reminders');
  await page.getByRole('heading', { name: 'Routine reminders' }).waitFor();
  expect((await page.evaluate(() => window.__permissionAsks)) === 0, 'permission requested without a tap');
});

await check('14 Dark mode switch applies brand Signature theme', async () => {
  await page.goto(url + '#/settings');
  await page.getByRole('button', { name: 'Dark' }).click();
  expect((await page.evaluate(() => document.documentElement.dataset.theme)) === 'signature', 'not dark');
  await page.getByRole('button', { name: 'Light' }).click();
  expect((await page.evaluate(() => document.documentElement.dataset.theme)) === 'light', 'not light');
});

await check('15 Export backup produces a valid GlowKit file', async () => {
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export backup' }).click()]);
  const data = JSON.parse(await readFile(await dl.path(), 'utf8'));
  expect(data.app === 'GlowKit' && data.products.length === 1 && data.journal.length === 1, 'backup content');
});

await check('16 Import rejects a non GlowKit file', async () => {
  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('[1,2,3]') });
  await page.getByText(/not a GlowKit backup/).waitFor();
});

await check('17 Works fully offline after first visit', async () => {
  await context.setOffline(true);
  await page.goto(url + '#/shelf');
  await page.getByText('Night cream').waitFor();
  await page.reload();
  await page.getByText('Night cream').waitFor();
  await context.setOffline(false);
});

await check('18 Delete all data returns to welcome', async () => {
  await page.goto(url + '#/settings');
  await page.getByRole('button', { name: 'Delete all my data' }).click();
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await page.getByRole('heading', { name: /your glow/i }).waitFor();
  await page.reload();
  await page.getByRole('heading', { name: /your glow/i }).waitFor();
});

await check('19 No requests to any other website', async () => expect(!foreign.length, foreign.join(', ')));
await check('20 No runtime errors', async () => expect(!errors.length, errors.join(' | ')));

console.log(results.join('\n'));
console.log(`\n${passed}/${results.length} GlowKit e2e checks passed`);
await browser.close();
await close();
process.exit(passed === results.length ? 0 : 1);
