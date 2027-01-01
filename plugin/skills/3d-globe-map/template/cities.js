// Looks up city names in GeoNames (cities over 1,000 people), offline.
import { createRequire } from 'node:module';
import { alpha2 } from './countries.js';
export const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('ı', 'i').toLowerCase().trim();
let index;
export function cities(name, country) {
  if (!index) { index = new Map(); for (const c of createRequire(import.meta.url)('all-the-cities')) for (const n of new Set([plain(c.name), plain(c.altName)])) if (n) (index.get(n) || index.set(n, []).get(n)).push(c); }
  const a2 = country && alpha2(country);
  return (index.get(plain(name)) || []).filter(c => !a2 || c.country === a2).map(c => ({ name: c.name, country: c.country, people: c.population, at: c.loc.coordinates })).sort((a, b) => b.people - a.people);
}
