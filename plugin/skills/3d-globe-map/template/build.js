// data.json -> globe.html, one file with everything in it. Usage: node build.js [data.json] [110m|50m|10m]
import fs from 'node:fs';
import { build } from 'esbuild';
import { load, name } from './countries.js';
import { themes } from './theme.js';
import { onLand } from './land.js';
const ml = 'node_modules/maplibre-gl/dist/', safe = s => s.replaceAll('</', '<\\/'), d = JSON.parse(fs.readFileSync(process.argv[2] || 'data.json', 'utf8')), lang = d.language || 'en'; load(lang);
const base = { bundle: true, minify: true, write: false, charset: 'utf8' };
const worker = (await build({ ...base, entryPoints: [ml + 'maplibre-gl-worker.mjs'], format: 'iife' })).outputFiles[0].text;
const js = (await build({ ...base, entryPoints: ['app.js'], format: 'esm', plugins: [{ name: 'worker', setup(b) {
  b.onResolve({ filter: /^worker-text$/ }, () => ({ path: 'w', namespace: 'w' })); b.onLoad({ filter: /.*/, namespace: 'w' }, () => ({ contents: worker, loader: 'text' }));
} }] })).outputFiles[0].text;
const world = JSON.parse(fs.readFileSync(`node_modules/world-atlas/countries-${process.argv[3] || d.coast || '50m'}.json`, 'utf8'));
for (const g of world.objects.countries.geometries) g.properties.name = name(g.id, lang) || g.properties.name;
const family = d.look?.font || (d.theme === 'atlas' ? 'Cormorant Garamond' : 'Outfit'), slug = family.toLowerCase().replaceAll(' ', '-'), dir = `node_modules/@fontsource-variable/${slug}/files/`;
if (!fs.existsSync(dir)) { console.log(`ERROR Typeface "${family}" is missing. Run: npm i @fontsource-variable/${slug}   (free typefaces: fontsource.org, variable ones only)`); process.exit(1); }
const files = `${dir}${slug}-`, ranges = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212', 'latin-ext': 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1E9F,U+2080-2089,U+20A0-20AB,U+20AD-20C0' };
const font = Object.entries({ ...ranges, cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116', greek: 'U+0370-03FF', vietnamese: 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+1EA0-1EF9,U+20AB' }).filter(([k]) => /^latin/.test(k) || (fs.existsSync(`${files}${k}-wght-normal.woff2`) && ({ cyrillic: /^(ru|uk|bg|sr|mk|be|kk)/, greek: /^el/, vietnamese: /^vi/ })[k].test(lang))).map(([k, r]) => `@font-face{font-family:'${family}';font-weight:100 900;src:url(data:font/woff2;base64,${fs.readFileSync(`${files}${k}-wght-normal.woff2`).toString('base64')}) format('woff2');unicode-range:${r}}`).join('');
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// The surface: a picture of a whole planet (2:1, equirectangular) or a lattice of land dots
const look = { ...themes[d.theme]?.look, ...d.look }, extra = { font: family }, photo = { earth: 'earth-blue-marble.jpg', night: 'earth-night.jpg' }[look.surface], shot = photo ? `node_modules/three-globe/example/img/${photo}` : /\.(jpe?g|png|webp)$/i.test(look.surface || '') ? `data/${look.surface}` : null;
if (shot && !fs.existsSync(shot)) { console.log(photo ? 'ERROR This surface needs free NASA pictures. Run: npm i three-globe' : `ERROR ${shot} is missing`); process.exit(1); }
if (shot) extra.picture = `data:image/${shot.endsWith('png') ? 'png' : shot.endsWith('webp') ? 'webp' : 'jpeg'};base64,${fs.readFileSync(shot).toString('base64')}`;
if (look.surface === 'dots') { extra.dots = []; for (let y = -56; y <= 82; y += 1.25) { const n = Math.round(288 * Math.cos(y * Math.PI / 180)); for (let i = 0; i < n; i++) { const x = -180 + (i + .5) * 360 / n; if (onLand([x, y])) extra.dots.push(+x.toFixed(2), y); } } }
const own = fs.existsSync('data/style.css') ? fs.readFileSync('data/style.css', 'utf8') : '';
const parts = { OWN: own.replaceAll('</', '<\\/'), EXTRA: safe(JSON.stringify(extra)), LANG: esc(lang), TITLE: esc(d.title), CSS: font + fs.readFileSync(ml + 'maplibre-gl.css', 'utf8') + fs.readFileSync('style.css', 'utf8'), DATA: safe(JSON.stringify(d)), WORLD: safe(JSON.stringify(world)), JS: safe(js) };
let html = fs.readFileSync('index.html', 'utf8');
for (const [k, v] of Object.entries(parts)) html = html.replaceAll(`/*${k}*/`, () => v); // a function, so $& in the code stays as it is
fs.writeFileSync('globe.html', html); console.log('globe.html', (Buffer.byteLength(html) / 1e6).toFixed(1), 'MB');
