// Stops the build when a coordinate or a line cannot be right. Fix the data, not the check.
import fs from 'node:fs';
import { km } from './geo.js';
import { load, name } from './countries.js';
import { cities } from './cities.js';
import { shapes, inside, onLand, inCanal } from './land.js';
const d = JSON.parse(fs.readFileSync(process.argv[2] || 'data.json', 'utf8')), P = new Map(), bad = [], warn = [], seen = new Map(), types = d.types || {}, modes = d.modes || {}; load('en');
const borders = d.points.some(p => p.country) ? shapes('countries') : [];
for (const p of d.points) {
  if (P.has(p.id)) bad.push(`duplicate id ${p.id}`); P.set(p.id, p);
  if (!Number.isFinite(p.lon) || !Number.isFinite(p.lat) || Math.abs(p.lon) > 180 || Math.abs(p.lat) > 90) { bad.push(`${p.name}: invalid coordinate ${p.lon}, ${p.lat}`); continue; }
  const k = `${p.lon},${p.lat}`; if (seen.has(k)) (p.located ? warn : bad).push(`${p.name} and ${seen.get(k)} share one coordinate`); seen.set(k, p.name);
  if (p.type && !types[p.type]) bad.push(`${p.name}: type "${p.type}" is not in settings.json`);
  if (p.country) {
    const own = borders.filter(s => s.id === p.country);
    if (own.length && !own.some(s => inside(s, p.lon, p.lat))) {
      let near = Infinity; for (const s of own) for (const q of s.poly[0]) near = Math.min(near, km(q, [p.lon, p.lat]));
      const other = borders.find(s => inside(s, p.lon, p.lat));
      if (near > 25) bad.push(`${p.name}: ${Math.round(near)} km outside ${name(p.country, 'en')}${other ? `, in ${name(other.id, 'en') || 'another country'}` : ''}. Wrong place, or lon and lat swapped?`);
    }
  }
  const same = cities(p.name, p.country);
  if (!p.located && same.length && Math.min(...same.map(c => km(c.at, [p.lon, p.lat]))) > 60) warn.push(`${p.name}: no town with this name within 60 km. Nearest match is at ${same[0].at}`);
}
for (const r of d.routes) {
  const a = P.get(r.from), b = P.get(r.to), n = `${a?.name || r.from} - ${b?.name || r.to} (${r.mode})`;
  if (!a || !b) { bad.push(`${n}: unknown place ${a ? r.to : r.from}`); continue; }
  if (!modes[r.mode]) { bad.push(`${n}: mode "${r.mode}" is not in settings.json`); continue; }
  const direct = km([a.lon, a.lat], [b.lon, b.lat]);
  if (!r.coords) { if (!modes[r.mode].arc) warn.push(`${n}: no line, drawn as a raised arc. Say so in "sources"`); if (r.km && r.km < direct * .995) bad.push(`${n}: ${r.km} km is shorter than the straight line (${direct.toFixed(0)} km)`); continue; }
  const c = r.coords; let len = 0, run = 0, worst = 0, where;
  for (const [p, q, w] of [[c[0], a, 'start'], [c.at(-1), b, 'end']]) { const g = km(p, [q.lon, q.lat]); if (g > .5) bad.push(`${n}: ${w} is ${g.toFixed(1)} km from its place`); }
  for (let i = 1; i < c.length; i++) {
    const s = km(c[i - 1], c[i]), k = Math.max(1, Math.ceil(s / .5)); len += s;
    if (modes[r.mode].water) for (let j = 0; j < k; j++) {
      let dx = c[i][0] - c[i - 1][0]; if (dx > 180) dx -= 360; if (dx < -180) dx += 360;
      const q = [c[i - 1][0] + dx * j / k, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * j / k];
      run = onLand(q) && !inCanal(q) ? run + s / k : 0; if (run > worst) { worst = run; where = q; }
    }
  }
  if (worst > 1) { const end = Math.min(km(where, [a.lon, a.lat]), km(where, [b.lon, b.lat])) < 15; (end ? warn : bad).push(`${n}: ${worst.toFixed(1)} km in a row over land near ${where.map(v => v.toFixed(2))}${end ? '. Close to a port, where this coast data is too coarse. Look at a detailed map' : ''}`); }
  if (r.km && Math.abs(r.km - len) / len > .05) warn.push(`${n}: stated ${r.km} km, line is ${len.toFixed(0)} km`);
  if ((r.km ?? len) < direct * .995) bad.push(`${n}: shorter than the straight line (${direct.toFixed(0)} km)`);
}
const areas = new Set(), called = id => d.regions?.find(f => f.properties.id === id)?.properties.name || name(id, 'en');
for (const f of d.regions || []) for (const q of f.geometry.coordinates.flat(f.geometry.type === 'Polygon' ? 1 : 2)) if (!(Math.abs(q[0]) <= 180 && Math.abs(q[1]) <= 90)) { bad.push(`${f.properties.name}: the shape is not in degrees (WGS84)`); break; }
 for (const a of d.areas || []) { if (areas.has(a.id + '|' + a.year)) bad.push(`${called(a.id)} is in the table twice`); areas.add(a.id + '|' + a.year); if (a.value == null) warn.push(`${called(a.id)}: no value`); }
warn.forEach(x => console.log('WARN ', x)); bad.forEach(x => console.log('ERROR', x));
console.log(`${d.points.length} places, ${d.routes.length} routes, ${(d.areas || []).length} countries or regions: ${bad.length} errors, ${warn.length} warnings`);
process.exit(bad.length ? 1 : 0);
