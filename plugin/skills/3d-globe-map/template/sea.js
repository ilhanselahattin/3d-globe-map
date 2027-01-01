// Draws sea routes that have no line yet. The open sea comes from the searoute network (Eurostat). That network is
// coarse: it joins ports with a straight line and cuts corners of land. Both are redrawn here on a grid of water cells.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { km, unwrap } from './geo.js';
import { shapes, onLand, inCanal, canalLines } from './land.js';
const d = JSON.parse(fs.readFileSync('data.json', 'utf8')), P = new Map(d.points.map(p => [p.id, p]));
const todo = d.routes.filter(r => d.modes?.[r.mode]?.water && !r.coords && P.has(r.from) && P.has(r.to));
if (!todo.length) process.exit(0);
const log = console.log;
const searoute = createRequire(import.meta.url)('searoute-js'), pt = c => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: c } });
const land = shapes('land'), turn = x => Math.round(x / 360) * 360, blocked = q => onLand(q) && !inCanal(q);

// Water cells of a box, with the shortest way over water from one start point to every cell
function grid(west, south, east, north, start, stop) {
  const lat = (south + north) / 2, cos = Math.max(.2, Math.cos(lat * Math.PI / 180)), step = Math.max(.01, (north - south) / 700, (east - west) * cos / 700), sx = step / cos, n = Math.ceil((east - west) / sx) + 1, m = Math.ceil((north - south) / step) + 1, shift = turn((west + east) / 2);
  const water = new Uint8Array(n * m).fill(1), at = c => [west + (c % n) * sx, south + Math.floor(c / n) * step], find = ([x, y]) => { const i = Math.round((x - west) / sx), j = Math.round((y - south) / step); return i < 0 || j < 0 || i >= n || j >= m ? -1 : j * n + i; };
  for (const off of [shift - 360, shift, shift + 360]) for (const s of land) {
    if (s.b[2] + off < west || s.b[0] + off > east || s.b[3] < south || s.b[1] > north) continue;
    for (let j = Math.max(0, Math.ceil((s.b[1] - south) / step)); j <= Math.min(m - 1, (s.b[3] - south) / step); j++) { // fill one row at a time
      const y = south + j * step, xs = []; for (const r of s.poly) for (let i = 0, k = r.length - 1; i < r.length; k = i++) if ((r[i][1] > y) !== (r[k][1] > y)) xs.push((r[k][0] - r[i][0]) * (y - r[i][1]) / (r[k][1] - r[i][1]) + r[i][0] + off);
      xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.max(0, Math.ceil((xs[q] - west) / sx)); i <= Math.min(n - 1, (xs[q + 1] - west) / sx); i++) water[j * n + i] = 0;
    }
  }
  for (const l of canalLines) for (let i = 1; i < l.length; i++) { const k = Math.ceil(km(l[i - 1], l[i]) / .4); for (let q = 0; q <= k; q++) { const c = find([l[i - 1][0] + (l[i][0] - l[i - 1][0]) * q / k + shift, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * q / k]); if (c >= 0) { water[c] = 1; if (c + 1 < water.length) water[c + 1] = 1; } } }
  const nearest = q => { const c = find(q); if (c < 0) return -1; if (water[c]) return c; const x = c % n, y = Math.floor(c / n), max = Math.ceil(15 / (step * 111)); let best = Infinity, out = -1; for (let j = -max; j <= max; j++) for (let i = -max; i <= max; i++) { const a = x + i, b = y + j, h = Math.hypot(i, j); if (a >= 0 && b >= 0 && a < n && b < m && water[b * n + a] && h < best) { best = h; out = b * n + a; } } return out; };
  const dist = new Float64Array(n * m).fill(Infinity), from = new Int32Array(n * m).fill(-1), heap = [], cell = step * 111.195;
  const push = (v, c) => { let i = heap.length; while (i && heap[(i - 1) >> 1][0] > v) { heap[i] = heap[(i - 1) >> 1]; i = (i - 1) >> 1; } heap[i] = [v, c]; };
  const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
  const s = nearest(start), goal = stop ? nearest(stop) : -1; if (s >= 0) { dist[s] = 0; push(0, s); }
  while (heap.length) { const [v, c] = pop(); if (c === goal) break; if (v > dist[c]) continue; const x = c % n, y = Math.floor(c / n); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = x + i, b = y + j, k = b * n + a; if ((!i && !j) || a < 0 || b < 0 || a >= n || b >= m || !water[k]) continue; const w = v + cell * Math.hypot(i, j); if (w < dist[k]) { dist[k] = w; from[k] = c; push(w, k); } } }
  return { dist, find, goal, path: c => { const o = []; for (; c >= 0; c = from[c]) o.push(at(c)); return o.reverse(); } };
}
const clear = (a, b) => { const k = Math.ceil(km(a, b) / .5); for (let i = 1; i < k; i++) if (blocked([a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k])) return false; return true; };
function straighten(c) { const o = [c[0]]; let i = 0; while (i < c.length - 1) { let j = Math.min(c.length - 1, i + 256); while (j > i + 1 && !clear(c[i], c[j])) j = i + Math.max(1, (j - i) >> 1); o.push(c[j]); i = j; } return o; }
function dense(c, every) { const o = [c[0]]; for (let i = 1; i < c.length; i++) { const a = c[i - 1], b = c[i], k = Math.max(1, Math.ceil(km(a, b) / every)); for (let q = 1; q < k; q++) o.push([a[0] + (b[0] - a[0]) * q / k, a[1] + (b[1] - a[1]) * q / k]); o.push(b); } return o; }
// Leave the port over water and meet the network where the whole trip is shortest
const ports = new Map();
function leave(p, line) {
  const x = p.lon + turn(line[0][0] - p.lon), key = `${p.id}|${x}`; if (!ports.has(key)) ports.set(key, grid(x - 4, Math.max(-80, p.lat - 3.5), x + 4, Math.min(84, p.lat + 3.5), [x, p.lat]));
  const g = ports.get(key), c = dense(line, 15), rest = new Array(c.length).fill(0); for (let i = c.length - 2; i >= 0; i--) rest[i] = rest[i + 1] + km(c[i], c[i + 1]);
  let best = Infinity, at = -1, cell; c.forEach((q, i) => { const k = g.find(q); if (k >= 0 && g.dist[k] + rest[i] < best) { best = g.dist[k] + rest[i]; at = i; cell = k; } });
  return at < 0 ? line : [[x, p.lat], ...straighten(g.path(cell)), ...line.slice(after(line, c, at + 1))];
}
// Index of the first point of the line that comes after position `at` of its dense version
function after(line, c, at) { let k = at; while (k < c.length && !line.includes(c[k])) k++; return k < c.length ? line.indexOf(c[k]) : line.length - 1; }
// Redraw every stretch that still crosses land
function repair(line) {
  const c = dense(line, 2), bad = c.map(blocked), keep = new Set(line.map(String)), o = []; let i = 0;
  while (i < c.length) {
    if (!bad[i] || i < 8 || i > c.length - 9) { o.push(c[i++]); continue; }
    let a = i, b = i; while (b < c.length - 1 && (bad[b] || bad.slice(b, b + 20).some(Boolean))) b++;
    a = Math.max(0, a - 12); b = Math.min(c.length - 1, b + 12); while (a && bad[a]) a--; while (b < c.length - 1 && bad[b]) b++;
    const m = Math.max(1.2, km(c[a], c[b]) / 111 * .5), part = c.slice(a, b + 1), x = part.map(q => q[0]), y = part.map(q => q[1]), g = grid(Math.min(...x) - m, Math.max(-85, Math.min(...y) - m), Math.max(...x) + m, Math.min(85, Math.max(...y) + m), c[a], c[b]);
    if (g.goal < 0 || !Number.isFinite(g.dist[g.goal])) { o.push(c[i++]); while (i < c.length && bad[i]) o.push(c[i++]); continue; }
    o.length = Math.min(o.length, Math.max(0, o.length - (i - a))); const p = straighten([c[a], ...g.path(g.goal), c[b]]); p.forEach(q => keep.add(String(q))); o.push(...p); i = b + 1;
  }
  return o.filter((q, j) => !j || j === o.length - 1 || keep.has(String(q)));
}

for (const r of todo) {
  const a = P.get(r.from), b = P.get(r.to); let s; console.log = () => { }; try { s = searoute(pt([a.lon, a.lat]), pt([b.lon, b.lat]), 'kilometers'); } catch { } console.log = log;
  let c = s?.geometry?.coordinates; if (!c?.length) { log(`WARN  ${a.name} - ${b.name}: no sea route found`); continue; }
  c = leave(a, unwrap(c)); c = leave(b, c.slice().reverse()).reverse(); c = repair(unwrap(c));
  c[0] = [a.lon + turn(c[0][0] - a.lon), a.lat]; c[c.length - 1] = [b.lon + turn(c.at(-1)[0] - b.lon), b.lat];
  r.coords = c.map(q => q.map(v => Math.round(v * 1e5) / 1e5)); r.made = true; r.source ||= 'Shortest path on the Eurostat sea network';
  let len = 0; for (let i = 1; i < c.length; i++) len += km(c[i - 1], c[i]); log(`SEA   ${a.name} - ${b.name}: ${Math.round(len)} km`);
}
fs.writeFileSync('data.json', JSON.stringify(d, null, 1));
