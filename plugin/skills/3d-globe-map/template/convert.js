// data/ (points.csv, routes.csv, lines.geojson, countries.csv, settings.json) -> data.json. Every file but settings.json is optional.
import fs from 'node:fs';
import { csv } from './csv.js';
import { load, numeric } from './countries.js';
const dir = process.argv[2] || 'data', at = f => `${dir}/${f}`, has = f => fs.existsSync(at(f));
const settings = JSON.parse(fs.readFileSync(at('settings.json'), 'utf8')), lang = settings.language || 'en'; load(lang);
const empty = { list: [], number: () => undefined }, p = has('points.csv') ? csv(at('points.csv')) : empty, r = has('routes.csv') ? csv(at('routes.csv')) : empty, c = has('countries.csv') ? csv(at('countries.csv')) : empty;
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
  areas: c.list.map(x => ({ id: country(x.country, 'countries.csv'), ...extra(x, c) }))
};
for (const k of lines.keys()) console.log('WARN  line without a route:', k);
if (!data.points.length && !data.areas.length) throw new Error('No data: add points.csv or countries.csv');
fs.writeFileSync('data.json', JSON.stringify(data, null, 1));
console.log(`data.json: ${data.points.length} places, ${data.routes.length} routes, ${data.areas.length} countries`);
