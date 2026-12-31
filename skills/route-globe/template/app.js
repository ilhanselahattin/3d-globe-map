import * as ml from 'maplibre-gl';
import worker from 'worker-text';
import { feature, mesh } from 'topojson-client';
import { greatCircle, unwrap, cumulative } from './geo.js';

ml.setWorkerUrl(URL.createObjectURL(new Blob([worker], { type: 'text/javascript' })));
const read = id => JSON.parse(document.getElementById(id).textContent), D = read('data'), W = read('world');
const $ = id => document.getElementById(id), P = new Map(D.points.map(p => [p.id, p]));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, fmt = (n, d = 0) => n.toLocaleString(undefined, { maximumFractionDigits: d });
const types = D.types || {}, typeColor = p => types[p.type]?.color || '#26343c';
const R = D.routes.map((r, i) => {
  const a = P.get(r.from), b = P.get(r.to), c = unwrap(r.coords || greatCircle([a.lon, a.lat], [b.lon, b.lat])), s = cumulative(c);
  return { ...r, i, a, b, c, s, len: s.at(-1), km: r.km ?? s.at(-1) };
});
const on = Object.fromEntries(Object.keys(D.modes).map(k => [k, true])), S = { from: null, route: null, run: null };
const shown = () => S.route ? [S.route] : R.filter(r => on[r.mode] && (!S.from || r.from === S.from || r.to === S.from));

// --- map data ---
const fc = features => ({ type: 'FeatureCollection', features });
const line = r => ({ type: 'Feature', properties: { i: r.i, color: D.modes[r.mode].color }, geometry: { type: 'LineString', coordinates: r.c } });
// world-atlas joins shapes over the 180° meridian. Unwrap each ring, or it draws a band round the whole globe.
const ring = c => { const u = unwrap(c), a = u[0], b = u.at(-1); if (Math.abs(a[0] - b[0]) > 180) u.push([b[0], -90], [a[0], -90], a); return u; };
const land = fc(feature(W, W.objects.land).features.flatMap(f => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
  .map(p => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: p.map(ring) } }))));
const lines = m => ({ type: 'MultiLineString', coordinates: m.coordinates.map(unwrap) });
const area = c => Math.abs(c.reduce((s, p, i) => s + p[0] * (c[(i + 1) % c.length][1]) - c[(i + 1) % c.length][0] * p[1], 0)) / 2;
const names = fc(feature(W, W.objects.countries).features.filter(f => f.geometry && f.properties?.name).map(f => {
  const all = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map(p => unwrap(p[0])).sort((a, b) => area(b) - area(a)), c = all[0];
  const x = c.map(p => p[0]), y = c.map(p => p[1]), mid = a => (a.reduce((m, v) => Math.min(m, v)) + a.reduce((m, v) => Math.max(m, v))) / 2;
  return { type: 'Feature', properties: { name: f.properties.name, size: area(c) }, geometry: { type: 'Point', coordinates: [mid(x), mid(y)] } };
}));
const z = (...stops) => ['interpolate', ['linear'], ['zoom'], ...stops], round = { 'line-cap': 'round', 'line-join': 'round' }, font = ['system-ui'];

// --- map ---
const phone = () => innerWidth < 760;
const pad = () => phone() ? { top: 50, left: 34, right: 34, bottom: $('panel').offsetHeight + 30 } : { top: 60, bottom: 60, left: 390, right: 80 };
const map = new ml.Map({
  container: 'map', center: [D.center?.[0] ?? 40, D.center?.[1] ?? 25], zoom: D.zoom ?? (phone() ? .8 : 1.7), minZoom: .5, maxZoom: 14, attributionControl: false,
  style: {
    version: 8, projection: { type: 'vertical-perspective' }, // 'globe' turns flat when you zoom in
    sources: {
      land: { type: 'geojson', data: land, tolerance: .2 }, coast: { type: 'geojson', data: lines(mesh(W, W.objects.land)), tolerance: .2 },
      border: { type: 'geojson', data: lines(mesh(W, W.objects.countries, (a, b) => a !== b)), tolerance: .2 }, names: { type: 'geojson', data: names },
      relief: { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 12 },
      routes: { type: 'geojson', data: fc([]), tolerance: .1 }, points: { type: 'geojson', data: fc([]) }, mover: { type: 'geojson', data: fc([]) }
    },
    layers: [
      { id: 'sea', type: 'background', paint: { 'background-color': '#a9d5e8' } },
      { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#eef0dc', 'fill-antialias': false } },
      ...(D.relief === false ? [] : [{ id: 'relief', type: 'hillshade', source: 'relief', paint: { 'hillshade-exaggeration': z(0, .25, 6, .4, 12, .25), 'hillshade-shadow-color': '#5a665c', 'hillshade-highlight-color': '#fff', 'hillshade-accent-color': '#7d8a7a' } }]),
      { id: 'coast', type: 'line', source: 'coast', paint: { 'line-color': '#5f9fbb', 'line-width': z(1, .4, 6, 1, 12, 1.6) } },
      { id: 'border', type: 'line', source: 'border', paint: { 'line-color': '#8d7f92', 'line-width': z(1, .4, 6, 1.1, 12, 2) } },
      { id: 'names', type: 'symbol', source: 'names', maxzoom: 7, layout: { 'text-field': ['get', 'name'], 'text-font': font, 'text-size': z(1, 10, 6, 17), 'text-transform': 'uppercase', 'text-letter-spacing': .08, 'text-max-width': 7, 'symbol-sort-key': ['-', 0, ['get', 'size']], 'text-padding': 8 }, paint: { 'text-color': '#5e5568', 'text-opacity': .75, 'text-halo-color': '#ffffffcc', 'text-halo-width': 1.3 } },
      { id: 'route-case', type: 'line', source: 'routes', layout: round, paint: { 'line-color': '#fff', 'line-width': z(1, 3.2, 6, 6, 12, 9) } },
      { id: 'route', type: 'line', source: 'routes', layout: round, paint: { 'line-color': ['get', 'color'], 'line-width': z(1, 1.6, 6, 3.4, 12, 6) } },
      { id: 'dot', type: 'circle', source: 'points', paint: { 'circle-radius': z(1, ['case', ['get', 'main'], 6, 4], 6, ['case', ['get', 'main'], 11, 7.5]), 'circle-color': ['get', 'color'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } },
      { id: 'label', type: 'symbol', source: 'points', layout: { 'text-field': ['get', 'text'], 'text-font': font, 'text-size': ['case', ['get', 'main'], 17, 13.5], 'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': .9, 'text-justify': 'auto', 'symbol-sort-key': ['case', ['get', 'main'], 0, 1] }, paint: { 'text-color': '#10202a', 'text-halo-color': '#fff', 'text-halo-width': 2 } },
      { id: 'mover', type: 'circle', source: 'mover', paint: { 'circle-radius': 8, 'circle-color': '#fff', 'circle-stroke-width': 5, 'circle-stroke-color': ['get', 'color'] } }
    ]
  }
});
const at = (r, d) => { let i = 1; while (i < r.s.length - 1 && r.s[i] < d) i++; const t = Math.min(1, (d - r.s[i - 1]) / (r.s[i] - r.s[i - 1] || 1)); return [0, 1].map(j => r.c[i - 1][j] + (r.c[i][j] - r.c[i - 1][j]) * t); };
function fit(rs) {
  if (!rs.length) return;
  const all = rs.flatMap(r => r.c), m = (j, f) => all.reduce((v, p) => f(v, p[j]), all[0][j]), keep = map.getPadding();
  // Set padding on the map and pass 0 here. Passing it in both places counts it twice.
  map.setPadding(pad()); const cam = map.cameraForBounds([[m(0, Math.min), m(1, Math.min)], [m(0, Math.max), m(1, Math.max)]], { padding: 0, maxZoom: 9 }); map.setPadding(keep);
  map.easeTo({ ...cam, padding: pad(), pitch: 0, bearing: 0, duration: still ? 0 : 1200 });
}

// --- panel ---
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const button = (cls, text, go) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = go; return b; };
const co2 = r => { const f = D.modes[r.mode].factor; return f == null ? null : r.km * f; };
const hasCo2 = Object.values(D.modes).some(m => m.factor != null);
function draw() {
  const rs = shown(), near = new Map(rs.flatMap(r => [[r.a.id, r], [r.b.id, r]]));
  map.getSource('routes').setData(fc(rs.map(line)));
  map.getSource('points').setData(fc(D.points.filter(p => near.has(p.id)).map(p => {
    const main = !!S.route || p.id === S.from, km = S.from && p.id !== S.from ? `\n${fmt(near.get(p.id).km)} km` : '';
    return { type: 'Feature', properties: { id: p.id, main, color: typeColor(p), text: p.name + km }, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } };
  })));
  $('from').value = S.from || ''; $('legend').hidden = !!S.from; $('load').parentElement.hidden = !hasCo2 || !S.route;
  const box = $('out'); box.replaceChildren();
  if (S.route) {
    const r = S.route, m = D.modes[r.mode], load = Number($('load').value) || 0;
    box.append(el('h2', '', `${r.a.name} – ${r.b.name}`), el('p', 'big', `${fmt(r.km)} km`), el('p', '', m.label));
    if (co2(r) != null) box.append(el('p', '', `${fmt(co2(r) * load, 1)} kg CO₂e for ${fmt(load, 1)} ${D.unit}`));
    if (r.source) box.append(el('p', 'note', `Source: ${r.source}`));
    box.append(el('p', 'progress'), button('go', S.run ? 'Stop' : 'Follow the route', () => S.run ? stop(true) : follow()), button('', 'Back', () => select(S.from)));
  } else if (S.from) {
    box.append(el('h2', '', P.get(S.from).name));
    for (const r of [...rs].sort((a, b) => a.km - b.km)) { const b = button('row', null, () => pick(r)); b.style.setProperty('--c', D.modes[r.mode].color); b.append(el('span', '', (r.from === S.from ? r.b : r.a).name), el('b', '', `${fmt(r.km)} km`)); box.append(b); }
    box.append(button('', 'Back', () => select(null)));
  }
}
function legend() {
  const box = $('legend'); box.replaceChildren(el('h2', '', 'Routes'));
  for (const [k, m] of Object.entries(D.modes)) { const b = button('key', null, () => { on[k] = !on[k]; legend(); draw(); }); b.setAttribute('aria-pressed', on[k]); b.style.setProperty('--c', m.color); b.append(el('i', 'bar'), el('span', '', m.label), el('small', '', fmt(R.filter(r => r.mode === k).length))); box.append(b); }
  if (Object.keys(types).length) box.append(el('h2', '', 'Places'));
  for (const [k, t] of Object.entries(types)) { const d = el('div', 'key'); d.style.setProperty('--c', t.color); d.append(el('i', 'dot'), el('span', '', t.label), el('small', '', fmt(D.points.filter(p => p.type === k).length))); box.append(d); }
}
function select(id) { stop(); S.from = id || null; S.route = null; draw(); if (id) fit(shown()); else map.easeTo({ zoom: phone() ? .8 : 1.7, pitch: 0, bearing: 0, padding: pad(), duration: still ? 0 : 1200 }); }
function pick(r) { stop(); if (r.from !== S.from && r.to !== S.from) S.from = r.from; S.route = r; draw(); fit([r]); }

// --- follow mode ---
function follow() { S.run = { d: 0, t: performance.now() }; draw(); requestAnimationFrame(step); }
function stop(back) { if (!S.run) return; S.run = null; map.getSource('mover').setData(fc([])); if (back) { draw(); fit([S.route]); } }
function step(t) {
  if (!S.run) return;
  const r = S.route, q = S.run; q.d = Math.min(r.len, q.d + (t - q.t) / 1000 * r.len / 40); q.t = t; // 40 s for any route
  const c = at(r, q.d);
  map.getSource('mover').setData(fc([{ type: 'Feature', properties: { color: D.modes[r.mode].color }, geometry: { type: 'Point', coordinates: c } }]));
  map.jumpTo({ center: c, zoom: Math.max(2.4, Math.min(8, 8.5 - Math.log2(r.len / 400) * .9)), pitch: 45, padding: pad() });
  document.querySelector('.progress').textContent = `${fmt(q.d / r.len * r.km)} of ${fmt(r.km)} km`;
  if (q.d < r.len) requestAnimationFrame(step);
}

// --- table and CSV ---
const cols = [['From', r => r.a.name], ['To', r => r.b.name], ['Mode', r => D.modes[r.mode].label], ['km', r => r.km], ...(hasCo2 ? [[`kg CO₂e per ${D.unit}`, co2]] : []), ['Source', r => r.source || '']];
const rows = () => { const q = $('find').value.trim().toLowerCase(); return R.filter(r => on[r.mode] && (!S.from || r.from === S.from || r.to === S.from) && cols.some(c => String(c[1](r)).toLowerCase().includes(q))); };
function table() {
  const t = $('rows'), head = el('tr'); cols.forEach(c => head.append(el('th', '', c[0]))); t.tHead.replaceChildren(head);
  t.tBodies[0].replaceChildren(...rows().map(r => { const tr = el('tr'); cols.forEach(([, f]) => { const v = f(r); tr.append(el('td', typeof v === 'number' ? 'n' : '', typeof v === 'number' ? fmt(v, 1) : v ?? '')); }); tr.tabIndex = 0; tr.onclick = () => { $('table').close(); pick(r); }; tr.onkeydown = e => e.key === 'Enter' && tr.onclick(); return tr; }));
}
$('data-open').onclick = () => { table(); $('table').showModal(); }; $('data-close').onclick = () => $('table').close(); $('find').oninput = table;
$('csv').onclick = () => {
  const q = v => { let s = typeof v === 'number' ? String(Math.round(v * 10) / 10) : String(v ?? ''); if (typeof v !== 'number' && /^[=+\-@]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
  const a = el('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + [cols.map(c => c[0]), ...rows().map(r => cols.map(c => c[1](r)))].map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'routes.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

// --- pointer ---
const hit = (p, layer, d) => map.queryRenderedFeatures([[p.x - d, p.y - d], [p.x + d, p.y + d]], { layers: [layer] })[0]?.properties;
map.on('click', e => {
  if (S.run) return;
  const p = hit(e.point, 'dot', 8);
  if (p) { const r = S.from && !S.route && p.id !== S.from && shown().find(r => r.from === p.id || r.to === p.id); return r ? pick(r) : select(p.id); }
  const l = !S.route && hit(e.point, 'route', 6); if (l) pick(R[l.i]);
});
map.on('mousemove', e => { map.getCanvas().style.cursor = !S.run && (hit(e.point, 'dot', 8) || hit(e.point, 'route', 6)) ? 'pointer' : ''; });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('table').open) S.run ? stop(true) : S.route ? select(S.from) : S.from && select(null); });

$('title').textContent = document.title = D.title; $('sources').textContent = D.sources || ''; $('load-name').textContent = `Load (${D.unit})`;
for (const p of [...D.points].sort((a, b) => a.name.localeCompare(b.name))) $('from').append(new Option(p.name, p.id));
$('from').onchange = e => select(e.target.value); $('load').oninput = () => S.route && !S.run && draw();
map.addControl(new ml.NavigationControl(), 'top-right');
map.on('error', e => { if (e.sourceId === 'relief') { if (map.getLayer('relief')) map.setLayoutProperty('relief', 'visibility', 'none'); } else console.error(e.error); }); // offline: no relief
map.once('style.load', () => { map.setPadding(pad()); legend(); draw(); document.body.classList.add('ready'); }); // not 'load', which waits for every tile
window.globe = { map, R, P, S, select, pick, follow };
