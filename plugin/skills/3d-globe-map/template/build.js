// data.json -> globe.html, one file with everything in it. Usage: node build.js [data.json] [110m|50m|10m]
import fs from 'node:fs';
import { build } from 'esbuild';
import { load, name } from './countries.js';
const ml = 'node_modules/maplibre-gl/dist/', safe = s => s.replaceAll('</', '<\\/'), d = JSON.parse(fs.readFileSync(process.argv[2] || 'data.json', 'utf8')), lang = d.language || 'en'; load(lang);
const base = { bundle: true, minify: true, write: false, charset: 'utf8' };
const worker = (await build({ ...base, entryPoints: [ml + 'maplibre-gl-worker.mjs'], format: 'iife' })).outputFiles[0].text;
const js = (await build({ ...base, entryPoints: ['app.js'], format: 'esm', plugins: [{ name: 'worker', setup(b) {
  b.onResolve({ filter: /^worker-text$/ }, () => ({ path: 'w', namespace: 'w' })); b.onLoad({ filter: /.*/, namespace: 'w' }, () => ({ contents: worker, loader: 'text' }));
} }] })).outputFiles[0].text;
const world = JSON.parse(fs.readFileSync(`node_modules/world-atlas/countries-${process.argv[3] || d.coast || '50m'}.json`, 'utf8'));
for (const g of world.objects.countries.geometries) g.properties.name = name(g.id, lang) || g.properties.name;
const files = 'node_modules/@fontsource-variable/outfit/files/outfit-', ranges = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212', 'latin-ext': 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1E9F,U+2080-2089,U+20A0-20AB,U+20AD-20C0' };
const font = Object.entries(ranges).map(([k, r]) => `@font-face{font-family:Outfit;font-weight:100 900;src:url(data:font/woff2;base64,${fs.readFileSync(`${files}${k}-wght-normal.woff2`).toString('base64')}) format('woff2');unicode-range:${r}}`).join('');
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const parts = { LANG: esc(lang), TITLE: esc(d.title), CSS: font + fs.readFileSync(ml + 'maplibre-gl.css', 'utf8') + fs.readFileSync('style.css', 'utf8'), DATA: safe(JSON.stringify(d)), WORLD: safe(JSON.stringify(world)), JS: safe(js) };
let html = fs.readFileSync('index.html', 'utf8');
for (const [k, v] of Object.entries(parts)) html = html.replaceAll(`/*${k}*/`, () => v); // a function, so $& in the code stays as it is
fs.writeFileSync('globe.html', html); console.log('globe.html', (Buffer.byteLength(html) / 1e6).toFixed(1), 'MB');
