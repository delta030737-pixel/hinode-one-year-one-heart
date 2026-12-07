// collect translatable English strings from the game source
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '../../src');
const SKIPF = new Set(['backgrounds.js', 'bgfiles.js', 'audio.js', 'rng.js', 'i18n.js', 'main.js', 'save.js']);
const files = [];
for (const d of ['', 'content', 'data']) for (const f of fs.readdirSync(path.join(ROOT, d))) if (f.endsWith('.js') && !SKIPF.has(f)) files.push(path.join(ROOT, d, f));
const out = new Map(); // string -> set(files)
const prose = (s) => {
  if (!s || s.length < 2) return false;
  if (!/[A-Za-z]/.test(s)) return false;
  if (/^[a-z0-9_\/.:#-]+$/.test(s)) return false;          // ids, paths
  if (/^[a-z]+[A-Z][A-Za-z0-9]*$/.test(s)) return false;     // camelCase
  if (/^(#|rgb|var\(|url\(|https?:|\.\/|assets\/)/.test(s)) return false;
  if (/^[\[\]().,;:{}=<>\s\w-]*$/.test(s) && /[=<>{}]/.test(s) && !/ [a-z]+ /.test(s)) return false;
  if (/^[A-Z_]+$/.test(s) && s.length > 4) return false;     // CONSTANTS
  if (/^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Escape|Enter|Control|Shift|keydown|keyup|click|pointer\w*|change|input|load|online|offline|visibilitychange|beforeunload|pagehide|mouse|touch)$/.test(s)) return false;
  if (/^[a-z-]+( [a-z-]+)*$/.test(s) && /^(div|span|button|img|section|p|li|ul|b|i|small|h\d|details|summary|label|select|option|canvas)\b/.test(s)) return false;
  if (/[a-z-]+\s*:\s*[^ ]+;/.test(s)) return false;          // inline css
  return true;
};
const add = (s, f) => { s = s.trim(); if (!prose(s) || s.includes('${') || /^[)}\],;|]/.test(s) && !/^\.\.\./.test(s)) return; if (!out.has(s)) out.set(s, new Set()); out.get(s).add(path.basename(f)); };
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, '');
  // '...' and "..."
  for (const m of src.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g)) {
    const raw = m[1] ?? m[2]; let s; try { s = JSON.parse('"' + raw.replace(/\\'/g, "'").replace(/"/g, '\\"').replace(/\\\\"/g,'\\"') + '"'); } catch { s = raw.replace(/\\'/g, "'"); }
    add(s, f);
  }
  // `...${x}...` -> pattern with {0}
  for (const m of src.matchAll(/`((?:[^`\\]|\\.)*)`/g)) {
    let k = 0; let s = m[1];
    // split html templates on tags: each text piece becomes its own entry
    s = s.replace(/\$\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}/g, () => `{${k++}}`);
    for (const piece of s.split(/<[^>]+>/)) { let j = 0; const p = piece.replace(/\{\d+\}/g, () => `{${j++}}`); if (/\{\d\}/.test(p) && !/[A-Za-z]{2}/.test(p.replace(/\{\d\}/g, ''))) continue; add(p.replace(/\\n/g, '\n'), f); }
  }
}
// static text in index.html
{ const html = fs.readFileSync(path.join(HERE, '../../index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '');
  for (const m of html.matchAll(/>([^<>]+)</g)) add(m[1].replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' '), 'index.html');
  for (const m of html.matchAll(/(?:title|placeholder|aria-label|alt)="([^"]+)"/g)) add(m[1], 'index.html'); }
const ORDER = ['talks.js', 'events.js', 'zo_events.js', 'endings.js', 'diary.js', 'monologue.js', 'activities.js', 'locations.js', 'items.js', 'config.js', 'calendar.js', 'weather.js', 'roguelite.js', 'zo.js', 'memory.js', 'affection.js', 'minigames.js', 'game.js', 'vn.js', 'dialogue.js', 'schedule.js', 'state.js', 'ui.js', 'index.html'];
const rank = (s) => Math.min(...[...out.get(s)].map((f) => { const i = ORDER.indexOf(f); return i < 0 ? 99 : i; }));
const arr = [...out.keys()].sort((a, b) => rank(a) - rank(b));
fs.writeFileSync(path.join(HERE, 'new_strings.json'), JSON.stringify(arr.map((s) => [s, [...out.get(s)][0]])));

const byFile = {}; for (const [s, fs_] of out) for (const f of fs_) byFile[f] = (byFile[f] || 0) + 1;
console.log(arr.length, arr.join('').length, byFile);
