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
