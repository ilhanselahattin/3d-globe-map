import * as ml from 'maplibre-gl';
import worker from 'worker-text';
import { feature, mesh } from 'topojson-client';
import { greatCircle, unwrap, cumulative, network } from './geo.js';
import { themes, icons } from './theme.js';
import { layer as arcLayer, prepare, at, vec } from './arcs.js';
import { words } from './text.js';

ml.setWorkerUrl(URL.createObjectURL(new Blob([worker], { type: 'text/javascript' })));
const $ = id => document.getElementById(id), read = id => JSON.parse($(id).textContent), D = read('data'), W = read('world');
const lang = D.language || 'en', X = words(lang, D.text), theme = { ...themes[D.theme] || themes.dark, ...D.colors }, dark = (D.look?.base || theme.base) !== 'light', look = { surface: 'plain', panel: 'glass', side: 'left', radius: 24, lines: 'solid', lineWidth: 1, points: 'dot', labels: 'upper', grid: true, borders: true, ...theme.look, ...D.look }, extra = read('extra');
// --- look ---
const root = document.body.style, ui = { ...theme.ui, ...D.look?.ui }, photo = !!extra.picture || !!look.tiles, css = (k, v) => v && root.setProperty(k, v), alpha = (c, a) => /^#[0-9a-f]{6}$/i.test(c) ? c + a : c;
document.body.classList.toggle('light', !dark); document.body.classList.add(`p-${look.panel}`); document.body.classList.toggle('right', look.side === 'right'); document.body.classList.toggle('own', look.radius !== 24);
css('--font', `'${extra.font}'`); css('--r', `${look.radius}px`);
if (ui.ink) { css('--ink', ui.ink); css('--go-ink', ui.panel); css('--line', alpha(ui.ink, '26')); css('--soft', alpha(ui.ink, '12')); css('--hover', alpha(ui.ink, '2b')); } css('--mut', ui.mut); css('--solid', ui.panel); css('--glass', ui.panel && alpha(ui.panel, 'a8')); css('--go', ui.accent);
if (ui.accent) { const n = [1, 3, 5].map(i => parseInt(ui.accent.slice(i, i + 2), 16)); css('--go-ink', n[0] * .3 + n[1] * .59 + n[2] * .11 > 140 ? '#111111' : '#ffffff'); }
const starry = () => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1400; c.height = 1000; g.fillStyle = '#04060c'; g.fillRect(0, 0, 1400, 1000); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { g.globalAlpha = .15 + r() * .75; g.fillStyle = '#fff'; g.beginPath(); g.arc(r() * 1400, r() * 1000, .3 + r() ** 4 * 1.3, 0, 7); g.fill(); } return `#04060c url(${c.toDataURL()})`; };
css('--space', ui.space === 'stars' ? starry() : ui.space);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = () => innerWidth <= 900, modes = D.modes || {}, types = D.types || {}, mile = D.distance === 'mi';
const fmt = (n, d = 0) => n.toLocaleString(lang, { maximumFractionDigits: d }), dist = km => fmt(mile ? km / 1.609344 : km), DU = mile ? 'mi' : 'km', showKm = D.distance !== false;
const unit = (n, u) => `${fmt(n, 2)}${u ? ` ${u}` : ''}`, fallback = dark ? '#39ff6a' : '#0f7c8a', color = p => types[p.type]?.color || fallback;
const P = new Map(D.points.map(p => [p.id, p])), A = new Map();
const R = D.routes.map((r, i) => { const a = P.get(r.from), b = P.get(r.to), c = unwrap(r.coords || greatCircle([a.lon, a.lat], [b.lon, b.lat])), s = cumulative(c), q = { ...r, i, a, b, c, s, arc: !r.coords, len: s.at(-1) }; q.km = r.km ?? q.len; prepare(q); return q; });
const on = Object.fromEntries(Object.keys(modes).map(k => [k, true])), ty = Object.fromEntries(Object.keys(types).map(k => [k, true]));
const S = { place: null, route: null, area: null, hover: null, mode: null, run: null, year: null, spin: false };
const years = [...new Set([...D.points.flatMap(p => p.series || p), ...D.routes, ...D.areas].map(x => x.year).filter(y => y != null))].sort((a, b) => a - b);
const inYear = x => S.year == null || x.year == null || (D.years === 'exact' ? (x.series ? x.series.some(s => s.year === S.year) : x.year === S.year) : x.year <= S.year);
const live = () => R.filter(r => on[r.mode] && inYear(r)), of = id => live().filter(r => r.from === id || r.to === id), picked = () => S.route ? [S.route] : S.place || S.hover ? of(S.place || S.hover) : null;
const areaNow = () => { for (const p of D.points) if (p.series) { const s = p.series.filter(s => S.year == null || s.year <= S.year).at(-1); if (s) { p.value = s.value; p.text = s.text; p.now = s.year; } } A.clear(); for (const a of D.areas) if (inYear(a) && (!A.has(a.id) || (a.year ?? 0) >= (A.get(a.id).year ?? 0))) A.set(a.id, a); }; areaNow();

// --- shapes ---
const fc = features => ({ type: 'FeatureCollection', features }), point = (c, p) => ({ type: 'Feature', properties: p, geometry: { type: 'Point', coordinates: c } }), line = (c, p) => ({ type: 'Feature', properties: p, geometry: { type: 'LineString', coordinates: c } });
// world-atlas joins shapes over the 180° meridian. Unwrap each ring, or it draws a band round the whole globe.
const ring = c => { const u = unwrap(c), a = u[0], b = u.at(-1); if (Math.abs(a[0] - b[0]) > 180) u.push([b[0], -90], [a[0], -90], a); return u; };
const polys = f => f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.coordinates || [];
const area = c => Math.abs(c.reduce((s, p, i) => s + p[0] * c[(i + 1) % c.length][1] - c[(i + 1) % c.length][0] * p[1], 0)) / 2;
const lands = feature(W, W.objects.countries).features, nameOf = new Map(lands.map(f => [f.id, f.properties.name])), zones = (D.regions || []).map(f => ({ ...f, id: f.properties.id })); for (const f of zones) nameOf.set(f.id, f.properties.name);
const land = fc([...lands, ...zones].flatMap(f => polys(f).map(p => ({ type: 'Feature', properties: { id: f.id || '' }, geometry: { type: 'Polygon', coordinates: p.map(ring) } }))));
const coast = { type: 'MultiLineString', coordinates: mesh(W, W.objects.countries, (a, b) => a === b).coordinates.map(unwrap) }, border = { type: 'MultiLineString', coordinates: mesh(W, W.objects.countries, (a, b) => a !== b).coordinates.map(unwrap) };
const valued = new Set(D.areas.map(a => a.id)), centres = new Map(), labels = fc([...lands, ...zones].filter(f => f.properties.name && polys(f).length).map(f => { const c = polys(f).map(p => unwrap(p[0])).sort((a, b) => area(b) - area(a))[0], x = c.map(p => p[0]), y = c.map(p => p[1]), mid = a => (a.reduce((m, v) => Math.min(m, v)) + a.reduce((m, v) => Math.max(m, v))) / 2, q = [mid(x), mid(y)]; centres.set(f.id, { c: q, size: area(c) }); return point(q, { name: f.properties.name, size: area(c), v: valued.has(f.id) ? 1 : 0 }); }));
const grid = []; for (let i = -180; i < 180; i += 15) grid.push(line(Array.from({ length: 81 }, (_, j) => [i, -80 + j * 2]), {})); for (let j = -75; j < 90; j += 15) grid.push(line(Array.from({ length: 181 }, (_, i) => [-180 + i * 2, j]), {}));

// --- country values ---
const values = D.areas.map(a => a.value).filter(v => v != null).sort((a, b) => a - b), steps = D.countries?.colors || theme.scale;
const breaks = [...new Set(D.countries?.breaks || steps.slice(1).map((_, i) => values[Math.floor((i + 1) / steps.length * values.length)]))].filter(v => v != null && v > values[0]), shade = v => v == null ? theme.none : steps[Math.round(breaks.filter(b => v >= b).length * (steps.length - 1) / Math.max(1, breaks.length))];
const byCountry = D.areas.some(a => !a.id.startsWith('r:')), fillColor = () => A.size || zones.length ? ['match', ['get', 'id'], ...[...new Set([...A.keys(), ...zones.map(f => f.id)])].flatMap(id => [id, shade(A.get(id)?.value)]), byCountry && !photo ? theme.none : theme.land] : theme.land;

// --- map ---
const z = (...s) => ['interpolate', ['linear'], ['zoom'], ...s], round = { 'line-cap': 'round', 'line-join': 'round' }, font = [extra.font, 'system-ui'];
const pad = () => phone() ? { top: 120, left: 76, right: 96, bottom: (S.run ? 120 : $('panel').offsetHeight) + 30 } : (look.panel === 'none' ? { top: 60, bottom: 60, left: 70, right: 70 } : look.side === 'right' ? { top: 96, bottom: 96, left: 110, right: 424 } : { top: 96, bottom: 96, left: 424, right: 110 });
// The globe grows by 1/cos(latitude) at the same zoom, so the zoom that shows all of it depends on the centre
const globeZoom = (lat = map.getCenter().lat) => { const p = pad(); return Math.max(0, Math.log2(Math.min(innerWidth - (phone() ? 90 : p.left + p.right), innerHeight - p.top - p.bottom) * Math.PI * 1.16 * Math.cos(lat * Math.PI / 180) / 512)); };
const spikes = look.points === 'bar', big = D.points.flatMap(p => p.series || p).map(p => Math.abs(p.value ?? 0)).reduce((a, b) => Math.max(a, b), 0), busy = new Map(); for (const r of R) for (const id of [r.from, r.to]) busy.set(id, (busy.get(id) || 0) + 1);
const [low, high] = D.pointRange || [0, big], shown1 = D.years === 'exact' ? D.points.flatMap(p => p.series || p).reduce((m, p) => (m[p.year] = (m[p.year] || 0) + 1, m), {}) : { all: D.points.length }, crowd = Math.max(0, ...Object.values(shown1)), small = crowd > 3000 ? .6 : crowd > 800 ? .8 : 1; // many dots at once get smaller
const weight = p => big ? Math.sqrt(Math.max(0, Math.min(1, (Math.abs(p.value ?? 0) - low) / (high - low || 1)))) * 4 : Math.min(3, Math.sqrt(busy.get(p.id) || 1) * .6);
const many = k => ['*', k * look.lineWidth, ['+', 1, ['*', .24, ['log2', ['get', 'n']]]]], hasIcon = p => !!types[p.type]?.icon;
const streets = D.streets && { osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: 'OpenFreeMap © OpenMapTiles, data from OpenStreetMap' } };
const osm = (id, l, type, paint, filter, minzoom) => ({ id, type, source: 'osm', 'source-layer': l, minzoom, paint, ...(filter ? { filter } : {}), ...(type === 'line' ? { layout: round } : {}) }), cls = (...c) => ['in', ['get', 'class'], ['literal', c]];
const map = new ml.Map({
  container: 'map', center: D.view?.center || [10, 25], zoom: globeZoom(D.view?.center?.[1] ?? 25), minZoom: 0, maxZoom: D.streets ? 16 : 11, maxPitch: 70, attributionControl: false, fadeDuration: 80, pixelRatio: Math.min(devicePixelRatio || 1, 2), canvasContextAttributes: { antialias: true },
  style: {
    version: 8, projection: { type: 'vertical-perspective' }, // 'globe' turns flat when you zoom in
    sky: { 'atmosphere-blend': z(0, look.atmosphere ?? (dark ? .55 : .2), 5, 0) },
    sources: {
      land: { type: 'geojson', data: land, tolerance: .2 }, coast: { type: 'geojson', data: coast, tolerance: .2 }, border: { type: 'geojson', data: border, tolerance: .2 }, labels: { type: 'geojson', data: labels }, grid: { type: 'geojson', data: fc(grid) },
      ...(look.tiles ? { photo: { type: 'raster', tiles: [look.tiles], tileSize: 256, maxzoom: look.tilesZoom || 8 } } : extra.picture ? { photo: { type: 'raster', tiles: ['surface://{z}/{x}/{y}'], tileSize: 512, maxzoom: 3 } } : {}), dots: { type: 'geojson', data: fc(extra.dots ? [{ type: 'Feature', properties: {}, geometry: { type: 'MultiPoint', coordinates: Array.from({ length: extra.dots.length / 2 }, (_, i) => extra.dots.slice(i * 2, i * 2 + 2)) } }] : []) }, bars: { type: 'geojson', data: fc([]) },
      relief: { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 12 }, ...streets,
      net: { type: 'geojson', data: fc([]), tolerance: .2 }, sel: { type: 'geojson', data: fc([]), tolerance: .1 }, pts: { type: 'geojson', data: fc([]) }, top: { type: 'geojson', data: fc([]) }
    },
    layers: [
      { id: 'sea', type: 'background', paint: { 'background-color': theme.sea } },
      ...(photo ? [{ id: 'photo', type: 'raster', source: 'photo', paint: { 'raster-fade-duration': 0 } }] : []),
      { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': theme.land, 'fill-antialias': false, ...(photo ? { 'fill-opacity': ['case', ['in', ['get', 'id'], ['literal', [...new Set(D.areas.map(a => a.id))]]], .78, 0] } : {}) } },
      ...(extra.dots ? [{ id: 'dots', type: 'circle', source: 'dots', paint: { 'circle-color': theme.coast, 'circle-radius': z(1, .8, 4, 2.6, 8, 6), 'circle-opacity': z(1, .75, 6, .5, 9, 0) } }] : []),
      ...(D.relief === false || photo ? [] : [{ id: 'relief', type: 'hillshade', source: 'relief', paint: { 'hillshade-exaggeration': z(0, .2, 6, .4, 12, .25), 'hillshade-shadow-color': theme.shade, 'hillshade-highlight-color': theme.light, 'hillshade-accent-color': theme.shade } }]),
      ...(!look.grid ? [] : [{ id: 'grid', type: 'line', source: 'grid', paint: { 'line-color': theme.grid, 'line-opacity': z(1, .16, 6, 0), 'line-width': .6 } }]),
      ...(D.streets ? [osm('o-water', 'water', 'fill', { 'fill-color': theme.sea }, null, 8), osm('o-build', 'building', 'fill', { 'fill-color': theme.building }, null, 13), osm('o-small', 'transportation', 'line', { 'line-color': theme.road, 'line-opacity': .6, 'line-width': z(12, .4, 16, 3) }, cls('minor', 'service', 'tertiary'), 12), osm('o-main', 'transportation', 'line', { 'line-color': theme.road, 'line-width': z(7, .4, 16, 6) }, cls('motorway', 'trunk', 'primary', 'secondary'), 7)] : []),
      ...(!look.borders ? [] : [{ id: 'border', type: 'line', source: 'border', paint: { 'line-color': theme.border, 'line-opacity': .7, 'line-width': z(1, .3, 6, 1, 12, 1.6) } }]),
      ...(zones.length ? [{ id: 'zone-line', type: 'line', source: 'land', filter: ['in', 'r:', ['get', 'id']], paint: { 'line-color': theme.casing, 'line-opacity': .6, 'line-width': z(2, .2, 6, .8, 10, 1.4) } }] : []),
      ...(look.coast === false || (photo && look.coast !== true) ? [] : [{ id: 'coast', type: 'line', source: 'coast', ...(D.streets ? { maxzoom: 9 } : {}), paint: { 'line-color': theme.coast, 'line-width': z(1, .4, 6, .9, 12, 1.4) } }]),
      { id: 'area-line', type: 'line', source: 'land', filter: ['==', ['get', 'id'], '?'], paint: { 'line-color': theme.text, 'line-width': 1.6 } },
      ...(!look.labels ? [] : [{ id: 'labels', type: 'symbol', source: 'labels', maxzoom: 7.5, filter: ['>', ['get', 'size'], ['*', ['-', 1, ['get', 'v']], ['step', ['zoom'], 25, 3, 6, 4, 1, 5.5, 0]]], layout: { 'text-field': look.labels === 'normal' ? ['get', 'name'] : ['upcase', ['get', 'name']], 'text-font': font, 'text-size': z(1.5, 9, 6, 15), 'text-letter-spacing': look.labels === 'normal' ? .02 : .18, 'text-max-width': 8, 'symbol-sort-key': ['-', ['*', -1e5, ['get', 'v']], ['get', 'size']], 'text-padding': 10 }, paint: { 'text-color': ['case', ['==', ['get', 'v'], 1], theme.text, theme.label], 'text-opacity': z(1.8, 0, 2.4, ['case', ['==', ['get', 'v'], 1], 1, .75]), 'text-halo-color': theme.halo, 'text-halo-width': 1 } }]),
      { id: 'net-case', type: 'line', source: 'net', layout: round, paint: { 'line-color': theme.casing, 'line-width': z(1, many(2.4), 4, many(2.9), 10, many(5)) } },
      ...(look.lines === 'glow' ? [{ id: 'net-glow', type: 'line', source: 'net', layout: round, paint: { 'line-color': ['get', 'color'], 'line-opacity': .35, 'line-blur': 6, 'line-width': z(1, many(5), 6, many(11)) } }] : []),
      { id: 'net', type: 'line', source: 'net', layout: round, paint: { ...(look.lines === 'dashed' ? { 'line-dasharray': [1.6, 2.2] } : {}), 'line-color': ['get', 'color'], 'line-width': z(1, many(1.05), 4, many(1.2), 10, many(2.4)) } },
      { id: 'sel-case', type: 'line', source: 'sel', layout: round, paint: { 'line-color': theme.casing, 'line-width': z(1, 3.4, 6, 6, 12, 9) } },
      { id: 'sel', type: 'line', source: 'sel', layout: round, paint: { 'line-color': ['get', 'color'], 'line-width': z(1, 1.6, 6, 3, 12, 5.5) } },
      ...(spikes ? [{ id: 'bars', type: 'fill-extrusion', source: 'bars', paint: { 'fill-extrusion-color': ['get', 'color'], 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-opacity': .95 } }] : []),
      ...(look.points === 'glow' ? [{ id: 'dot-glow', type: 'circle', source: 'pts', paint: { 'circle-radius': z(1, ['+', 5, ['*', 3, ['get', 'w']]], 6, ['+', 14, ['*', 5, ['get', 'w']]]), 'circle-color': ['get', 'color'], 'circle-opacity': .4, 'circle-blur': 1 } }] : []),
      { id: 'dot', type: 'circle', source: 'pts', ...(spikes ? { minzoom: 23 } : {}), paint: { 'circle-radius': z(1, ['*', small, ['+', 1.8, ['get', 'w']]], 5, ['*', small, ['+', 3.4, ['*', 1.8, ['get', 'w']]]], 10, ['+', 6, ['*', 2, ['get', 'w']]]), 'circle-color': ['get', 'color'], 'circle-opacity': big ? .8 : 1, 'circle-stroke-color': theme.halo, 'circle-stroke-width': small } },
      { id: 'name', type: 'symbol', source: 'pts', minzoom: 2.2, layout: { 'icon-image': ['step', ['zoom'], '', 4.6, ['get', 'icon']], 'icon-size': z(4.6, .5, 8, .66), 'icon-optional': false, 'text-field': ['get', 'name'], 'text-font': font, 'text-size': z(2.2, 12.5, 8, 16), 'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': ['+', .8, ['*', .2, ['get', 'w']]], 'text-justify': 'auto', 'text-optional': true, 'symbol-sort-key': ['-', 0, ['get', 'w']], 'text-padding': 3 }, paint: { 'text-color': theme.text, 'text-halo-color': theme.halo, 'text-halo-width': 1.5 } },
      { id: 'top-dot', type: 'circle', source: 'top', paint: { 'circle-radius': ['case', ['get', 'main'], 7, 5], 'circle-color': ['get', 'color'], 'circle-stroke-color': theme.text, 'circle-stroke-width': ['case', ['get', 'main'], 2.5, 1] } },
      { id: 'top', type: 'symbol', source: 'top', layout: { 'icon-image': ['get', 'icon'], 'icon-size': ['case', ['get', 'main'], .8, .55], 'icon-allow-overlap': true, 'text-field': ['get', 'name'], 'text-font': font, 'text-size': ['case', ['get', 'main'], 18, 13.5], 'text-variable-anchor': ['right', 'left', 'top', 'bottom'], 'text-radial-offset': 1.25, 'text-justify': 'auto', 'text-optional': true, 'symbol-sort-key': ['case', ['get', 'main'], 0, 1] }, paint: { 'text-color': theme.text, 'text-halo-color': theme.halo, 'text-halo-width': 1.7 } }
    ]
  }
});
function icon(t) { const s = 96, c = document.createElement('canvas'), k = types[t], g = c.getContext('2d'); c.width = c.height = s; g.beginPath(); g.arc(48, 48, 30, 0, 7); g.fillStyle = dark ? '#0a1011' : '#fff'; g.fill(); g.lineWidth = 3.6; g.strokeStyle = k.color; g.stroke(); g.translate(29.5, 29.5); g.scale(1.54, 1.54); g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(icons[k.icon] || k.icon)); return c; }
map.setMissingStyleImageResolver(async id => { if (types[id]?.icon && !map.hasImage(id)) map.addImage(id, icon(id).getContext('2d').getImageData(0, 0, 96, 96), { pixelRatio: 1.5 }); });
// A flat picture of the planet becomes Mercator tiles in the browser, so it needs no tile server
if (extra.picture) { const img = new Image(), ok = new Promise((y, n) => { img.onload = y; img.onerror = () => n(new Error('surface picture')); }); img.src = extra.picture;
  ml.addProtocol('surface', async ({ url }) => { await ok; const [zz, x, y] = url.slice(10).split('/').map(Number), n = 2 ** zz, c = new OffscreenCanvas(512, 512), g = c.getContext('2d'), lat = t => Math.atan(Math.sinh(Math.PI * (1 - 2 * t))) * 180 / Math.PI, at = t => (90 - lat(t)) / 180 * img.height; for (let i = 0; i < 512; i++) { const a = at((y + i / 512) / n), b = at((y + (i + 1) / 512) / n); g.drawImage(img, x / n * img.width, a, img.width / n, Math.max(.5, b - a), 0, i, 512, 1.5); } return { data: await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer() }; }); }
$('lights').dataset.glow = dark ? '1' : ''; const arcs = arcLayer(map, $('lights'));

// Fits by real screen position, because cameraForBounds is wrong for wide areas on a tilted globe
function camera(c, pitch = 0, max = 8) {
  const keep = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), padding: map.getPadding() }, p = pad(), w = innerWidth - p.left - p.right, h = Math.max(120, innerHeight - p.top - p.bottom), sum = c.reduce((s, q) => vec(q).map((v, i) => v + s[i]), [0, 0, 0]);
  let center = [Math.atan2(sum[0], sum[2]) * 180 / Math.PI, Math.atan2(sum[1], Math.hypot(sum[0], sum[2])) * 180 / Math.PI], zoom = globeZoom(Math.atan2(sum[1], Math.hypot(sum[0], sum[2])) * 180 / Math.PI); const spread = c.reduce((m, q) => { const a = vec(q), n = Math.hypot(...sum) || 1; return Math.min(m, (a[0] * sum[0] + a[1] * sum[1] + a[2] * sum[2]) / n); }, 1);
  if (spread > .35) for (let i = 0; i < 8; i++) { map.jumpTo({ center, zoom, pitch, bearing: 0, padding: p }); const q = c.map(v => map.project(v)), x = q.map(v => v.x), y = q.map(v => v.y), box = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)], o = map.unproject([(box[0] + box[1]) / 2, (box[2] + box[3]) / 2]); if (Number.isFinite(o.lng) && Number.isFinite(o.lat)) center = [o.lng, Math.max(-75, Math.min(78, o.lat))]; zoom = Math.max(globeZoom(center[1]), Math.min(max, zoom + .9 * Math.log2(Math.min(w / Math.max(1, box[1] - box[0]), h / Math.max(1, box[3] - box[2]))))); }
  map.jumpTo(keep); return { center, zoom, pitch: spread > .35 ? pitch : 0, bearing: 0, padding: p };
}
const go = (c, ms = 1400) => map.easeTo({ ...c, duration: still ? 0 : ms }), some = (c, n) => { const k = Math.max(1, Math.floor(c.length / n)); return c.filter((_, i) => i % k === 0 || i === c.length - 1); };
const overview = ms => { const c = D.points.map(p => [p.lon, p.lat]).concat(R.flatMap(r => some(r.c, 6))); go(D.view?.center ? { center: D.view.center, zoom: D.view.zoom ?? globeZoom(D.view.center[1]), pitch: 0, bearing: 0, padding: pad() } : c.length ? camera(c, 0, 6) : { center: [10, 25], zoom: globeZoom(25), pitch: 0, bearing: 0, padding: pad() }, ms); };
const globe = () => go({ center: map.getCenter(), zoom: globeZoom(), pitch: 0, bearing: 0, padding: pad() });

// --- drawing ---
let netKey;
function draw() {
  const sel = picked(), all = live(), lines = all.filter(r => !r.arc), dim = !!sel, key = lines.map(r => r.i).join();
  if (key !== netKey) { netKey = key; map.getSource('net').setData(fc(Object.keys(modes).flatMap(m => network(lines.filter(r => r.mode === m)).map(q => line(q.c, { n: q.n, i: q.i, mode: m, color: modes[m].color }))))); }
  map.setPaintProperty('net', 'line-opacity', dim ? .13 : S.mode ? ['case', ['==', ['get', 'mode'], S.mode], 1, .1] : .95); map.setPaintProperty('net-case', 'line-opacity', dim || S.mode ? 0 : .9);
  map.getSource('sel').setData(fc((sel || []).filter(r => !r.arc).map(r => line(r.c, { i: r.i, color: modes[r.mode].color }))));
  // Many raised arcs hide the map, so at rest they get thinner and fainter as their number grows
  const n = all.filter(r => r.arc).length, rest = Math.max(.14, Math.min(.8, 7 / Math.sqrt(n * 20 + 1))), arcItems = all.filter(r => r.arc && !(sel && sel.includes(r))).map(r => ({ r, color: modes[r.mode].color, width: n > 60 ? .9 : 1.3, alpha: sel ? .03 : S.mode ? (r.mode === S.mode ? .7 : .04) : rest })).concat((sel || []).filter(r => r.arc).flatMap(r => [{ r, color: modes[r.mode].color, width: 5, alpha: .18 }, { r, color: modes[r.mode].color, width: 2, alpha: 1 }]));
  const pool = sel || all, many = D.motion === false ? 0 : S.route ? 3 : Math.min(sel ? 24 : 60, pool.length * (sel ? 2 : 1)), lit = Array.from({ length: pool.length ? many : 0 }, (_, i) => { const r = pool[Math.floor(i * pool.length / many) % pool.length]; return { r, d: r.len * ((i * .618) % 1), v: .8 + (i % 5) * .1, color: modes[r.mode].color }; });
  const wide = l => l.flatMap(q => [...(look.lines === 'glow' ? [{ ...q, width: q.width * 4, alpha: q.alpha * .22 }] : []), { ...q, width: q.width * look.lineWidth, dash: look.lines === 'dashed' }]);
  arcs.set(wide(arcItems), lit);
  const ends = new Map((sel || []).flatMap(r => [[r.from, r], [r.to, r]])), id = S.place || S.hover; if (id && !ends.size) ends.set(id, null);
  const prop = (p, more) => ({ id: p.id, name: p.name, color: color(p), w: weight(p), icon: hasIcon(p) ? p.type : '', ...more }), seen = p => inYear(p) && (!types[p.type] || ty[p.type]);
  map.getSource('pts').setData(fc(D.points.filter(p => seen(p) && !ends.has(p.id)).map(p => point([p.lon, p.lat], prop(p))))); if (spikes) { const half = Math.max(.12, Math.min(.9, 9 / Math.sqrt(crowd))), tall = (look.barHeight ?? 1) * 9e5; map.getSource('bars').setData(fc(D.points.filter(p => inYear(p) && (!types[p.type] || ty[p.type])).map(p => { const x = half / Math.max(.2, Math.cos(p.lat * Math.PI / 180)), y = half; return { type: 'Feature', properties: { id: p.id, color: color(p), h: 2e4 + (big ? Math.max(0, Math.min(1, (Math.abs(p.value ?? 0) - low) / (high - low || 1))) : .3) * tall }, geometry: { type: 'Polygon', coordinates: [[[p.lon - x, p.lat - y], [p.lon + x, p.lat - y], [p.lon + x, p.lat + y], [p.lon - x, p.lat + y], [p.lon - x, p.lat - y]]] } }; }))); map.setPaintProperty('bars', 'fill-extrusion-opacity', dim ? .45 : .95); }
  map.setPaintProperty('dot', 'circle-opacity', dim ? .4 : big ? .8 : 1); map.setLayoutProperty('name', 'visibility', dim ? 'none' : 'visible');
  map.getSource('top').setData(fc([...ends].map(([k, r]) => { const p = P.get(k), main = !!S.route || k === id; return point([p.lon, p.lat], prop(p, { main, name: main || !r || !showKm ? p.name : `${p.name}\n${dist(r.km)} ${DU}` })); })));
  map.setPaintProperty('land', 'fill-color', fillColor()); map.setFilter('area-line', ['==', ['get', 'id'], S.area || '?']);
}

// --- panel ---
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }, press = (c, s, f) => { const b = el('button', c, s); b.type = 'button'; b.onclick = f; return b; };
const number = (v, u) => { const e = el('p', 'big', v); if (u) e.append(el('small', '', u)); return e; }, notes = (box, x) => { if (x.text) box.append(el('p', 'note', x.text)); if (x.url) { const a = el('a', 'note', X.link); a.href = x.url; a.target = '_blank'; a.rel = 'noopener'; box.append(a); } };
let load = 1; const co2 = r => modes[r.mode].factor == null ? null : r.km * modes[r.mode].factor, hasCo2 = Object.values(modes).some(m => m.factor != null), mass = v => v >= 1000 ? `${fmt(v / 1000, 2)} t` : `${fmt(v, 1)} kg`;
function panel() {
  const box = $('out'), chosen = S.route || S.place || S.area; box.replaceChildren(); $('head').hidden = !chosen; document.body.classList.toggle('chosen', !!chosen); if (!chosen) return;
  if (S.route) {
    const r = S.route, m = modes[r.mode]; $('what').textContent = `${r.a.name} – ${r.b.name}`; $('kind').textContent = m.label; if (showKm) box.append(number(dist(r.km), DU)); if (r.value != null) box.append(el('p', '', unit(r.value, D.routeUnit)));
    if (co2(r) != null) { const t = el('p', '', `${mass(co2(r) * load)} CO₂e`), l = el('label', 'load', X.load), i = el('input'); i.inputMode = 'decimal'; i.value = load; i.oninput = () => { const v = parseFloat(i.value.replace(',', '.')); if (v >= 0) { load = v; t.textContent = `${mass(co2(r) * load)} CO₂e`; } }; l.append(i, D.unit || 't'); box.append(t, l); }
    box.append(press('go', X.follow, follow)); notes(box, r); if (r.source) box.append(el('p', 'note', `${X.source}: ${r.source}`));
  } else if (S.place) {
    const p = P.get(S.place), rs = of(p.id).sort((a, b) => a.km - b.km); $('what').textContent = p.name; $('kind').textContent = [types[p.type]?.label, p.country && nameOf.get(p.country), rs.length && `${fmt(rs.length)} ${X.count}`].filter(Boolean).join(', '); if (p.value != null) box.append(number(fmt(p.value, 2), D.pointUnit)); notes(box, p);
    for (const r of rs) { const b = press('item', null, () => route(r)); b.style.setProperty('--c', modes[r.mode].color); b.append(el('i'), el('span', '', (r.from === p.id ? r.b : r.a).name), el('b', '', showKm ? `${dist(r.km)} ${DU}` : r.value != null ? unit(r.value, D.routeUnit) : '')); box.append(b); }
  } else { const a = A.get(S.area); $('what').textContent = nameOf.get(S.area); $('kind').textContent = D.countries?.label || (S.area.startsWith('r:') ? '' : X.country); box.append(a?.value != null ? number(fmt(a.value, 2), D.countries?.unit) : el('p', 'note', X.noData)); if (a) notes(box, a); }
  box.scrollTop = 0;
}
function bars() {
  const m = $('modes'), t = $('types'); m.replaceChildren(); t.replaceChildren();
  for (const [k, v] of Object.entries(modes)) { const b = press('', null, () => { on[k] = !on[k]; S.mode = null; bars(); draw(); panel(); }); b.setAttribute('aria-pressed', on[k]); b.style.setProperty('--c', v.color); b.append(el('i'), v.label); b.onmouseenter = () => { if (on[k] && !picked() && !phone()) { S.mode = k; draw(); } }; b.onmouseleave = () => { if (S.mode) { S.mode = null; draw(); } }; m.append(b); } m.hidden = Object.keys(modes).length < 2;
  for (const [k, v] of Object.entries(types)) { const b = press('', null, () => { ty[k] = !ty[k]; bars(); draw(); }); b.setAttribute('aria-pressed', ty[k]); b.style.setProperty('--c', v.color); b.append(v.icon ? icon(k) : el('i'), v.label); t.append(b); } t.hidden = !Object.keys(types).length;
  const s = $('scale'); s.hidden = !values.length; s.replaceChildren(el('b', 'sub', [D.countries?.label, D.countries?.unit].filter(Boolean).join(', ')));
  if (values.length) [values[0], ...breaks].forEach((v, i, a) => { const e = el('span', '', i < a.length - 1 ? `${fmt(v, 2)} – ${fmt(a[i + 1], 2)}` : `${fmt(v, 2)} +`); const c = el('i'); c.style.setProperty('--c', shade(v)); e.prepend(c); s.append(e); }); document.body.classList.toggle('both', !s.hidden && !t.hidden);
}
const clear = () => { stop(); Object.assign(S, { place: null, route: null, area: null, hover: null, mode: null }); clearTimeout(wait); $('tip').hidden = true; };
const refresh = () => { draw(); panel(); };
function place(id) { clear(); S.place = id; const p = P.get(id); if (!of(id).length) for (const r of R) if (r.from === id || r.to === id) on[r.mode] = true; bars(); refresh(); const rs = of(id); go(rs.length ? camera([[p.lon, p.lat], ...rs.flatMap(r => some(r.c, 20))]) : { center: [p.lon, p.lat], zoom: Math.max(map.getZoom(), spikes ? 3.4 : 5), pitch: spikes ? 50 : 0, padding: pad() }); }
function route(r) { const from = S.place && (r.from === S.place || r.to === S.place) ? S.place : r.from; clear(); S.place = from; S.route = r; on[r.mode] = true; bars(); refresh(); go(camera(some(r.c, 40), phone() ? 0 : 20)); }
function country(id) { clear(); S.area = id; refresh(); const c = centres.get(id); if (c) go({ center: c.c, zoom: Math.max(globeZoom(), Math.min(5, 5.6 - Math.log2(Math.sqrt(c.size) + 1) * .7)), pitch: 0, padding: pad() }); }
function back() { if (S.route) { const id = S.place; return place(id); } clear(); refresh(); overview(); }

// --- search and years ---
const norm = s => s.toLocaleLowerCase(lang).normalize('NFD').replace(/[\u0300-\u036f]/g, ''), box = $('search');
box.oninput = () => { const q = norm(box.value.trim()), l = $('found'); l.replaceChildren(); l.hidden = !q; if (!q) return; const hits = [...D.points.filter(p => norm(p.name).includes(q)).map(p => [p.name, () => place(p.id)]), ...[...A.keys()].filter(k => norm(nameOf.get(k) || '').includes(q)).map(k => [nameOf.get(k), () => country(k)])].slice(0, 8); for (const [n, f] of hits) { const li = el('li'); li.append(press('', n, () => { box.value = ''; l.hidden = true; f(); })); l.append(li); } if (!hits.length) l.append(el('li', 'note', X.none)); };
box.onkeydown = e => { if (e.key === 'Enter') $('found').querySelector('button')?.click(); };
if (years.length > 1) { const y = $('year'), o = $('years').querySelector('output'), set = () => { S.year = years[y.value]; o.textContent = S.year; y.style.setProperty('--u', y.value / (years.length - 1) * 100 + '%'); }; $('years').hidden = false; $('years').querySelector('label').textContent = X.year; y.max = years.length - 1; y.value = years.length - 1; let timer; const go1 = $('year-play'), halt = () => { clearInterval(timer); timer = null; go1.textContent = X.play; }; halt(); go1.onclick = () => { if (timer) return halt(); let at = +y.value === +y.max ? -1 : +y.value; go1.textContent = X.pause; const next = () => { y.value = ++at; y.dispatchEvent(new Event('change')); if (+y.value === +y.max) halt(); }; next(); timer = setInterval(next, Math.max(350, Math.min(1200, 12000 / years.length))); };
  y.onpointerdown = halt; y.onchange = y.oninput = () => { set(); areaNow(); if (S.route && !inYear(S.route)) S.route = null; refresh(); }; set(); areaNow(); }

// --- follow mode ---
function follow() { S.run = { r: S.route, d: 0, t: performance.now() + (still ? 0 : 1300), on: true, x: 1 }; document.body.classList.add('run'); $('hud').hidden = false; $('name').textContent = `${S.route.a.name} – ${S.route.b.name}`; keys(); const r = S.route; S.run.z = Math.max(globeZoom(), Math.min(7.5, 8.2 - Math.log2(r.len / 500) * .8)); tick(0); go({ center: r.c[0], zoom: S.run.z, pitch: phone() ? 35 : 48, bearing: 0, padding: { top: 0, left: 0, right: 0, bottom: 90 } }, 1300); requestAnimationFrame(step); }
function stop() { if (!S.run) return; S.run = null; arcs.mark(null); document.body.classList.remove('run'); $('hud').hidden = true; }
function keys() { const q = S.run; $('play').textContent = q.on ? X.pause : X.resume; $('speed').textContent = q.x + '×'; }
function tick(dt) { const q = S.run, r = q.r; if (q.on) q.d = Math.min(r.len, q.d + dt * q.x * r.len / Math.max(24, Math.min(70, 16 + r.len / 110))); const u = q.d / r.len; if (u >= 1 && q.on) { q.on = false; keys(); } arcs.mark({ r, d: q.d, color: modes[r.mode].color }); $('where').value = u * 1000; $('where').style.setProperty('--u', u * 100 + '%'); $('arc').style.strokeDashoffset = 100 - u * 100; $('share').textContent = (u).toLocaleString(lang, { style: 'percent' }); $('done').textContent = showKm ? dist(r.km * u) : ''; $('total').textContent = showKm ? `/ ${dist(r.km)} ${DU}` : ''; const p = at(r, q.d); return [Math.atan2(p[0], p[2]) * 180 / Math.PI, Math.asin(p[1] / Math.hypot(...p)) * 180 / Math.PI]; }
function step(t) { const q = S.run; if (!q) return; if (t > q.t) { const c = tick(Math.min(.1, (t - q.t) / 1000)); q.t = t; map.jumpTo({ center: c, zoom: q.z }); } requestAnimationFrame(step); }
$('play').onclick = () => { const q = S.run; if (q.d >= q.r.len) q.d = 0; q.on = !q.on; keys(); }; $('speed').onclick = () => { S.run.x = { 1: 2, 2: 4, 4: 1 }[S.run.x]; keys(); }; $('leave').onclick = () => route(S.route); $('where').oninput = e => { S.run.d = e.target.value / 1000 * S.run.r.len; };
map.getCanvasContainer().addEventListener('wheel', e => { if (S.run) { e.preventDefault(); e.stopImmediatePropagation(); S.run.z = Math.max(globeZoom(), Math.min(10, S.run.z - e.deltaY * .0018)); } }, { capture: true, passive: false });

// --- table and CSV ---
const col = (name, f) => [name, f], any = (l, k) => l.some(x => x[k] != null), sets = {};
if (R.length) sets.routes = { rows: () => R.filter(r => on[r.mode] && inYear(r)), open: route, cols: [col(X.from, r => r.a.name), col(X.to, r => r.b.name), col(X.mode, r => modes[r.mode].label), ...(showKm ? [col(DU, r => mile ? r.km / 1.609344 : r.km)] : []), ...(any(R, 'value') ? [col(D.routeUnit || X.value, r => r.value)] : []), ...(hasCo2 ? [col(`kg CO₂e / ${D.unit || 't'}`, co2)] : []), ...(any(R, 'year') ? [col(X.year, r => r.year == null ? '' : String(r.year))] : []), ...(any(R, 'text') ? [col(X.note, r => r.text)] : []), ...(any(R, 'source') ? [col(X.source, r => r.source)] : [])] };
if (D.points.length) sets.places = { rows: () => D.points.filter(inYear), open: p => place(p.id), cols: [col(X.name, p => p.name), ...(any(D.points, 'type') ? [col(X.mode, p => types[p.type]?.label)] : []), ...(any(D.points, 'value') ? [col(D.pointUnit || X.value, p => p.value)] : []), ...(any(D.points, 'year') ? [col(X.year, p => String(p.now ?? p.year ?? ''))] : []), ...(any(D.points, 'text') ? [col(X.note, p => p.text)] : []), col('lat', p => p.lat.toFixed(5)), col('lon', p => p.lon.toFixed(5))] };
if (D.areas.length) sets.countries = { rows: () => [...A.values()], open: a => country(a.id), cols: [col(X.country, a => nameOf.get(a.id)), col([D.countries?.label, D.countries?.unit].filter(Boolean).join(', ') || X.value, a => a.value), ...(any(D.areas, 'year') ? [col(X.year, a => String(a.year ?? ''))] : []), ...(any(D.areas, 'text') ? [col(X.note, a => a.text)] : [])] };
const rows = () => { const s = sets[$('which').value], q = norm($('find').value.trim()); return s.rows().filter(r => !q || s.cols.some(([, f]) => norm(String(f(r) ?? '')).includes(q))); };
function table() { const s = sets[$('which').value], t = $('scroll').querySelector('table'), h = el('tr'), l = rows(), num = l.length ? s.cols.map(([, f]) => l.some(r => typeof f(r) === 'number')) : []; s.cols.forEach(([n], i) => h.append(el('th', num[i] ? 'n' : '', n))); t.tHead.replaceChildren(h); $('count').textContent = l.length > 1000 ? `1–${fmt(1000)} / ${fmt(l.length)}` : fmt(l.length); t.tBodies[0].replaceChildren(...l.slice(0, 1000).map(r => { const tr = el('tr'); s.cols.forEach(([, f], i) => { const v = f(r); tr.append(el('td', num[i] ? 'n' : '', typeof v === 'number' ? fmt(v, 1) : v ?? '')); }); tr.tabIndex = 0; tr.onclick = () => { $('table').close(); s.open(r); }; tr.onkeydown = e => e.key === 'Enter' && tr.onclick(); return tr; })); }
for (const k in sets) $('which').append(new Option(X[k], k)); $('which').hidden = Object.keys(sets).length < 2; $('data-open').onclick = () => { table(); $('table').showModal(); }; $('data-close').onclick = () => $('table').close(); $('find').oninput = $('which').onchange = table;
$('csv').onclick = () => { const s = sets[$('which').value], semi = (1.5).toLocaleString(lang).includes(','), sep = semi ? ';' : ',', q = v => { let t = typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v ?? ''); if (typeof v === 'number' && semi) t = t.replace('.', ','); if (typeof v !== 'number' && /^[=+\-@]/.test(t) && !/^-?[\d.]+$/.test(t)) t = `'${t}`; return /[",;\n]/.test(t) && (t.includes(sep) || /["\n]/.test(t)) ? `"${t.replaceAll('"', '""')}"` : t; }, a = el('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + [s.cols.map(c => c[0]), ...rows().map(r => s.cols.map(c => c[1](r)))].map(r => r.map(q).join(sep)).join('\r\n')], { type: 'text/csv' })); a.download = `${$('which').value}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

// --- pointer ---
let wait; const tip = $('tip');
const near = p => { let best = null, max = 20; if (!arcs.ready) return null; if (spikes) { const f = map.queryRenderedFeatures(p, { layers: ['bars'] })[0]; if (f) return P.get(f.properties.id); } const shown = picked(), ids = shown && new Set(shown.flatMap(r => [r.from, r.to])); for (const q of D.points) { if (!inYear(q) || (types[q.type] && !ty[q.type] && !ids?.has(q.id))) continue; const v = vec([q.lon, q.lat]); if (!arcs.visible(v)) continue; const s = arcs.project(v), d = Math.hypot(s[0] - p.x, s[1] - p.y) - (ids?.has(q.id) ? 5 : 0); if (d < max) { max = d; best = q; } } return best; };
const lineAt = p => { const q = map.queryRenderedFeatures([[p.x - 6, p.y - 6], [p.x + 6, p.y + 6]], { layers: [S.place ? 'sel' : 'net'] })[0]; return q ? R[q.properties.i] : arcs.hit(p); };
const areaAt = p => A.size ? map.queryRenderedFeatures(p, { layers: ['land'] })[0]?.properties.id : null;
map.on('click', e => { if (S.run) return; const p = near(e.point); if (p) { const r = S.place && !S.route && p.id !== S.place && of(S.place).find(r => r.from === p.id || r.to === p.id); return r ? route(r) : place(p.id); } const l = !S.route && lineAt(e.point); if (l && (l.arc || S.place || D.routes.length < 40)) return route(l); if (l) return place(l.from); const a = areaAt(e.point); if (a) country(a); });
map.on('mousemove', e => { if (S.run || e.originalEvent.buttons) return; const p = near(e.point), l = !p && !S.route && lineAt(e.point), a = !p && !l && areaAt(e.point); map.getCanvas().style.cursor = p || l || a ? 'pointer' : ''; tip.hidden = !(p || l || a);
  if (!S.place && !S.area && !phone() && !map.isMoving() && (p?.id || null) !== S.hover) { clearTimeout(wait); wait = setTimeout(() => { if (!S.place && !S.run) { S.hover = p?.id || null; draw(); } }, 90); }
  if (tip.hidden) return; const n = p && of(p.id).length; tip.replaceChildren(...(p ? [el('b', '', p.name), el('span', '', [types[p.type]?.label, p.value != null && unit(p.value, D.pointUnit), n && `${n} ${X.count}`].filter(Boolean).join(', '))] : l ? [el('b', '', l.arc || S.place ? `${l.a.name} – ${l.b.name}` : modes[l.mode].label), el('span', '', showKm && (l.arc || S.place) ? `${dist(l.km)} ${DU}` : '')] : [el('b', '', nameOf.get(a)), el('span', '', A.get(a)?.value != null ? unit(A.get(a).value, D.countries?.unit) : X.noData)])); tip.style.left = Math.min(innerWidth - 250, e.point.x + 14) + 'px'; tip.style.top = Math.min(innerHeight - 70, e.point.y + 14) + 'px'; });
map.getCanvas().addEventListener('mouseleave', () => { tip.hidden = true; clearTimeout(wait); if (S.hover) { S.hover = null; draw(); } });
addEventListener('keydown', e => { if (e.key !== 'Escape' || $('table').open) return; if (S.run) route(S.route); else if (S.route || S.place || S.area) back(); });

// --- start ---
for (const [id, t] of Object.entries({ 'data-open': X.data, 'data-close': X.close, csv: X.csv, leave: X.leave })) $(id).textContent = t;
for (const [id, t] of Object.entries({ back: X.back, in: X.zoomIn, outz: X.zoomOut, all: X.world, motion: X.motion, where: X.position, speed: X.speed, find: X.find, which: X.data, search: X.search, table: X.data })) { $(id).setAttribute('aria-label', t); if ($(id).tagName === 'BUTTON') $(id).title = t; }
$('search').placeholder = X.search; $('find').placeholder = X.find; $('sources').querySelector('summary').textContent = X.sources; $('sources').querySelector('p').textContent = [D.sources, D.relief === false ? '' : 'Relief: AWS Terrain Tiles.', D.streets ? 'Streets: OpenFreeMap, © OpenMapTiles, © OpenStreetMap contributors.' : ''].filter(Boolean).join(' ');
$('back').onclick = back; $('in').onclick = () => S.run ? S.run.z += .6 : map.zoomIn(); $('outz').onclick = () => S.run ? S.run.z -= .6 : map.zoomOut(); $('all').onclick = () => { if (S.run) return; map.getZoom() < globeZoom() + .3 ? overview() : globe(); }; $('motion').hidden = !R.length || D.motion === false;
let moving = !still; const motion = () => { arcs.move(moving); $('motion').setAttribute('aria-pressed', !moving); }; $('motion').onclick = () => { moving = !moving; motion(); }; motion();
const seat = () => { for (const id of ['types', 'scale']) { const h = phone() ? $('panel') : document.body; if ($(id).parentNode !== h) h.append($(id)); } }; seat(); addEventListener('resize', seat);
map.on('error', e => { if (e.sourceId === 'relief') { if (map.getLayer('relief')) map.setLayoutProperty('relief', 'visibility', 'none'); } else if (e.sourceId !== 'osm') console.error(e.error); }); // offline: no relief, no streets
const fonts = document.fonts.load(`14px '${extra.font}'`, 'İğşABC').catch(() => { });
map.once('style.load', async () => { await fonts; map.addLayer(arcs.layer, 'dot'); map.setPadding(pad()); bars(); refresh(); overview(0);
  const t = performance.now(), show = () => ['land', 'coast', 'net', 'pts'].every(k => map.isSourceLoaded(k)) || performance.now() - t > 6000 ? document.body.classList.add('ready') : setTimeout(show, 60); show(); }); // not 'load', which waits for every tile
window.globe = { map, R, P, S, A, place, route, country, follow, arcs, vec, overview, all: globe };
