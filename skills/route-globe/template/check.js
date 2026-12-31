import fs from 'node:fs';
import { feature } from 'topojson-client';
import { km } from './geo.js';
const d = JSON.parse(fs.readFileSync(process.argv[2] || 'data.json')), P = new Map(), bad = [], warn = [], seen = new Map();
for (const p of d.points) {
  if (P.has(p.id)) bad.push(`duplicate id ${p.id}`);
  P.set(p.id, p);
  if (!Number.isFinite(p.lon) || !Number.isFinite(p.lat) || Math.abs(p.lon) > 180 || Math.abs(p.lat) > 90) bad.push(`invalid coordinate ${p.id}`);
  const k = `${p.lon},${p.lat}`;
  if (seen.has(k)) bad.push(`${p.name} and ${seen.get(k)} share one coordinate`);
  seen.set(k, p.name);
}
const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/land-10m.json')), rings = [];
for (const f of feature(topo, topo.objects.land).features)
  for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
    const xs = poly[0].map(q => q[0]), ys = poly[0].map(q => q[1]), m = (g, a) => a.reduce((s, v) => g(s, v));
    rings.push({ poly, b: [m(Math.min, xs), m(Math.min, ys), m(Math.max, xs), m(Math.max, ys)] });
  }
const inside = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const land = ([x, y]) => { x = ((x + 540) % 360) - 180; return rings.some(({ poly, b }) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && inside(x, y, poly[0]) && !poly.slice(1).some(h => inside(x, y, h))); };
for (const r of d.routes) {
  const a = P.get(r.from), b = P.get(r.to), n = `${r.from}-${r.to} (${r.mode})`;
  if (!a || !b) { bad.push(`${n}: unknown point`); continue; }
  if (!d.modes[r.mode]) { bad.push(`${n}: unknown mode`); continue; }
  const direct = km([a.lon, a.lat], [b.lon, b.lat]);
  if (!r.coords) { if (r.mode !== 'air') warn.push(`${n}: no coords, a great circle will be drawn`); continue; }
  const c = r.coords; let len = 0, run = 0, worst = 0, where;
  for (const [p, q, w] of [[c[0], a, 'start'], [c.at(-1), b, 'end']]) { const g = km(p, [q.lon, q.lat]); if (g > 0.5) bad.push(`${n}: ${w} is ${g.toFixed(1)} km from its point`); }
  for (let i = 1; i < c.length; i++) {
    const s = km(c[i - 1], c[i]), k = Math.max(1, Math.ceil(s / 0.5)); len += s;
    if (r.mode === 'sea') for (let j = 0; j < k; j++) {
      let dx = c[i][0] - c[i - 1][0]; if (dx > 180) dx -= 360; if (dx < -180) dx += 360;
      const q = [c[i - 1][0] + dx * j / k, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * j / k];
      run = land(q) ? run + s / k : 0; if (run > worst) { worst = run; where = q.map(v => v.toFixed(2)); }
    }
  }
  if (worst > 1) bad.push(`${n}: ${worst.toFixed(1)} km in a row over land, near ${where}`);
  if (r.km && Math.abs(r.km - len) / len > 0.05) warn.push(`${n}: stated ${r.km} km, line is ${len.toFixed(0)} km`);
  if ((r.km ?? len) < direct * 0.995) bad.push(`${n}: shorter than the great circle (${direct.toFixed(0)} km)`);
}
warn.forEach(x => console.log('WARN ', x)); bad.forEach(x => console.log('ERROR', x));
console.log(`${d.points.length} points, ${d.routes.length} routes, ${bad.length} errors, ${warn.length} warnings`);
process.exit(bad.length ? 1 : 0);
