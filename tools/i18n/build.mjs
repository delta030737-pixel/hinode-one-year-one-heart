import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
process.chdir(HERE);
const src = JSON.parse(fs.readFileSync('src_order.json', 'utf8'));
const tr = {}; let n = 0;
for (const line of fs.readFileSync('th.txt', 'utf8').split('\n')) {
  const m = /^(\d+)\|(.*)$/.exec(line); if (!m) continue; tr[+m[1]] = m[2]; n++;
}
const missing = src.map((_, i) => i).filter((i) => tr[i] == null);
const dict = {}; const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
src.forEach(([en], i) => {
  let v = tr[i]; if (v == null || v === '=') return;
  let k = en.replace(/\\'/g, "'"); v = v.replace(/\\n/g, '\n');
  if (/</.test(k)) { k = strip(k); v = strip(v); }
  if (!k || k === v) return;
  dict[k] = v;
});
Object.assign(dict, JSON.parse(fs.readFileSync('extra.json', 'utf8')));
// extra keys: same text with &amp; and plain &
for (const k of Object.keys(dict)) if (k.includes('&amp;')) dict[k.replace(/&amp;/g, '&')] = dict[k].replace(/&amp;/g, '&');
fs.writeFileSync('../../src/lang/th.js', '// Thai translation. Keys are the English source text; {0}… are placeholders.\n// Generated from tools/i18n — edit the translation lines there, or here for quick fixes.\nexport default [\n' + JSON.stringify(dict, null, 0).replace(/","/g, '",\n"') + '\n];\n');
console.log('lines', n, 'missing', missing.length, missing.slice(0, 20), 'keys', Object.keys(dict).length);
