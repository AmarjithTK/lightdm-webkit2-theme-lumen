#!/usr/bin/env node
/**
 * Builds dist/ as a plain, dependency-free LightDM WebKit2 theme folder.
 *
 * - Classic <script> tags only (works when WebKit loads the theme over file://).
 * - Fonts are inlined as WOFF2 data URIs into the built stylesheet so the theme
 *   renders identically even in WebKit builds or browsers that enforce CORS on
 *   file:// font requests. Source files keep using assets/fonts/ for Vite dev.
 */
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const files = ['index.html', 'styles.css', 'app.js', 'theme-config.js', 'index.theme'];
const fontDir = path.join(root, 'assets', 'fonts');

async function exists(target) {
  try { await stat(target); return true; } catch { return false; }
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const file of files) {
  const src = path.join(root, file);
  if (!(await exists(src))) throw new Error(`Missing theme file: ${file}`);
  await cp(src, path.join(dist, file));
}

/* ---------- Inline WOFF2 fonts into dist/styles.css ---------- */
let css = await readFile(path.join(dist, 'styles.css'), 'utf8');
const fonts = (await readdir(fontDir)).filter((name) => name.endsWith('.woff2')).sort();
let inlined = 0;
for (const font of fonts) {
  const marker = `url("assets/fonts/${font}")`;
  if (!css.includes(marker)) continue;
  const bytes = await readFile(path.join(fontDir, font));
  const dataUri = `url("data:font/woff2;base64,${bytes.toString('base64')}")`;
  css = css.split(marker).join(dataUri);
  inlined += 1;
}
if (css.includes('assets/fonts/')) throw new Error('Some font URLs were not inlined.');
await writeFile(path.join(dist, 'styles.css'), css);

/* ---------- Remove font preload links from the built HTML ---------- */
let html = await readFile(path.join(dist, 'index.html'), 'utf8');
html = html
  .split('\n')
  .filter((line) => !(line.includes('rel="preload"') && line.includes('assets/fonts/')))
  .join('\n');
if (html.includes('assets/fonts/')) throw new Error('Built index.html still references assets/fonts/.');
await writeFile(path.join(dist, 'index.html'), html);

const summary = [];
for (const file of files) {
  const { size } = await stat(path.join(dist, file));
  summary.push(`${file.padEnd(18)} ${(size / 1024).toFixed(1)} kB`);
}
console.log('Lumen theme built into dist/ (plain files, fonts inlined)');
for (const line of summary) console.log(`  ${line}`);
console.log(`  inlined fonts     ${inlined} WOFF2 files`);
console.log('\nInstall: sudo ./scripts/install.sh   (copies dist/ to /usr/share/lightdm-webkit/themes/lumen)');
