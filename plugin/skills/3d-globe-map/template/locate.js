// Fills in missing coordinates of cities by name and country. It stops if a name could mean two places.
import fs from 'node:fs';
import { load } from './countries.js';
import { cities } from './cities.js';
const d = JSON.parse(fs.readFileSync('data.json', 'utf8')), bad = []; load(d.language || 'en');
for (const p of d.points) {
  if (p.lon != null && p.lat != null) continue;
  const [a, b] = cities(p.name, p.country);
  if (!a) bad.push(`${p.name}: not found. Add lon and lat from a source you can name.`);
  else if (b && b.people > a.people * .2 && (!p.country || b.people > a.people * .8)) bad.push(`${p.name}: could be ${a.country} (${a.at}) or ${b.country} (${b.at}). Add the country, or lon and lat.`);
  else { [p.lon, p.lat] = a.at; p.located = true; console.log(`FOUND ${p.name}, ${a.country}: ${a.at} (GeoNames, city centre)`); }
}
bad.forEach(x => console.log('ERROR', x));
fs.writeFileSync('data.json', JSON.stringify(d, null, 1)); process.exit(bad.length ? 1 : 0);
