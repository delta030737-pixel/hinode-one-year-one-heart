// Languages. English is the source text; other languages are dictionaries keyed by the English string.
// T(s) translates one string (exact match, then patterns such as "Day {0}/{1}" whose captured parts are
// translated too). The DOM pass translates the interface after each render, so ui.js keeps writing English.
const STORE_KEY = 'hinode1y.lang';
export const LANGS = { en: { name: 'English', native: 'English' }, th: { name: 'Thai', native: 'ภาษาไทย' } };
let LANG = 'en', DICT = null, PATS = [], RECORD = null;

export const lang = () => LANG;
export function savedLang() { try { return localStorage.getItem(STORE_KEY) || 'en'; } catch (_) { return 'en'; } }

export async function loadLang(l) {
  if (!LANGS[l]) l = 'en';
  if (l === 'en') { LANG = 'en'; DICT = null; PATS = []; }
  else {
    const mod = await import(`./lang/${l}.js`);
    LANG = l; DICT = Object.create(null);
    for (const part of mod.default) Object.assign(DICT, part);
    loadPatterns(DICT);
  }
  try { localStorage.setItem(STORE_KEY, LANG); } catch (_) { /* private mode */ }
  if (typeof document !== 'undefined') document.documentElement.lang = LANG;
  return LANG;
}
/** For tests and the dictionary checker. */
export function useDict(l, parts) { LANG = l; DICT = Object.assign(Object.create(null), ...parts); loadPatterns(DICT); }
function loadPatterns(d) {
  PATS = Object.keys(d).filter((k) => /\{\d\}/.test(k)).sort((a, b) => b.length - a.length).map((k) => {
    const order = []; const src = k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\\?\{(\d)\\?\}/g, (_, n) => { order.push(+n); return '(.+?)'; });
    return { re: new RegExp('^' + src + '$', 's'), order, out: d[k] };
  });
}
export function recordMisses(set) { RECORD = set; }

export function T(s) {
  if (LANG === 'en' || s == null || s === '') return s;
  s = String(s);
  const hit = DICT[s]; if (hit != null) return hit;
  // keep surrounding whitespace, translate the core
  const m = /^([\s·]*)([\s\S]*?)([\s·]*)$/.exec(s);
  const core = m[2];
  if (!/[A-Za-z]/.test(core)) return s;
  const l = look(core); if (l != null) return m[1] + l + m[3];
  const parts = split(core); if (parts != null) return m[1] + parts + m[3];
  if (RECORD && !RECORD_OFF) RECORD.add(core);
  return s;
}
/** Exact, case-relaxed and pattern lookup — no splitting. */
function look(core) {
  const e = DICT[core] ?? DICT[core[0].toUpperCase() + core.slice(1)] ?? DICT[core[0].toLowerCase() + core.slice(1)];
  if (e != null) return e;
  for (const p of PATS) {
    const r = p.re.exec(core); if (!r) continue;
    if (r.slice(1).some((g) => /[.!?]\s+\S/.test(g) && DICT[g] == null)) continue;   // a placeholder spans sentences only when it is one known text
    let out = p.out; p.order.forEach((n, i) => { out = out.split('{' + n + '}').join(T(r[i + 1])); });
    return out;
  }
  return null;
}
// Last resort for composed text: several sentences (a diary entry), "INT+ · EN−14 · Mood−",
// "Open: Afternoon, After School", "13 Apr Morning". Split on separators and keep the result only if
// every part with English letters was translated. Sentences are matched greedily, longest run first.
const SEPS = [' · ', ' | ', ' — ', ', ', ': ', ' → ', '/', ' '];
let depth = 0;
function split(core) {
  if (depth > 3) return null;
  depth++; RECORD_OFF++;
  try {
    const tail = /^(.*?)([:：.!?]+)$/s.exec(core);
    if (tail && tail[1]) { const h = look(tail[1]); if (h != null) return h + (tail[2] === '.' ? '' : tail[2]); }
    const sent = core.split(/(?<=[.!?…~])\s+(?=\S)/);
    if (sent.length > 1) {
      const out = []; let i = 0, ok = true;
      while (i < sent.length) {
        let took = false;
        for (let j = sent.length; j > i; j--) {
          const c = sent.slice(i, j).join(' '); const t = j - i > 1 ? look(c) : T(c);
          if (t != null && (t !== c || !/[A-Za-z]{2}/.test(c))) { out.push(t); i = j; took = true; break; }
        }
        if (!took) { ok = false; break; }
      }
      if (ok) return out.join(' ');
    }
    for (const sep of SEPS) {
      if (!core.includes(sep)) continue;
      const bits = core.split(sep); let ok = true;
      const out = bits.map((b) => { if (!/[A-Za-z]{2}/.test(b) && !/^[A-Za-z]$/.test(b)) return b; const t = T(b); if (t === b) ok = false; return t; });
      if (ok) return out.join(sep);
    }
    return null;
  } finally { depth--; RECORD_OFF--; }
}
let RECORD_OFF = 0;
/** Translate with values: Tf('Day {0}/{1}', 3, 366). */
export function Tf(key, ...v) { let s = T(key); v.forEach((x, i) => { s = s.split('{' + i + '}').join(x); }); return s; }

// ---------------------------------------------------------------- DOM pass
const ORIG = new WeakMap(), MINE = new WeakMap();
const SKIP = '.vn-text, [data-noi18n], script, style, textarea, input';
function doText(n) {
  const p = n.parentElement; if (!p || p.closest(SKIP)) return;
  const cur = n.data; if (MINE.get(n) === cur) return;
  const orig = cur; const out = T(orig);
  ORIG.set(n, orig);
  if (out !== cur) { MINE.set(n, out); n.data = out; }
}
const ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
function doAttrs(el) {
  if (el.closest?.(SKIP) && !el.matches('input[placeholder]')) return;
  for (const a of ATTRS) {
    const v = el.getAttribute?.(a); if (!v) continue;
    const saved = el.getAttribute('data-i18n-' + a);
    if (saved != null && T(saved) === v) continue;      // already ours
    const out = T(v); if (out === v) continue;
    el.setAttribute('data-i18n-' + a, v); el.setAttribute(a, out);
  }
}
function walk(root) {
  if (root.nodeType === 3) return doText(root);
  if (root.nodeType !== 1 || root.matches?.(SKIP) && !root.matches('input[placeholder]')) return;
  doAttrs(root);
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
}
let OBS = null;
export function startDomPass() {
  if (OBS || typeof MutationObserver === 'undefined') return;
  OBS = new MutationObserver((list) => {
    if (LANG === 'en') return;
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') { if (ATTRS.includes(m.attributeName)) doAttrs(m.target); }
      else for (const n of m.addedNodes) walk(n);
    }
  });
  OBS.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  if (LANG !== 'en') walk(document.body);
}
/** Re-translate everything already on screen (after switching language). */
export function retranslate() {
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (n.nodeType === 3) { const o = ORIG.get(n); if (o != null && n.data === MINE.get(n)) { n.data = o; MINE.delete(n); } doText(n); }
    else for (const a of ATTRS) { const o = n.getAttribute('data-i18n-' + a); if (o != null) { n.setAttribute(a, o); n.removeAttribute('data-i18n-' + a); } doAttrs(n); }
  }
}

// ---------------------------------------------------------------- text shaping
const SEG = {};
const segmenter = (g) => (SEG[g] ||= (typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(LANG === 'th' ? 'th' : 'en', { granularity: g }) : null));
/** Split text into words of grapheme clusters, so Thai vowels and tone marks stay on their letters. */
export function wordsOf(text) {
  if (LANG !== 'th' || !segmenter('word')) return null;
  SEG.word = null; SEG.grapheme = null;   // segmenters follow the current language
  const out = []; const TH = /[\u0E00-\u0E7F]/;
  for (const w of segmenter('word').segment(text)) {
    const word = w.segment, space = /^\s+$/.test(word), g = [...segmenter('grapheme').segment(word)].map((x) => x.segment);
    // the dictionary splits colloquial words like เหรอ into เห|รอ: keep very short Thai pieces glued to their neighbour
    const prev = out[out.length - 1];
    if (prev && !prev.space && !space && TH.test(word) && TH.test(prev.word) && (g.length <= 2 || prev.g.length <= 2)) { prev.word += word; prev.g.push(...g); continue; }
    out.push({ word, space, g });
  }
  return out;
}
