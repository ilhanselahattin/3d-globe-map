// Reads CSV with comma, semicolon or tab. In ; and tab files a comma is the decimal mark ("1.234,5").
import fs from 'node:fs';
export function csv(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''), head = text.split('\n', 1)[0];
  const sep = [',', ';', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0], rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  if (!rows.length) throw new Error(`${file}: the file is empty`);
  const names = rows.shift().map(s => s.trim().toLowerCase());
  const list = rows.filter(r => r.some(s => s.trim())).map(r => Object.fromEntries(names.map((n, i) => [n, (r[i] ?? '').trim()])));
  const number = (s, what) => {
    if (s === '' || s == null) return undefined;
    const n = Number(sep === ',' ? s : s.includes(',') ? s.replaceAll('.', '').replace(',', '.') : s);
    if (!Number.isFinite(n)) throw new Error(`${file}: "${s}" is not a number (${what})`);
    return n;
  };
  return { list, number };
}
