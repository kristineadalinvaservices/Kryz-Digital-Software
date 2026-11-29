/**
 * GlowKit release gate. Fails (exit 1) when the production build could leak data, load remote code,
 * or ship unverified educational content. Run via: npm run glowkit:check
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'apps/glowkit/dist');
const preview = join(root, 'apps/glowkit/dist-preview');
const src = join(root, 'apps/glowkit/src');
const out = [];
const add = (ok, check, detail = '') => out.push({ ok, check, detail });
const walk = (d, acc = []) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    statSync(p).isDirectory() ? walk(p, acc) : acc.push(p);
  }
  return acc;
};
if (!existsSync(dist)) {
  console.error('Run npm run glowkit:build first.');
  process.exit(1);
}

const textFiles = walk(dist).filter((p) => /\.(js|html|css|webmanifest)$/.test(p));
const drafts = ['Reading the open jar symbol', 'Ordering your steps', 'Trying a new product', 'UNVERIFIED EDUCATIONAL'];
const leaked = textFiles.filter((f) => drafts.some((d) => readFileSync(f, 'utf8').includes(d)));
add(!leaked.length, 'Production build contains no unverified educational drafts', leaked.map((f) => relative(root, f)).join(', '));
if (existsSync(preview)) add(walk(preview).some((f) => f.endsWith('.js') && readFileSync(f, 'utf8').includes('Reading the open jar symbol')), 'Internal preview build includes drafts, clearly flagged');

const rules = [[/\beval\s*\(/, 'eval('], [/new\s+Function\s*\(/, 'new Function('], [/XMLHttpRequest/, 'XMLHttpRequest'], [/new\s+WebSocket/, 'WebSocket'], [/sendBeacon/, 'sendBeacon'], [/https?:\/\/(?!www\.w3\.org|reactjs\.org|react\.dev)[a-z0-9.-]+\.[a-z]{2,}/i, 'remote URL']];
for (const f of textFiles) {
  const t = readFileSync(f, 'utf8');
  for (const [re, label] of rules) if (re.test(t)) add(false, `Built file contains ${label}`, `${relative(root, f)}: ${t.match(re)[0]}`);
}
add(!out.some((x) => !x.ok && x.check.startsWith('Built file')), 'No eval, XHR, WebSocket, beacons or remote URLs in the build');

// App code (not the service worker) never calls fetch: user data cannot leave the device.
const appFetch = walk(src).filter((f) => /\.(ts|tsx)$/.test(f) && /\bfetch\s*\(/.test(readFileSync(f, 'utf8')));
add(!appFetch.length, 'App source makes no fetch calls', appFetch.map((f) => relative(root, f)).join(', '));
const html = readFileSync(join(dist, 'index.html'), 'utf8');
add(/script-src 'self'/.test(html) && /object-src 'none'/.test(html) && !/unsafe-eval/.test(html), 'CSP: self only scripts, no objects, no unsafe-eval');
add(!/<script>(?!<\/script>)/.test(html), 'No inline scripts in index.html');
const srcText = walk(src).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
add(!/dangerouslySetInnerHTML|\.innerHTML\s*=/.test(srcText), 'No innerHTML in app source');
add(!/console\.log/.test(srcText), 'No console.log in app source');
add(!/requestPermission\(\)/.test(srcText.replace(/export async function requestNotificationPermission[\s\S]*?\n}/, '')), 'Notification permission is requested in one place only (user tap)');
const m = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8'));
add(m.display === 'standalone' && m.icons.some((i) => i.purpose === 'maskable') && m.icons.some((i) => i.sizes === '512x512'), 'Manifest: standalone, 512 icon, maskable icon');
add(existsSync(join(dist, 'sw.js')) && readFileSync(join(dist, 'sw.js'), 'utf8').includes('PRECACHE = ["./"'), 'Service worker generated with precache list');

for (const x of out) console.log(`${x.ok ? 'PASS' : 'FAIL'} ${x.check}${x.detail ? `\n     ${x.detail}` : ''}`);
const failed = out.filter((x) => !x.ok).length;
console.log(`\n${out.length - failed}/${out.length} GlowKit release checks passed`);
process.exit(failed ? 1 : 0);
