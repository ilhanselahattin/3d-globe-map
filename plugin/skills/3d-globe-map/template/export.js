// data.json -> points.geojson and routes.geojson, which QGIS and other GIS programs open directly
import fs from 'node:fs';
import { greatCircle, unwrap, cumulative } from './geo.js';
const d = JSON.parse(fs.readFileSync(process.argv[2] || 'data.json', 'utf8')), P = new Map(d.points.map(p => [p.id, p]));
const save = (f, features) => { fs.writeFileSync(f, JSON.stringify({ type: 'FeatureCollection', features })); console.log(f, features.length); };
// GeoJSON (RFC 7946) wants a line cut at the 180° meridian.
function cut(c) {
  const out = [[]]; let turn = Math.floor((c[0][0] + 180) / 360);
  for (let i = 0; i < c.length; i++) {
    const t = Math.floor((c[i][0] + 180) / 360);
    if (i && t !== turn) {
      const edge = Math.max(t, turn) * 360 - 180, a = c[i - 1], b = c[i], y = a[1] + (b[1] - a[1]) * (edge - a[0]) / (b[0] - a[0]);
      out.at(-1).push([t > turn ? 180 : -180, y]); out.push([[t > turn ? -180 : 180, y]]); turn = t;
    }
    out.at(-1).push([c[i][0] - t * 360, c[i][1]]);
  }
  return out;
}
save('points.geojson', d.points.map(({ lon, lat, ...p }) => ({ type: 'Feature', properties: p, geometry: { type: 'Point', coordinates: [lon, lat] } })));
save('routes.geojson', d.routes.map(({ coords, made, ...r }) => {
  const a = P.get(r.from), b = P.get(r.to), c = unwrap(coords || greatCircle([a.lon, a.lat], [b.lon, b.lat]));
  return { type: 'Feature', properties: { ...r, from_name: a.name, to_name: b.name, km: Math.round((r.km ?? cumulative(c).at(-1)) * 10) / 10 }, geometry: { type: 'MultiLineString', coordinates: cut(c) } };
}));
