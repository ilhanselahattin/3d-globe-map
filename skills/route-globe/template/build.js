import fs from 'node:fs';
import { build } from 'esbuild';
const ml = 'node_modules/maplibre-gl/dist/', safe = s => s.replaceAll("</", "<\\/");
const base = { bundle: true, minify: true, write: false, charset: 'utf8' };
const worker = (await build({ ...base, entryPoints: [ml + 'maplibre-gl-worker.mjs'], format: 'iife' })).outputFiles[0].text;
const js = (await build({ ...base, entryPoints: ['app.js'], format: 'esm', plugins: [{ name: 'worker', setup(b) {
  b.onResolve({ filter: /^worker-text$/ }, () => ({ path: 'w', namespace: 'w' }));
  b.onLoad({ filter: /.*/, namespace: 'w' }, () => ({ contents: worker, loader: 'text' }));
} }] })).outputFiles[0].text;
const world = process.argv[3] || '50m'; // 110m, 50m or 10m
const parts = { MLCSS: fs.readFileSync(ml + 'maplibre-gl.css', 'utf8'), DATA: safe(fs.readFileSync(process.argv[2] || 'data.json', 'utf8')),
  WORLD: fs.readFileSync(`node_modules/world-atlas/countries-${world}.json`, 'utf8'), JS: safe(js) };
let html = fs.readFileSync('index.html', 'utf8');
for (const [k, v] of Object.entries(parts)) html = html.replace(`/*${k}*/`, () => v); // a function, so $& in the code stays as it is
fs.writeFileSync('globe.html', html); console.log('globe.html', (html.length / 1e6).toFixed(1), 'MB');
