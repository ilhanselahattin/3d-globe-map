// Opens globe.html, clicks through it, and saves pictures in shots/. Needs Playwright: npm i --no-save playwright
// Usage: node shots.js [globe.html]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const file = 'file://' + path.resolve(process.argv[2] || 'globe.html'), chrome = process.env.CHROME || ['/opt/pw-browsers/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(fs.existsSync);
fs.mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [];
async function view(name, size, act) {
  const p = await b.newPage({ viewport: size }); p.on('pageerror', e => errors.push(`${name}: ${e.message}`)); p.on('console', m => m.type() === 'error' && !/net::|Failed to load/.test(m.text()) && errors.push(`${name}: ${m.text()}`));
  await p.goto(file); await p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 25000 }).catch(() => errors.push(`${name}: the map did not start`)); const calm = () => p.waitForFunction(() => !globe.map.isMoving() && globe.map.areTilesLoaded(), null, { timeout: 15000, polling: 200 }).catch(() => { }); await calm(); if (act) { await p.evaluate(act); await p.waitForTimeout(2500); if (!/follow/.test(name)) await calm(); } await p.waitForTimeout(700);
  await p.screenshot({ path: `shots/${name}.png` }); await p.close();
}
const wide = { width: 1440, height: 860 }, phone = { width: 390, height: 844 };
const busiest = () => { const n = {}; for (const r of globe.R) for (const i of [r.from, r.to]) n[i] = (n[i] || 0) + 1; const id = Object.keys(n).sort((a, b) => n[b] - n[a])[0] || [...globe.P.keys()][0]; id ? globe.place(id) : globe.country([...globe.A.keys()][0]); };
const first = () => globe.R.length && globe.route(globe.R[0]), run = () => { if (globe.R.length) { globe.route(globe.R[0]); setTimeout(() => { globe.follow(); globe.S.run.d = globe.R[0].len * .35; }, 300); } };
const jobs = [['start', wide], ['place', wide, busiest], ['route', wide, first], ['follow', wide, run], ['table', wide, () => document.getElementById('data-open').click()], ['phone', phone], ['phone-place', phone, busiest], ['phone-follow', phone, run]];
const only = process.env.ONLY?.split(','), list = jobs.filter(j => !only || only.includes(j[0]));
await Promise.all([0, 1].map(async k => { for (let i = k; i < list.length; i += 2) await view(...list[i]); }));
await b.close(); errors.forEach(e => console.log('ERROR', e)); console.log(`${list.length} pictures in shots/, ${errors.length} errors`); process.exit(errors.length ? 1 : 0);
