// Country names and codes in any language. world-atlas uses the numeric code as id.
import fs from 'node:fs';
import iso from 'i18n-iso-countries';
const langs = 'node_modules/i18n-iso-countries/langs/';
export function load(lang) { for (const l of new Set(['en', lang])) if (fs.existsSync(`${langs}${l}.json`)) iso.registerLocale(JSON.parse(fs.readFileSync(`${langs}${l}.json`, 'utf8'))); }
export function numeric(s, lang) {
  const t = String(s || '').trim(), up = t.toUpperCase(); if (!t) return undefined;
  const a2 = /^\d{1,3}$/.test(t) ? iso.numericToAlpha2(t.padStart(3, '0')) : up.length === 2 ? (iso.alpha2ToNumeric(up) && up) : up.length === 3 && iso.alpha3ToAlpha2(up) || iso.getAlpha2Code(t, lang) || iso.getAlpha2Code(t, 'en') || common(t, lang) || common(t, 'en');
  return a2 ? iso.alpha2ToNumeric(a2) : undefined;
}
export const alpha2 = id => iso.numericToAlpha2(id);
const shown = (a2, lang) => { try { const n = new Intl.DisplayNames([lang], { type: 'region', fallback: 'none' }).of(a2); return n; } catch { } }; // short common names: Russia, not Russian Federation
const common = (t, lang) => Object.keys(iso.getAlpha2Codes()).find(a => shown(a, lang)?.toLocaleLowerCase(lang) === t.toLocaleLowerCase(lang));
export const name = (id, lang) => { const a = alpha2(id); return a ? shown(a, lang) || iso.getName(a, 'en') : undefined; };
