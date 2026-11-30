// Seeded deterministic randomness. Mulberry32 + string hashing.
export function hashStr(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

export class RNG {
  constructor(seed) { this.s = (typeof seed === 'number' ? seed : hashStr(String(seed))) >>> 0; }
  next() {
    let t = (this.s += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
  chance(p) { return this.next() < p; }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  weighted(obj) {
    const entries = Object.entries(obj).filter(([, w]) => w > 0);
    const total = entries.reduce((s, [, w]) => s + w, 0);
    let r = this.next() * total;
    for (const [k, w] of entries) { if ((r -= w) <= 0) return k; }
    return entries.length ? entries[entries.length - 1][0] : null;
  }
}

// Derive a sub-stream: same seed + same key → same sequence (reproducible per day/slot).
export function streamFor(seed, ...keys) { return new RNG(hashStr(seed + '|' + keys.join('|'))); }

const WORDS = ['SAKURA', 'HOTARU', 'NAGISA', 'TSUKI', 'HOSHI', 'KAZE', 'YUKI', 'MOMIJI', 'NATSU', 'AME', 'SORA', 'HANABI', 'KOMOREBI', 'YUUHI', 'ASAHI', 'TANABATA'];
export function makeSeed() {
  const r = new RNG((Date.now() ^ (Math.random() * 1e9)) >>> 0);
  return `${r.pick(WORDS)}-${r.int(1000, 9999)}`;
}
export function normaliseSeed(s) { return String(s || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24); }
