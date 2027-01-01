const R = 6371.0088, rad = Math.PI / 180;
export const km = (a, b) => {
  const h = Math.sin((b[1] - a[1]) * rad / 2) ** 2 +
    Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin((b[0] - a[0]) * rad / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};
const vec = ([x, y]) => [Math.cos(y * rad) * Math.cos(x * rad), Math.cos(y * rad) * Math.sin(x * rad), Math.sin(y * rad)];
export function greatCircle(a, b, stepKm = 50) {
  const n = Math.max(2, Math.ceil(km(a, b) / stepKm)), w = km(a, b) / R, p = vec(a), q = vec(b), out = [];
  for (let i = 0; i <= n; i++) {
    const s = w ? Math.sin((1 - i / n) * w) / Math.sin(w) : 1, t = w ? Math.sin(i / n * w) / Math.sin(w) : 0;
    const v = p.map((c, j) => c * s + q[j] * t);
    out.push([Math.atan2(v[1], v[0]) / rad, Math.atan2(v[2], Math.hypot(v[0], v[1])) / rad]);
  }
  out[0] = a; out[n] = b;
  return out;
}
// Keep longitudes continuous, so a line over the 180° meridian does not wrap round the world.
export function unwrap(c) {
  const out = [c[0].slice()];
  for (let i = 1; i < c.length; i++) {
    let x = c[i][0]; const prev = out[i - 1][0];
    while (x - prev > 180) x -= 360;
    while (x - prev < -180) x += 360;
    out.push([x, c[i][1]]);
  }
  return out;
}
export const cumulative = c => c.reduce((s, p, i) => (s.push(i ? s[i - 1] + km(c[i - 1], p) : 0), s), []);
// Routes that share a road or sea lane become one line with a count. Hundreds of stacked lines are unreadable and slow.
export function network(routes) {
  const seg = new Map(), next = new Map(), key = (a, b) => a < b ? a + '|' + b : b + '|' + a, link = (a, b) => (next.get(a) || next.set(a, new Set()).get(a)).add(b), out = [], done = new Set();
  for (const r of routes) for (let i = 1; i < r.c.length; i++) { const a = r.c[i - 1].join(), b = r.c[i].join(), k = key(a, b); if (a === b) continue; const s = seg.get(k); if (!s) { seg.set(k, { n: 1, i: r.i, last: r.i }); link(a, b); link(b, a); } else if (s.last !== r.i) { s.n++; s.last = r.i; } }
  const node = a => { const n = [...next.get(a)]; return n.length !== 2 || seg.get(key(a, n[0])).n !== seg.get(key(a, n[1])).n; };
  const walk = (a, b) => { const s = seg.get(key(a, b)), path = [a, b]; done.add(key(a, b)); while (!node(b)) { const c = [...next.get(b)].find(q => q !== a); if (c == null || done.has(key(b, c))) break; done.add(key(b, c)); path.push(c); a = b; b = c; } out.push({ n: s.n, i: s.i, c: path.map(p => p.split(',').map(Number)) }); };
  for (const a of next.keys()) if (node(a)) for (const b of next.get(a)) if (!done.has(key(a, b))) walk(a, b);
  for (const k of seg.keys()) if (!done.has(k)) walk(...k.split('|'));
  return out;
}
