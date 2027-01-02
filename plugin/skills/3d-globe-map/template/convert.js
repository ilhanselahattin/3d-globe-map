// data/ -> data.json. Tables: points, routes, countries, regions, each as a .csv file or as a sheet of one .xlsx file.
// Shapes: lines.geojson for routes, regions.geojson for regions. settings.json is the only file that must be there.
import fs from 'node:fs';
import { csv, sheets } from './csv.js';
import { load, numeric } from './countries.js';
const dir = process.argv[2] || 'data', at = f => `${dir}/${f}`, has = f => fs.existsSync(at(f));
const settings = JSON.parse(fs.readFileSync(at('settings.json'), 'utf8')), lang = settings.language || 'en'; load(lang);
const books = fs.readdirSync(dir).filter(f => /\.xlsx$/i.test(f) && !f.startsWith('~')); if (books.length > 1) throw new Error(`Keep one .xlsx file in ${dir}: ${books.join(', ')}`);
const book = books[0] ? await sheets(at(books[0])) : {}, open = t => has(`${t}.csv`) ? csv(at(`${t}.csv`)) : book[t] ? book[t]() : { list: [], number: () => undefined };
const p = open('points'), r = open('routes'), c = open('countries'), g = open('regions');
for (const k of Object.keys(book)) if (!['points', 'routes', 'countries', 'regions'].includes(k)) console.log(`WARN  sheet "${k}" is not used. Name it points, routes, countries or regions`);
const shape = new Map(), cut = q => typeof q[0] === 'number' ? q.slice(0, 2).map(v => Math.round(v * 1e4) / 1e4) : q.map(cut);
if (has('regions.geojson')) for (const f of JSON.parse(fs.readFileSync(at('regions.geojson'), 'utf8')).features) {
  const q = f.properties || {}, id = String(f.id ?? q.id ?? q.name ?? ''); if (!/Polygon$/.test(f.geometry?.type) || !id) throw new Error('regions.geojson: every shape must be a Polygon or MultiPolygon with an id or a name');
  shape.set(id, { type: 'Feature', properties: { id: `r:${id}`, name: String(q.name ?? id) }, geometry: { type: f.geometry.type, coordinates: cut(f.geometry.coordinates) } });
}
const same = s => s.toLocaleLowerCase(lang), region = s => { const k = shape.has(s) ? s : [...shape].find(([, f]) => same(f.properties.name) === same(s))?.[0]; if (k == null) throw new Error(`regions: "${s}" is not in regions.geojson`); return `r:${k}`; };
const lines = new Map();
if (has('lines.geojson')) for (const f of JSON.parse(fs.readFileSync(at('lines.geojson'), 'utf8')).features) {
  if (f.geometry?.type !== 'LineString') throw new Error('lines.geojson: only LineString is supported, join the parts first');
  const { from, to, mode } = f.properties; lines.set([from, to, mode].join('|'), f.geometry.coordinates.map(q => q.slice(0, 2)));
}
const country = (s, where) => { if (!s) return undefined; const id = numeric(s, lang); if (!id) throw new Error(`${where}: unknown country "${s}". Use an ISO code such as DE or DEU.`); return id; };
const extra = (x, t) => ({ value: t.number(x.value, 'value'), year: t.number(x.year, 'year'), text: x.text || undefined, url: /^https?:\/\//.test(x.url || '') ? x.url : undefined });
const data = {
  ...settings,
  points: p.list.map(x => ({ id: x.id || x.name, name: x.name || x.id, type: x.type || undefined, country: country(x.country, x.name || x.id), lon: p.number(x.lon, 'lon'), lat: p.number(x.lat, 'lat'), ...extra(x, p) })),
  routes: r.list.map(x => { const k = [x.from, x.to, x.mode].join('|'), coords = lines.get(k); lines.delete(k); return { from: x.from, to: x.to, mode: x.mode, km: r.number(x.km, 'km'), source: x.source || undefined, coords, ...extra(x, r) }; }),
  areas: [...c.list.map(x => ({ id: country(x.country, 'countries'), ...extra(x, c) })), ...g.list.map(x => ({ id: region(x.region || x.id || x.name), ...extra(x, g) }))],
  ...(shape.size ? { regions: [...shape.values()] } : {})
};
// A place with one row per year becomes one place with a series. Rows that contradict each other stay, and check.js reports them.
const groups = new Map(); for (const p of data.points) groups.set(p.id, [...(groups.get(p.id) || []), p]); data.points = [...groups.values()].flatMap(g => {
  const one = k => new Set(g.map(p => p[k]).filter(v => v != null)).size < 2; if (g.length < 2 || g.some(p => p.year == null) || new Set(g.map(p => p.year)).size < g.length || !['name', 'type', 'country', 'lon', 'lat'].every(one)) return g;
  g.sort((a, b) => a.year - b.year); return [{ ...Object.assign({}, ...g.map(p => JSON.parse(JSON.stringify(p)))), year: g[0].year, series: g.map(p => ({ year: p.year, value: p.value, text: p.text })) }];
});
for (const k of lines.keys()) console.log('WARN  line without a route:', k);
if (!data.points.length && !data.areas.length) throw new Error('No data: add points, countries or regions');
fs.writeFileSync('data.json', JSON.stringify(data, null, 1));
console.log(`data.json: ${data.points.length} places, ${data.routes.length} routes, ${data.areas.length} countries or regions`);
