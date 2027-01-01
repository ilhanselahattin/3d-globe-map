// Point-in-polygon on Natural Earth 1:10m. Good to about 1 km, so narrow straits and harbours can be closed.
import fs from 'node:fs';
import { feature } from 'topojson-client';
import { unwrap } from './geo.js';
const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export function shapes(what) {
  const t = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-10m.json', 'utf8')), out = [];
  for (const f of feature(t, t.objects[what]).features) for (const poly of f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.coordinates || []) {
    for (let i = 0; i < poly.length; i++) poly[i] = unwrap(poly[i]); // shapes over the 180 degree line
    const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of poly[0]) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
    out.push({ id: f.id, poly, b });
  }
  return out;
}
const within = (s, x, y) => x >= s.b[0] && x <= s.b[2] && y >= s.b[1] && y <= s.b[3] && inRing(x, y, s.poly[0]) && !s.poly.slice(1).some(h => inRing(x, y, h));
export const inside = (s, x, y) => within(s, x, y) || within(s, x + 360, y) || within(s, x - 360, y);
// Edges sorted into latitude bands, so a test looks at a few hundred edges and not at every coast of the world
let bands; const B = 20;
export function onLand([x, y]) {
  if (!bands) { bands = Array.from({ length: 180 * B + 1 }, () => []); for (const s of shapes('land')) for (const off of [-360, 0, 360]) { if (s.b[2] + off < -180 || s.b[0] + off > 180) continue; for (const r of s.poly) for (let i = 1; i < r.length; i++) { const p = r[i - 1], q = r[i]; if (p[1] === q[1]) continue; for (let k = Math.floor((Math.min(p[1], q[1]) + 90) * B); k <= (Math.max(p[1], q[1]) + 90) * B; k++) bands[k]?.push(p[0] + off, p[1], q[0] + off, q[1]); } } bands = bands.map(b => Float64Array.from(b)); }
  x = ((x + 540) % 360) - 180; const e = bands[Math.floor((y + 90) * B)]; let c = false; if (!e) return false;
  for (let i = 0; i < e.length; i += 4) if ((e[i + 1] > y) !== (e[i + 3] > y) && x < (e[i + 2] - e[i]) * (y - e[i + 1]) / (e[i + 3] - e[i + 1]) + e[i]) c = !c; return c;
}
// Ship canals the coast data shows as land: west, south, east, north
const canals = [[32.1, 29.8, 32.7, 31.4], [-80.1, 8.7, -79.3, 9.5], [9.0, 53.8, 10.3, 54.5], [22.9, 37.9, 23.1, 38.0]];
export const inCanal = ([x, y]) => canals.some(c => x >= c[0] && x <= c[2] && y >= c[1] && y <= c[3]);
export const canalLines = [[[32.57, 29.90], [32.58, 30.02], [32.35, 30.35], [32.31, 30.60], [32.31, 30.95], [32.34, 31.30]], [[-79.90, 9.42], [-79.92, 9.20], [-79.68, 9.10], [-79.55, 8.90], [-79.50, 8.80]]];
