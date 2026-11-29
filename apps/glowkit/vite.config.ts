import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = import.meta.dirname;
const repoRoot = resolve(root, '../..');

/**
 * Writes dist/sw.js after the build with the exact list of files to precache and a version hash,
 * so every release updates the offline copy. No third party service worker library.
 */
function serviceWorker(): Plugin {
  let outDir = '';
  return {
    name: 'glowkit-sw',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    closeBundle() {
      const files: string[] = [];
      const walk = (d: string) => {
        for (const n of readdirSync(d)) {
          const p = join(d, n);
          if (statSync(p).isDirectory()) walk(p);
          else files.push(relative(outDir, p).split('\\').join('/'));
        }
      };
      walk(outDir);
      // iOS launch images are fetched by the OS itself; not worth 1.6 MB of cache.
      const precache = files.filter((f) => f !== 'sw.js' && !f.startsWith('splash/') && !f.endsWith('.map') && !f.endsWith('.woff')).sort();
      const hash = createHash('sha256');
      for (const f of precache) hash.update(f).update(readFileSync(join(outDir, f)));
      const version = hash.digest('hex').slice(0, 12);
      const template = readFileSync(join(root, 'src/sw-template.js'), 'utf8');
      writeFileSync(join(outDir, 'sw.js'), template.replace('__VERSION__', version).replace('__PRECACHE__', JSON.stringify(['./', ...precache])));
    },
  };
}

export default defineConfig({
  root,
  base: './',
  envDir: root,
  plugins: [react(), serviceWorker()],
  server: { fs: { allow: [repoRoot] }, port: 5180 },
  preview: { port: 4180 },
  build: {
    outDir: process.env.GLOWKIT_OUT_DIR ? resolve(repoRoot, process.env.GLOWKIT_OUT_DIR) : resolve(root, 'dist'),
    emptyOutDir: true,
    assetsInlineLimit: 0,
    sourcemap: false,
    target: 'es2020',
  },
});
