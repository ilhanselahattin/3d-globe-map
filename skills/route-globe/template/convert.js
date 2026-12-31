// data/points.csv + data/routes.csv + data/lines.geojson (optional) + data/settings.json -> data.json
import fs from 'node:fs';
const dir = process.argv[2] || 'data', at = f => `${dir}/${f}`;
function csv(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''), head = text.slice(0, text.indexOf('\n'));
  const sep = [',', ';', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0], rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const names = rows.shift().map(s => s.trim());
  return { sep, rows: rows.filter(r => r.some(s => s.trim())).map(r => Object.fromEntries(names.map((n, i) => [n, (r[i] ?? '').trim()]))) };
}
// "1.234,5" is only unambiguous in files that use ; or tab, where the comma is the decimal mark.
const num = (s, sep) => s === '' || s == null ? undefined : Number(sep === ',' ? s : s.includes(',') ? s.replaceAll('.', '').replace(',', '.') : s);
const p = csv(at('points.csv')), r = csv(at('routes.csv')), lines = new Map();
if (fs.existsSync(at('lines.geojson')))
  for (const f of JSON.parse(fs.readFileSync(at('lines.geojson'))).features) {
    if (f.geometry?.type !== 'LineString') throw new Error('lines.geojson: only LineString is supported, join the parts first');
    const { from, to, mode } = f.properties; lines.set([from, to, mode].join('|'), f.geometry.coordinates.map(c => c.slice(0, 2)));
  }
const data = {
  ...JSON.parse(fs.readFileSync(at('settings.json'))),
  points: p.rows.map(x => ({ id: x.id, name: x.name || x.id, type: x.type || undefined, lon: num(x.lon, p.sep), lat: num(x.lat, p.sep) })),
  routes: r.rows.map(x => { const k = [x.from, x.to, x.mode].join('|'), coords = lines.get(k); lines.delete(k); return { from: x.from, to: x.to, mode: x.mode, km: num(x.km, r.sep), source: x.source || undefined, coords }; })
};
for (const k of lines.keys()) console.log('WARN  line without a route:', k);
fs.writeFileSync('data.json', JSON.stringify(data, null, 1)); console.log(`data.json: ${data.points.length} points, ${data.routes.length} routes`);
