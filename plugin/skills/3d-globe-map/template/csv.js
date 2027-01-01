// Reads tables from CSV or Excel. CSV with comma, semicolon or tab. In ; and tab files a comma is the decimal mark ("1.234,5").
import fs from 'node:fs';
import excel from 'read-excel-file/node';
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
  return table(rows, sep, file);
}
// Other names people use for the columns. Case, accents and spaces do not matter.
const also = { lon: 'lng long longitude x boylam', lat: 'latitude y enlem', name: 'place city title ad isim yer sehir', type: 'category kind tur kategori', country: 'nation ulke', value: 'amount total count deger miktar', text: 'note description not aciklama', url: 'link website baglanti', year: 'yil', from: 'origin source_id start cikis nereden', to: 'destination target end varis nereye', mode: 'transport tasima', km: 'distance distance_km mesafe', region: 'province state il bolge', source: 'kaynak' };
const plain = s => String(s ?? '').trim().toLowerCase().replaceAll('ı', 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_'), proper = new Map(Object.entries(also).flatMap(([k, v]) => v.split(' ').map(a => [a, k])));
function table(rows, sep, file) {
  if (!rows.length) throw new Error(`${file}: the file is empty`);
  const raw = rows[0].map(plain), names = raw.map(n => !raw.includes(proper.get(n)) && proper.get(n) || n);
  const list = rows.slice(1).filter(r => r.some(s => String(s ?? '').trim())).map(r => Object.fromEntries(names.map((n, i) => [n, String(r[i] ?? '').trim()])));
  const number = (s, what) => {
    if (s === '' || s == null) return undefined;
    const n = Number(sep === ',' ? s : s.includes(',') ? s.replaceAll('.', '').replace(',', '.') : s);
    if (!Number.isFinite(n)) throw new Error(`${file}: "${s}" is not a number (${what})`);
    return n;
  };
  return { list, number };
}
// The sheets of an .xlsx file by name. Sheets that are not one of ours are ignored.
export async function sheets(file) { return Object.fromEntries((await excel(file)).map(s => [plain(s.sheet), () => table(s.data, 'xlsx', `${file}, sheet ${s.sheet}`)])); }
