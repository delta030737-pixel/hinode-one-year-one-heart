import { BG_FILES } from './data/bgfiles.js';
// Procedural 16-bit style backgrounds, drawn at 320x180 and scaled with nearest-neighbour.
// Every location has time-of-day, season and weather variations. Original artwork (code-generated).
export const BG_W = 320, BG_H = 180;

const TIME = {
  0: { sky: ['#9fd4ff', '#ffe9c9'], amb: 0, sun: '#fff3b0', name: 'morning' },
  1: { sky: ['#5fb4ff', '#c4ecff'], amb: 0, sun: '#fffbe0', name: 'afternoon' },
  2: { sky: ['#3b2a63', '#ff9e6b'], amb: 0.22, sun: '#ff7a4a', name: 'evening' },
  3: { sky: ['#0b1030', '#2a2a5e'], amb: 0.5, sun: '#f4f1d0', name: 'night' },
};
const FOLIAGE = {
  spring: { a: '#f7b6d2', b: '#e48bb5', c: '#fde0ec', ground: '#7fbf5c' },
  summer: { a: '#3e9a4a', b: '#2a7438', c: '#6cc260', ground: '#5fae4a' },
  autumn: { a: '#e8823a', b: '#c4502a', c: '#f6c04e', ground: '#a8a24a' },
  winter: { a: '#8a8070', b: '#6b6256', c: '#a69c8a', ground: '#e8eef6' },
};

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(a, b, t) { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
function shade(c, t) { return t < 0 ? mix(c, '#000000', -t) : mix(c, '#ffffff', t); }

function R(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

// banded, dithered vertical gradient
function grad(ctx, x, y, w, h, top, bot, bands = 8) {
  const bh = h / bands;
  for (let i = 0; i < bands; i++) {
    const c = mix(top, bot, i / (bands - 1));
    R(ctx, x, y + i * bh, w, Math.ceil(bh), c);
    if (i < bands - 1) {
      const n = mix(top, bot, (i + 1) / (bands - 1)); ctx.fillStyle = n;
      const yy = Math.round(y + (i + 1) * bh - 2);
      for (let xx = x; xx < x + w; xx += 2) ctx.fillRect(xx + ((yy >> 0) % 2), yy, 1, 1);
      for (let xx = x + 1; xx < x + w; xx += 2) ctx.fillRect(xx, yy + 1, 1, 1);
    }
  }
}
function dither(ctx, x, y, w, h, c, step = 2) { ctx.fillStyle = c; for (let yy = y; yy < y + h; yy++) for (let xx = x + (yy % step); xx < x + w; xx += step) ctx.fillRect(xx, yy, 1, 1); }

function sky(ctx, o, h = 120) {
  let [top, bot] = TIME[o.time].sky;
  if (o.wet) { top = mix(top, '#6b7486', 0.65); bot = mix(bot, '#9aa2b0', 0.65); }
  if (o.weather === 'snow') { top = mix(top, '#b9c4d8', 0.5); bot = mix(bot, '#e6ebf2', 0.5); }
  grad(ctx, 0, 0, BG_W, h, top, bot, 10);
  const r = rng(7);
  if (o.time === 3) for (let i = 0; i < 70; i++) R(ctx, r() * BG_W, r() * h * 0.8, 1, 1, r() > 0.8 ? '#ffffff' : '#9aa6d8');
  if (!o.wet && o.weather !== 'snow' && o.time !== 3) { const sx = o.time === 0 ? 60 : o.time === 1 ? 250 : 230; const sy = o.time === 2 ? h - 30 : 24; disc(ctx, sx, sy, o.time === 2 ? 12 : 9, TIME[o.time].sun); }
  if (o.time === 3) disc(ctx, 262, 26, 8, '#f4f1d0');
  clouds(ctx, o, h);
}
function disc(ctx, cx, cy, r, c) { for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); R(ctx, cx - w, cy + y, w * 2, 1, c); } }
function clouds(ctx, o, h) {
  const r = rng(o.seed + 3); const n = o.wet || o.weather === 'snow' ? 9 : o.weather === 'cloudy' ? 7 : 3;
  const base = o.time === 2 ? '#ffc8a8' : o.time === 3 ? '#3a3f6e' : '#ffffff';
  const c = o.wet ? '#7d8596' : o.weather === 'snow' ? '#d8dee8' : base;
  for (let i = 0; i < n; i++) {
    const x = r() * BG_W, y = 8 + r() * h * 0.4, w = 30 + r() * 50;
    R(ctx, x, y, w, 6, c); R(ctx, x + 6, y - 4, w * 0.6, 5, c); R(ctx, x + w * 0.3, y - 7, w * 0.3, 4, c);
    R(ctx, x, y + 5, w, 2, shade(c, -0.12));
  }
}
function hills(ctx, o, y, color, seed, amp = 10) {
  const r = rng(seed); ctx.fillStyle = color; let hgt = r() * amp;
  for (let x = 0; x < BG_W; x += 2) { hgt += (r() - 0.5) * 3; hgt = Math.max(0, Math.min(amp, hgt)); ctx.fillRect(x, y - hgt, 2, BG_H - y + hgt); }
}
function townSilhouette(ctx, o, y, seed) {
  const r = rng(seed); const c = o.time >= 2 ? '#3b2d4f' : mix(TIME[o.time].sky[1], '#5a6a8a', 0.55);
  let x = 0;
  while (x < BG_W) {
    const w = 10 + r() * 18, hh = 8 + r() * 22;
    R(ctx, x, y - hh, w, hh + 40, c);
    if (r() > 0.6) R(ctx, x + w / 2 - 1, y - hh - 6, 2, 6, c);
    if (o.time >= 2) for (let k = 0; k < 3; k++) if (r() > 0.5) R(ctx, x + 2 + r() * (w - 4), y - hh + 3 + r() * (hh - 4), 2, 2, '#ffd27a');
    x += w + 1;
  }
}
function house(ctx, x, y, w, h, o, r) {
  const walls = ['#efe2c8', '#d9c7a8', '#f3ead8', '#c9b79a', '#e8d4c0'];
  const roofs = ['#4a5a78', '#3e4a63', '#6b4a3a', '#5a5f70', '#7a3f3f'];
  const wall = walls[Math.floor(r() * walls.length)], roof = roofs[Math.floor(r() * roofs.length)];
  const dim = o.time === 2 ? -0.15 : o.time === 3 ? -0.45 : 0;
  R(ctx, x, y, w, h, shade(wall, dim));
  R(ctx, x, y + h - 2, w, 2, shade(wall, dim - 0.15));
  // tiled roof
  const rh = Math.round(h * 0.45);
  for (let i = 0; i < rh; i++) R(ctx, x - 4 + i * 0.4, y - rh + i, w + 8 - i * 0.8, 1, shade(roof, dim + (i % 3 === 0 ? 0.08 : 0)));
  if (o.weather === 'snow' || o.season === 'winter' && o.snowy) R(ctx, x - 3, y - rh, w + 6, 2, '#f4f8ff');
  // windows
  const lit = o.time >= 2;
  for (let wx = x + 4; wx < x + w - 6; wx += 10) { R(ctx, wx, y + 5, 6, 6, lit ? '#ffd98a' : shade('#7aa7c7', dim)); R(ctx, wx + 3, y + 5, 1, 6, shade(wall, dim - 0.2)); }
  R(ctx, x + w - 9, y + h - 12, 6, 10, shade('#6b4a32', dim));
}
function tree(ctx, x, y, s, o, r) {
  const f = FOLIAGE[o.season]; const dim = o.time === 2 ? -0.18 : o.time === 3 ? -0.5 : 0;
  R(ctx, x - 2, y - s * 0.6, 4, s * 0.6, shade('#6b4a32', dim));
  if (o.season === 'winter') {
    for (let i = 0; i < 5; i++) { R(ctx, x - s * 0.4 + i * s * 0.2, y - s * 0.9 - (i % 2) * 4, 1, s * 0.4, shade('#5a4030', dim)); }
    if (o.snowy) R(ctx, x - s * 0.4, y - s * 0.95, s * 0.8, 2, '#ffffff');
    return;
  }
  const cy = y - s * 0.85;
  for (let i = 0; i < 6; i++) { const ox = (r() - 0.5) * s * 0.9, oy = (r() - 0.5) * s * 0.5, rr = s * (0.28 + r() * 0.18); disc(ctx, x + ox, cy + oy, Math.round(rr), shade(f.b, dim)); }
  for (let i = 0; i < 5; i++) { const ox = (r() - 0.5) * s * 0.7, oy = (r() - 0.6) * s * 0.4, rr = s * (0.2 + r() * 0.12); disc(ctx, x + ox, cy + oy, Math.round(rr), shade(f.a, dim)); }
  for (let i = 0; i < 6; i++) R(ctx, x + (r() - 0.5) * s * 0.7, cy + (r() - 0.7) * s * 0.4, 2, 2, shade(f.c, dim));
}
function pole(ctx, x, y, h, o) {
  const c = o.time >= 2 ? '#2a2030' : '#5b4a44';
  R(ctx, x, y - h, 2, h, c); R(ctx, x - 6, y - h + 4, 14, 1, c); R(ctx, x - 4, y - h + 9, 10, 1, c);
}
function wires(ctx, x1, x2, y, o) {
  const c = o.time >= 2 ? '#20182a' : '#3a3036';
  for (let k = 0; k < 2; k++) for (let x = x1; x < x2; x++) { const t = (x - x1) / (x2 - x1); const sag = Math.sin(t * Math.PI) * 6; ctx.fillStyle = c; ctx.fillRect(x, Math.round(y + k * 5 + sag), 1, 1); }
}
function ground(ctx, o, y, color, seed) {
  R(ctx, 0, y, BG_W, BG_H - y, color);
  const r = rng(seed); for (let i = 0; i < 260; i++) R(ctx, r() * BG_W, y + r() * (BG_H - y), 1 + (r() > 0.7), 1, shade(color, (r() - 0.5) * 0.18));
}
function road(ctx, o, y) {
  const c = o.wet ? '#4c4f5a' : '#7a7a80';
  R(ctx, 0, y, BG_W, BG_H - y, c);
  for (let x = 6; x < BG_W; x += 28) R(ctx, x, y + (BG_H - y) / 2, 14, 2, '#e8e2c8');
  R(ctx, 0, y, BG_W, 3, '#a8a4a0');
  if (o.wet) dither(ctx, 0, y + 4, BG_W, BG_H - y - 4, '#6e7486', 5);
}
function night(ctx, o, amt) { if (amt <= 0) return; ctx.fillStyle = `rgba(20,10,50,${amt})`; ctx.fillRect(0, 0, BG_W, BG_H); }
function warm(ctx, amt) { ctx.fillStyle = `rgba(255,140,80,${amt})`; ctx.fillRect(0, 0, BG_W, BG_H); }
function windowView(ctx, x, y, w, h, o) {
  R(ctx, x - 3, y - 3, w + 6, h + 6, '#e9ddc6');
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.translate(x, y); ctx.scale(w / BG_W, h / 90);
  sky(ctx, o, 90); townSilhouette(ctx, o, 80, 11); ctx.restore();
  R(ctx, x + w / 2 - 1, y, 2, h, '#e9ddc6'); R(ctx, x, y + h / 2 - 1, w, 2, '#e9ddc6');
}
function planks(ctx, y, c1) { R(ctx, 0, y, BG_W, BG_H - y, c1); for (let yy = y; yy < BG_H; yy += 6) { R(ctx, 0, yy, BG_W, 1, shade(c1, -0.18)); for (let x = (yy * 7) % 40; x < BG_W; x += 40) R(ctx, x, yy, 1, 6, shade(c1, -0.12)); } }
function interiorDim(ctx, o) { if (o.time === 2) warm(ctx, 0.12); if (o.time === 3) night(ctx, o, 0.35); }

// ---------------------------------------------------------------- scenes
const SCENES = {
  riverside(ctx, o) {
    sky(ctx, o, 110); hills(ctx, o, 96, mix(TIME[o.time].sky[1], '#5a7a6a', 0.6), 4, 14);
    townSilhouette(ctx, o, 100, 21);
    // iron bridge
    const bc = o.time >= 2 ? '#3a2a3a' : '#8a3a3a';
    R(ctx, 0, 84, BG_W, 4, bc);
    for (let x = 0; x < BG_W; x += 20) { for (let i = 0; i < 14; i++) { R(ctx, x + i, 84 - i * 0.9, 1, 1, bc); R(ctx, x + 20 - i, 84 - i * 0.9, 1, 1, bc); } R(ctx, x, 71, 20, 1, bc); }
    for (let x = 30; x < BG_W; x += 70) R(ctx, x, 88, 6, 30, bc);
    if (o.time !== 3 && (o.seed % 2 === 0)) { R(ctx, 120, 74, 90, 9, '#e8e4d8'); R(ctx, 120, 78, 90, 2, '#3a7ac0'); for (let x = 124; x < 206; x += 9) R(ctx, x, 75, 5, 3, o.time >= 2 ? '#ffd27a' : '#6a8aa8'); }
    // river
    const water = o.time === 2 ? '#7a6aa8' : o.time === 3 ? '#1a2048' : o.wet ? '#5a6a7a' : '#5aa0d0';
    grad(ctx, 0, 110, BG_W, 22, water, shade(water, -0.2), 4);
    const r = rng(9); for (let i = 0; i < 40; i++) R(ctx, r() * BG_W, 112 + r() * 18, 6 + r() * 10, 1, shade(water, 0.25));
    // embankment
    const f = FOLIAGE[o.season];
    ground(ctx, o, 132, shade(f.ground, o.time === 2 ? -0.15 : o.time === 3 ? -0.5 : 0), 5);
    R(ctx, 0, 132, BG_W, 2, shade(f.ground, -0.25));
    if (o.season === 'spring') { const rr = rng(12); for (let i = 0; i < 4; i++) tree(ctx, 20 + i * 90, 136, 34, o, rr); }
    if (o.season === 'autumn') { const rr = rng(13); for (let i = 0; i < 90; i++) R(ctx, rr() * BG_W, 136 + rr() * 40, 1, 2, rr() > 0.5 ? '#f08ab0' : '#ffffff'); }
  },
  park(ctx, o) {
    sky(ctx, o, 120); townSilhouette(ctx, o, 104, 31);
    const f = FOLIAGE[o.season]; const dim = o.time === 2 ? -0.15 : o.time === 3 ? -0.5 : 0;
    ground(ctx, o, 112, shade(f.ground, dim), 6);
    const r = rng(15); for (let i = 0; i < 5; i++) tree(ctx, 20 + i * 72 + r() * 10, 120, 40 + r() * 14, o, r);
    // pond
    R(ctx, 190, 140, 110, 22, shade('#4f8fc0', dim)); R(ctx, 192, 142, 106, 2, shade('#9ad0f0', dim));
    // bench & swings
    R(ctx, 40, 140, 44, 4, shade('#8a5a3a', dim)); R(ctx, 40, 134, 44, 3, shade('#8a5a3a', dim)); R(ctx, 42, 144, 3, 8, '#3a3036'); R(ctx, 79, 144, 3, 8, '#3a3036');
    R(ctx, 120, 108, 2, 36, '#c04a3a'); R(ctx, 160, 108, 2, 36, '#c04a3a'); R(ctx, 120, 108, 42, 2, '#c04a3a');
    R(ctx, 130, 110, 1, 24, '#3a3036'); R(ctx, 140, 110, 1, 24, '#3a3036'); R(ctx, 128, 134, 14, 2, '#6b4a32');
    pole(ctx, 300, 112, 60, o); wires(ctx, 220, 300, 56, o);
    if (o.time >= 2) { R(ctx, 104, 100, 2, 44, '#2a2030'); disc(ctx, 105, 98, 3, '#ffe9a0'); }
  },
  shrine(ctx, o) {
    sky(ctx, o, 120);
    const f = FOLIAGE[o.season]; const r = rng(17);
    for (let i = 0; i < 8; i++) tree(ctx, i * 44 + r() * 10, 108, 48, { ...o, season: o.season === 'winter' ? 'winter' : 'summer' }, r);
    const dim = o.time === 2 ? -0.15 : o.time === 3 ? -0.5 : 0;
    ground(ctx, o, 108, shade(o.season === 'winter' ? '#e8eef6' : '#b8a888', dim), 8);
    // stone steps
    for (let i = 0; i < 8; i++) R(ctx, 110 - i * 6, 180 - i * 9, 100 + i * 12, 9, shade('#a8a090', dim - i * 0.02));
    for (let i = 0; i < 8; i++) R(ctx, 110 - i * 6, 180 - i * 9, 100 + i * 12, 1, shade('#7a7468', dim));
    // torii
    const red = shade('#d0402a', dim);
    R(ctx, 112, 40, 6, 72, red); R(ctx, 202, 40, 6, 72, red);
    R(ctx, 96, 34, 128, 6, shade('#2a1a1a', dim)); R(ctx, 100, 40, 120, 5, red); R(ctx, 104, 54, 112, 4, red); R(ctx, 156, 45, 8, 9, red);
    // lanterns
    for (const x of [70, 240]) { R(ctx, x, 120, 10, 4, shade('#9a9488', dim)); R(ctx, x + 2, 108, 6, 12, shade('#a8a090', dim)); R(ctx, x + 3, 111, 4, 4, o.time >= 2 ? '#ffd27a' : shade('#5a5448', dim)); R(ctx, x - 1, 104, 12, 4, shade('#9a9488', dim)); }
    if (o.snowy) { R(ctx, 96, 33, 128, 2, '#fff'); }
  },
  station(ctx, o) {
    sky(ctx, o, 110); townSilhouette(ctx, o, 96, 41);
    const dim = o.time === 2 ? -0.15 : o.time === 3 ? -0.5 : 0;
    // tracks
    R(ctx, 0, 118, BG_W, 22, shade('#6a6058', dim));
    for (let x = 0; x < BG_W; x += 8) R(ctx, x, 120, 5, 18, shade('#5a4030', dim));
    R(ctx, 0, 123, BG_W, 2, '#b8b8c0'); R(ctx, 0, 133, BG_W, 2, '#b8b8c0');
    // platform
    R(ctx, 0, 140, BG_W, 40, shade('#b8b0a0', dim)); R(ctx, 0, 140, BG_W, 3, '#f0d040');
    for (let x = 0; x < BG_W; x += 4) R(ctx, x, 144, 2, 1, shade('#8a8478', dim));
    // roof
    R(ctx, 0, 40, BG_W, 8, shade('#5a6070', dim)); R(ctx, 0, 48, BG_W, 2, shade('#3a4050', dim));
    for (let x = 30; x < BG_W; x += 90) R(ctx, x, 50, 4, 90, shade('#7a8090', dim));
    // sign
    R(ctx, 120, 58, 80, 18, '#ffffff'); R(ctx, 120, 58, 80, 2, '#2a6ab0'); R(ctx, 120, 74, 80, 2, '#2a6ab0');
    ctx.fillStyle = '#20202a'; ctx.font = '8px monospace'; ctx.fillText('ASAHIGAOKA', 133, 70);
    R(ctx, 30, 150, 50, 4, '#c04a3a'); R(ctx, 32, 154, 3, 8, '#3a3036'); R(ctx, 75, 154, 3, 8, '#3a3036');
    if (o.time >= 2) for (let x = 60; x < BG_W; x += 90) { R(ctx, x, 50, 10, 3, '#fff6c0'); }
  },
  station_night(ctx, o) { SCENES.station(ctx, { ...o, time: 3 }); },
  shotengai(ctx, o) {
    const dim = o.time === 2 ? -0.1 : o.time === 3 ? -0.4 : 0;
    // covered arcade roof
    grad(ctx, 0, 0, BG_W, 40, shade('#c8d8e8', dim), shade('#e8eef2', dim), 4);
    for (let x = 0; x < BG_W; x += 16) R(ctx, x, 0, 2, 40, shade('#98a8b8', dim));
    R(ctx, 0, 38, BG_W, 4, shade('#6a7888', dim));
    // shops
    const shops = [['#e85a5a', 'FLOWERS'], ['#5a8ae8', 'BOUTIQUE'], ['#e8b05a', 'BAKERY'], ['#6ac08a', 'TOYS'], ['#c05ae8', 'ACCESS.']];
    shops.forEach(([c, n], i) => {
      const x = i * 64;
      R(ctx, x, 42, 63, 90, shade('#efe2c8', dim));
      R(ctx, x, 42, 63, 14, shade(c, dim)); ctx.fillStyle = '#fff'; ctx.font = '7px monospace'; ctx.fillText(n, x + 6, 52);
      for (let k = 0; k < 8; k++) R(ctx, x + k * 8, 56, 8, 6, k % 2 ? shade(c, dim) : '#ffffff');
      R(ctx, x + 6, 66, 51, 40, o.time >= 2 ? '#ffe7a8' : shade('#bcd8e8', dim));
      R(ctx, x + 6, 106, 51, 2, shade('#6a5a4a', dim));
      if (i === 0) { const r = rng(3); for (let k = 0; k < 14; k++) R(ctx, x + 8 + r() * 46, 96 + r() * 10, 3, 3, ['#ff8ab0', '#ffd23f', '#ffffff', '#c0a0ff'][k % 4]); }
    });
    // lanterns
    for (let x = 20; x < BG_W; x += 40) { R(ctx, x, 40, 1, 6, '#3a3036'); R(ctx, x - 3, 46, 7, 9, o.time >= 2 ? '#ff7a5a' : '#e05a3a'); R(ctx, x - 3, 49, 7, 1, '#2a1a1a'); }
    // floor tiles
    R(ctx, 0, 132, BG_W, 48, shade('#c8bca8', dim));
    for (let y = 132; y < BG_H; y += 8) for (let x = ((y / 8) % 2) * 8; x < BG_W; x += 16) R(ctx, x, y, 8, 8, shade('#b8ac98', dim));
    if (o.decor === 'christmas') for (let x = 0; x < BG_W; x += 6) R(ctx, x, 41 + Math.sin(x / 9) * 2, 2, 2, ['#ff4a4a', '#4aff7a', '#ffd23f', '#6ab0ff'][(x / 6) % 4]);
  },
  wagashi(ctx, o) {
    const dim = o.time === 2 ? -0.1 : 0;
    R(ctx, 0, 0, BG_W, BG_H, shade('#e8d8b8', dim));
    // wooden beams
    for (let x = 0; x < BG_W; x += 80) R(ctx, x, 0, 6, 120, shade('#6b4a32', dim));
    R(ctx, 0, 0, BG_W, 10, shade('#4a3424', dim)); R(ctx, 0, 30, BG_W, 4, shade('#6b4a32', dim));
    // noren curtain
    for (let i = 0; i < 6; i++) R(ctx, 92 + i * 23, 34, 21, 32, shade('#2a3a6a', dim));
    ctx.fillStyle = '#fff'; ctx.font = '10px monospace'; ctx.fillText('KUROSAKI-DO', 118, 54);
    // display case
    R(ctx, 30, 104, 260, 46, shade('#8a6448', dim)); R(ctx, 34, 86, 252, 22, '#cfe6ef'); R(ctx, 34, 86, 252, 2, '#ffffff');
    const sweets = ['#f7b6d2', '#ffffff', '#7a4a3a', '#a8d88a', '#f6c04e', '#e8823a'];
    for (let i = 0; i < 16; i++) { const x = 40 + i * 15; disc(ctx, x + 4, 100, 4, sweets[i % 6]); R(ctx, x + 2, 98, 2, 1, '#ffffff'); }
    planks(ctx, 150, shade('#a07850', dim));
    R(ctx, 260, 60, 30, 24, shade('#f4ead8', dim)); R(ctx, 262, 62, 26, 20, shade('#d0402a', dim));
  },
  cafe(ctx, o) {
    const dim = o.time === 3 ? -0.3 : 0;
    R(ctx, 0, 0, BG_W, 110, shade('#7a4a3a', dim));
    for (let x = 0; x < BG_W; x += 12) R(ctx, x, 0, 1, 110, shade('#6a3a2a', dim));
    windowView(ctx, 30, 20, 90, 50, o); windowView(ctx, 200, 20, 90, 50, o);
    R(ctx, 0, 76, BG_W, 6, shade('#3a2018', dim));
    // counter
    R(ctx, 130, 70, 60, 50, shade('#5a3020', dim)); R(ctx, 128, 68, 64, 4, shade('#d8b088', dim));
    for (let i = 0; i < 4; i++) R(ctx, 136 + i * 14, 58, 6, 10, ['#ff8ab0', '#ffe9a0', '#a8e0ff', '#c0ff9a'][i]);
    // checkered floor
    for (let y = 110; y < BG_H; y += 10) for (let x = 0; x < BG_W; x += 10) R(ctx, x, y, 10, 10, ((x + y) / 10) % 2 ? shade('#f4ece0', dim) : shade('#2a2028', dim));
    // tables
    for (const x of [40, 230]) { R(ctx, x, 120, 50, 5, shade('#d8d0c0', dim)); R(ctx, x + 23, 125, 4, 30, '#3a3036'); R(ctx, x + 10, 116, 6, 4, '#ff6a9a'); }
    for (let x = 20; x < BG_W; x += 80) { R(ctx, x + 18, 0, 2, 12, '#2a2030'); disc(ctx, x + 19, 15, 4, '#ffe0a0'); }
    interiorDim(ctx, o);
  },
  konbini(ctx, o) {
    R(ctx, 0, 0, BG_W, BG_H, '#f4f8fa');
    R(ctx, 0, 0, BG_W, 14, '#2a8a4a'); R(ctx, 0, 14, BG_W, 4, '#ff7a2a'); R(ctx, 0, 18, BG_W, 3, '#2a5ab0');
    for (let x = 10; x < BG_W; x += 60) R(ctx, x, 24, 40, 3, '#ffffff');
    // shelves
    for (let s = 0; s < 3; s++) {
      const y = 40 + s * 30;
      R(ctx, 10, y + 22, 200, 4, '#a8b0b8');
      const r = rng(20 + s); for (let x = 12; x < 208; x += 7) R(ctx, x, y + 6 + r() * 4, 6, 16 - r() * 4, ['#ff6a6a', '#ffd23f', '#6ab0ff', '#7ae08a', '#ff9ad0', '#ffffff'][Math.floor(r() * 6)]);
    }
    // fridges
    R(ctx, 220, 30, 96, 110, '#d0e4f0'); for (let x = 222; x < 316; x += 24) { R(ctx, x, 32, 22, 106, '#a8d0ec'); R(ctx, x + 18, 70, 2, 20, '#ffffff'); }
    R(ctx, 0, 140, BG_W, 40, '#e8e8ec'); for (let x = 0; x < BG_W; x += 20) R(ctx, x, 140, 1, 40, '#d0d0d8'); for (let y = 140; y < 180; y += 20) R(ctx, 0, y, BG_W, 1, '#d0d0d8');
    if (o.time >= 2) { ctx.fillStyle = 'rgba(30,20,60,0.12)'; ctx.fillRect(0, 0, BG_W, BG_H); }
  },
  bookstore(ctx, o) {
    const dim = o.time >= 2 ? -0.15 : 0;
    R(ctx, 0, 0, BG_W, BG_H, shade('#5a3a2a', dim));
    for (let s = 0; s < 5; s++) {
      const y = 10 + s * 26; R(ctx, 0, y + 22, BG_W, 4, shade('#3a2418', dim));
      const r = rng(30 + s); let x = 4;
      while (x < BG_W - 4) { const w = 3 + Math.floor(r() * 5), h = 14 + r() * 7; R(ctx, x, y + 22 - h, w, h, shade(['#c04a3a', '#3a6ab0', '#e8c060', '#4a8a5a', '#8a4ab0', '#e8e0d0', '#2a2a3a'][Math.floor(r() * 7)], dim)); x += w + (r() > 0.9 ? 6 : 0); }
    }
    R(ctx, 0, 142, BG_W, 38, shade('#8a6448', dim)); planks(ctx, 150, shade('#7a5438', dim));
    R(ctx, 220, 120, 80, 22, shade('#4a3020', dim)); for (let i = 0; i < 4; i++) R(ctx, 226 + i * 18, 112, 12, 8, '#2a2a2a');
  },
  arcade(ctx, o) {
    R(ctx, 0, 0, BG_W, BG_H, '#1a1028');
    for (let x = 0; x < BG_W; x += 4) R(ctx, x, 0, 2, 30, x % 8 ? '#2a1a40' : '#24183a');
    ctx.fillStyle = '#ff4ab0'; ctx.font = '12px monospace'; ctx.fillText('GAME CENTER NEON', 96, 20);
    R(ctx, 90, 24, 140, 2, '#4ae8ff');
    const cols = ['#ff4a8a', '#4ae8ff', '#ffd23f', '#7aff6a', '#c06aff'];
    for (let i = 0; i < 5; i++) {
      const x = 12 + i * 62;
      R(ctx, x, 40, 50, 100, '#2a2a3e'); R(ctx, x + 4, 46, 42, 34, cols[i]); R(ctx, x + 6, 48, 38, 30, '#0a0a18');
      const r = rng(i + 40); for (let k = 0; k < 10; k++) R(ctx, x + 8 + r() * 32, 50 + r() * 24, 3, 2, cols[(i + k) % 5]);
      R(ctx, x + 4, 86, 42, 10, '#3a3a52'); disc(ctx, x + 14, 91, 3, '#ff4a4a'); disc(ctx, x + 26, 91, 3, '#4a8aff'); disc(ctx, x + 38, 91, 3, '#ffd23f');
      R(ctx, x, 38, 50, 3, cols[i]);
    }
    R(ctx, 0, 140, BG_W, 40, '#2a1a3a'); for (let x = 0; x < BG_W; x += 16) for (let y = 140; y < 180; y += 16) if ((x + y) % 32 === 0) R(ctx, x, y, 16, 16, '#341f48');
    // crane machine glow
    R(ctx, 282, 60, 34, 80, 'rgba(255,180,240,0.25)');
  },
  home(ctx, o) {
    const dim = o.time === 3 ? -0.3 : 0;
    R(ctx, 0, 0, BG_W, 120, shade('#e8dcc8', dim));
    for (let x = 0; x < BG_W; x += 40) R(ctx, x, 0, 2, 120, shade('#d8ccb8', dim));
    windowView(ctx, 180, 18, 110, 64, o);
    // curtain
    R(ctx, 170, 12, 14, 76, shade('#f2a8c0', dim)); R(ctx, 286, 12, 14, 76, shade('#f2a8c0', dim));
    // desk
    R(ctx, 20, 80, 110, 6, shade('#8a6448', dim)); R(ctx, 24, 86, 4, 40, shade('#6b4a32', dim)); R(ctx, 122, 86, 4, 40, shade('#6b4a32', dim));
    R(ctx, 40, 66, 26, 14, shade('#3a3a4a', dim)); R(ctx, 42, 68, 22, 10, o.time >= 2 ? '#8ad0ff' : '#2a2a3a');
    for (let i = 0; i < 6; i++) R(ctx, 80 + i * 6, 64, 5, 16, ['#c04a3a', '#3a6ab0', '#e8c060', '#4a8a5a', '#8a4ab0', '#e8e0d0'][i]);
    R(ctx, 30, 24, 40, 30, shade('#ffffff', dim)); R(ctx, 32, 26, 36, 26, shade('#ffb0c8', dim)); disc(ctx, 50, 36, 6, shade('#fff0a0', dim)); R(ctx, 34, 44, 32, 6, shade('#7a5ab0', dim)); // poster
    // bookshelf
    R(ctx, 136, 28, 28, 92, shade('#8a6448', dim)); for (let k = 0; k < 4; k++) { R(ctx, 138, 32 + k * 22, 24, 18, shade('#5a3a2a', dim)); for (let b = 0; b < 5; b++) R(ctx, 139 + b * 4.6, 36 + k * 22, 4, 14, shade(['#c04a3a', '#3a6ab0', '#e8c060', '#4a8a5a', '#e8e0d0'][(b + k) % 5], dim)); }
    // lamp, clock, plant
    R(ctx, 112, 60, 2, 20, '#3a3036'); R(ctx, 106, 54, 14, 7, shade('#ffd27a', dim)); if (o.time >= 2) { ctx.fillStyle = 'rgba(255,220,140,0.18)'; ctx.fillRect(90, 60, 50, 30); }
    disc(ctx, 100, 18, 7, shade('#ffffff', dim)); R(ctx, 100, 13, 1, 5, '#2a2030'); R(ctx, 100, 18, 4, 1, '#2a2030');
    R(ctx, 300, 104, 12, 16, shade('#c06a3a', dim)); disc(ctx, 306, 98, 7, shade('#4a9a4a', dim)); disc(ctx, 302, 94, 4, shade('#6cc260', dim));
    // rug and bag
    R(ctx, 30, 140, 100, 26, shade('#d07a8a', dim)); R(ctx, 34, 144, 92, 18, shade('#e898a8', dim)); R(ctx, 120, 120, 16, 12, shade('#3a3a5a', dim));
    // tatami floor
    R(ctx, 0, 120, BG_W, 60, shade('#c8c088', dim));
    for (let x = 0; x < BG_W; x += 80) R(ctx, x, 120, 2, 60, shade('#5a6a3a', dim));
    R(ctx, 0, 150, BG_W, 2, shade('#5a6a3a', dim));
    // futon
    R(ctx, 150, 130, 140, 34, shade('#f4f0ff', dim)); R(ctx, 150, 130, 34, 34, shade('#ffffff', dim)); R(ctx, 184, 130, 106, 34, shade('#9ab0e8', dim));
    if (o.time === 3) { ctx.fillStyle = 'rgba(255,220,140,0.12)'; ctx.fillRect(0, 0, BG_W, BG_H); }
  },
  classroom(ctx, o) {
    const dim = o.time >= 2 ? -0.1 : 0;
    R(ctx, 0, 0, BG_W, 130, shade('#ece4d0', dim));
    R(ctx, 0, 100, BG_W, 30, shade('#b89c78', dim));
    // blackboard
    R(ctx, 30, 20, 170, 66, shade('#6b4a32', dim)); R(ctx, 34, 24, 162, 58, shade('#2f5a44', dim));
    ctx.fillStyle = '#e8f0e8'; ctx.font = '7px monospace'; ctx.fillText('2-B   HOMEROOM', 44, 38); ctx.fillText('x² + 3x − 4 = 0', 44, 54); ctx.fillText('Exams: soon!', 120, 72);
    R(ctx, 40, 84, 150, 2, shade('#a08060', dim));
    // windows
    for (let i = 0; i < 2; i++) windowView(ctx, 220 + i * 50, 16, 42, 70, o);
    // desks
    for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
      const x = 10 + i * 52 + row * 10, y = 132 + row * 22;
      R(ctx, x, y, 38, 4, shade('#d8b888', dim)); R(ctx, x + 2, y + 4, 2, 14, '#5a5a62'); R(ctx, x + 34, y + 4, 2, 14, '#5a5a62');
    }
    R(ctx, 0, 130, BG_W, 2, shade('#8a6a4a', dim)); planks(ctx, 170, shade('#b89c78', dim));
    interiorDim(ctx, o);
  },
  library(ctx, o) {
    const dim = o.time >= 2 ? -0.12 : 0;
    R(ctx, 0, 0, BG_W, BG_H, shade('#d8ccb0', dim));
    windowView(ctx, 14, 14, 70, 60, o); windowView(ctx, 236, 14, 70, 60, o);
    for (let s2 = 0; s2 < 4; s2++) {
      const y = 10 + s2 * 26; R(ctx, 96, y + 22, 128, 4, shade('#7a5438', dim));
      const r = rng(130 + s2); let x = 98;
      while (x < 222) { const w = 3 + Math.floor(r() * 4), h = 13 + r() * 7; R(ctx, x, y + 22 - h, w, h, shade(['#8a3a3a', '#3a5a8a', '#c8a050', '#3a6a4a', '#e8e0d0'][Math.floor(r() * 5)], dim)); x += w; }
    }
    R(ctx, 96, 6, 128, 4, shade('#7a5438', dim));
    R(ctx, 140, 112, 40, 10, '#ffffff'); ctx.fillStyle = '#3a3036'; ctx.font = '7px monospace'; ctx.fillText('QUIET', 148, 120);
    planks(ctx, 128, shade('#b89c78', dim));
    R(ctx, 30, 134, 260, 8, shade('#8a6448', dim)); R(ctx, 36, 142, 4, 30, shade('#6b4a32', dim)); R(ctx, 280, 142, 4, 30, shade('#6b4a32', dim));
    for (let i = 0; i < 5; i++) { R(ctx, 50 + i * 50, 128, 14, 6, shade(['#e8e0d0', '#c04a3a', '#3a6ab0'][i % 3], dim)); }
    disc(ctx, 230, 130, 4, '#e8e0a0'); R(ctx, 229, 124, 1, 6, '#3a3036');
    interiorDim(ctx, o);
  },
  rooftop(ctx, o) {
    sky(ctx, o, 130); townSilhouette(ctx, o, 118, 51); hills(ctx, o, 112, mix(TIME[o.time].sky[1], '#4a6a5a', 0.5), 52, 10);
    const dim = o.time === 2 ? -0.15 : o.time === 3 ? -0.5 : 0;
    R(ctx, 0, 130, BG_W, 50, shade('#a8a8a0', dim));
    for (let x = 0; x < BG_W; x += 24) R(ctx, x, 130, 1, 50, shade('#8a8a84', dim));
    if (o.wet) dither(ctx, 0, 132, BG_W, 48, '#7a8090', 4);
    // chain-link fence
    const fc = o.time >= 2 ? '#3a3040' : '#6a7078';
    for (let x = 0; x < BG_W; x += 6) for (let y = 70; y < 130; y += 6) { ctx.fillStyle = fc; ctx.fillRect(x + ((y / 6) % 2) * 3, y, 1, 1); ctx.fillRect(x + 2, y + 3, 1, 1); }
    R(ctx, 0, 68, BG_W, 3, fc); for (let x = 0; x < BG_W; x += 40) R(ctx, x, 68, 3, 62, fc);
    R(ctx, 250, 96, 60, 34, shade('#d8d4c8', dim)); R(ctx, 260, 104, 14, 26, shade('#6a7078', dim));
  },
  schoolyard(ctx, o) {
    sky(ctx, o, 100);
    const dim = o.time === 2 ? -0.15 : o.time === 3 ? -0.5 : 0;
    // school building
    R(ctx, 40, 40, 240, 60, shade('#ece8de', dim)); R(ctx, 40, 38, 240, 4, shade('#c8c0b0', dim));
    for (let fl = 0; fl < 3; fl++) for (let i = 0; i < 12; i++) R(ctx, 48 + i * 19, 46 + fl * 18, 12, 10, o.time >= 2 ? (i % 3 ? '#ffd98a' : '#5a6a8a') : shade('#8ab8d8', dim));
    R(ctx, 150, 26, 20, 14, shade('#ece8de', dim)); disc(ctx, 160, 33, 5, '#ffffff'); R(ctx, 160, 30, 1, 4, '#2a2a2a');
    // track
    ground(ctx, o, 100, shade('#c87850', dim), 9);
    for (let k = 0; k < 4; k++) R(ctx, 0, 116 + k * 14, BG_W, 1, '#ffffff');
    R(ctx, 0, 100, BG_W, 2, shade('#a05838', dim));
    const r = rng(60); if (o.season === 'spring') for (let i = 0; i < 3; i++) tree(ctx, 16 + i * 140, 104, 36, o, r);
  },
  clubroom(ctx, o) {
    // red safelight darkroom feel mixed with a cluttered club room
    R(ctx, 0, 0, BG_W, BG_H, '#3a1a20');
    R(ctx, 0, 0, BG_W, 120, '#4a2028');
    // prints on strings
    for (let k = 0; k < 2; k++) { const y = 24 + k * 30; for (let x = 0; x < BG_W; x++) R(ctx, x, y + Math.sin(x / 50) * 2, 1, 1, '#1a0a10'); for (let i = 0; i < 7; i++) { const x = 20 + i * 42 + k * 12; R(ctx, x, y + 2, 26, 18, '#f0e6e0'); R(ctx, x + 2, y + 4, 22, 14, ['#6a5a5a', '#8a7a7a', '#4a3a3a'][(i + k) % 3]); R(ctx, x + 12, y - 1, 2, 4, '#c0c0c0'); } }
    // sink with trays
    R(ctx, 20, 110, 280, 10, '#2a1418'); for (let i = 0; i < 3; i++) R(ctx, 40 + i * 80, 104, 60, 8, '#d0d0c8');
    disc(ctx, 290, 14, 6, '#ff3a3a');
    R(ctx, 0, 120, BG_W, 60, '#2a1418'); planks(ctx, 150, '#3a1e22');
    ctx.fillStyle = 'rgba(255,40,40,0.12)'; ctx.fillRect(0, 0, BG_W, BG_H);
  },
  festival(ctx, o) {
    SCENES.shrine(ctx, { ...o, time: 3 });
    // stalls
    const cols = ['#e84a4a', '#ffffff'];
    for (let i = 0; i < 4; i++) { const x = i * 84 - 6; R(ctx, x, 120, 70, 40, '#5a3a2a'); for (let k = 0; k < 7; k++) R(ctx, x + k * 10, 110, 10, 12, cols[k % 2]); R(ctx, x, 120, 70, 3, '#ffd27a'); R(ctx, x + 6, 126, 58, 10, '#ffe0a0'); }
    // lantern strings
    for (let k = 0; k < 2; k++) for (let x = 0; x < BG_W; x += 18) { const y = 30 + k * 26 + Math.sin(x / 40) * 4; R(ctx, x, y, 7, 9, k ? '#ff7a5a' : '#ffd27a'); R(ctx, x, y + 3, 7, 1, '#8a2a1a'); }
    // fireworks
    const r = rng(o.seed + 70);
    for (let f = 0; f < 3; f++) { const cx = 40 + r() * 240, cy = 20 + r() * 40, c = ['#ff6ab0', '#ffd23f', '#6ae8ff', '#b06aff'][f % 4]; for (let a = 0; a < 16; a++) { const ang = a / 16 * Math.PI * 2; for (let d = 4; d < 16; d += 3) R(ctx, cx + Math.cos(ang) * d, cy + Math.sin(ang) * d, 1, 1, c); } }
  },
  beach(ctx, o) {
    sky(ctx, o, 100);
    grad(ctx, 0, 90, BG_W, 40, '#3a9ad8', '#6ac8e8', 5);
    const r = rng(80); for (let i = 0; i < 40; i++) R(ctx, r() * BG_W, 92 + r() * 36, 8, 1, '#c8f0ff');
    R(ctx, 0, 128, BG_W, 4, '#ffffff'); dither(ctx, 0, 126, BG_W, 3, '#ffffff', 3);
    ground(ctx, o, 132, '#f0dca0', 11);
    R(ctx, 220, 100, 2, 50, '#5a3a2a'); for (let i = 0; i < 30; i++) R(ctx, 196 + i * 1.7, 98 - Math.sin(i / 30 * Math.PI) * 12, 2, 4, i % 6 < 3 ? '#ff5a7a' : '#ffffff');
    disc(ctx, 80, 150, 6, '#e8a050'); R(ctx, 74, 146, 4, 4, '#c08030');
  },
  observatory(ctx, o) {
    const oo = { ...o, time: 3 }; sky(ctx, oo, 140);
    const r = rng(90); for (let i = 0; i < 120; i++) R(ctx, r() * BG_W, r() * 90, 1, 1, r() > 0.85 ? '#ffffff' : '#c0c8ff');
    for (let i = 0; i < 60; i++) R(ctx, 100 + r() * 120 + Math.sin(i) * 20, r() * 90, 1, 1, 'rgba(220,220,255,0.6)');
    hills(ctx, oo, 140, '#141830', 91, 16);
    // dome
    disc(ctx, 230, 120, 30, '#2a2e48'); R(ctx, 200, 120, 60, 30, '#2a2e48'); R(ctx, 222, 90, 16, 30, '#0b1030');
    R(ctx, 0, 150, BG_W, 30, '#101428');
  },
  shrine_dawn(ctx, o) {
    SCENES.shrine(ctx, { ...o, time: 0, season: 'spring', weather: 'sunny', wet: false });
    ctx.fillStyle = 'rgba(255,200,220,0.18)'; ctx.fillRect(0, 0, BG_W, BG_H);
    const r = rng(99); for (let i = 0; i < 60; i++) R(ctx, r() * BG_W, r() * BG_H, 2, 1, i % 2 ? '#ffd0e4' : '#ffffff');
  },
  entrance(ctx, o) {
    const dim = o.time === 2 ? -0.12 : o.time === 3 ? -0.4 : 0;
    R(ctx, 0, 0, BG_W, BG_H, shade('#e4ddd0', dim));
    // glass doors with outside view
    windowView(ctx, 230, 14, 80, 96, o);
    R(ctx, 268, 14, 3, 96, '#c8c0b0');
    // shoe lockers: rows of small doors
    for (let col = 0; col < 4; col++) {
      const x = 8 + col * 54;
      R(ctx, x, 20, 50, 118, shade('#8a9aa8', dim)); R(ctx, x, 20, 50, 3, shade('#6a7a88', dim));
      for (let row = 0; row < 6; row++) for (let k = 0; k < 3; k++) {
        const bx = x + 3 + k * 15.5, by = 25 + row * 18.5;
        R(ctx, bx, by, 14, 16, shade('#b8c4d0', dim)); R(ctx, bx, by + 13, 14, 3, shade('#9aa8b6', dim)); R(ctx, bx + 10, by + 6, 2, 3, shade('#5a6a78', dim));
        if ((row * 3 + k + col) % 7 === 0) R(ctx, bx + 2, by + 2, 6, 3, shade('#ffffff', dim));
      }
    }
    // step & tiled floor
    R(ctx, 0, 138, BG_W, 6, shade('#a8a090', dim)); R(ctx, 0, 144, BG_W, 36, shade('#c8beb0', dim));
    for (let x = 0; x < BG_W; x += 16) for (let y = 144; y < BG_H; y += 12) R(ctx, x + ((y / 12) % 2) * 8, y, 1, 12, shade('#b0a698', dim));
    R(ctx, 12, 146, 10, 4, '#3a3036'); R(ctx, 24, 147, 10, 4, '#3a3036'); R(ctx, 120, 150, 9, 3, '#8a2a3a'); R(ctx, 131, 150, 9, 3, '#8a2a3a');
    interiorDim(ctx, o);
  },
  cafeteria(ctx, o) {
    const dim = o.time >= 2 ? -0.1 : 0;
    R(ctx, 0, 0, BG_W, 120, shade('#f0e6d0', dim));
    for (let i = 0; i < 3; i++) windowView(ctx, 20 + i * 70, 14, 56, 44, o);
    // counter & menu board
    R(ctx, 228, 16, 84, 44, shade('#2f4a3c', dim)); R(ctx, 226, 14, 88, 3, shade('#8a6448', dim));
    ctx.fillStyle = '#f0f0e0'; ctx.font = '7px monospace'; ctx.fillText('MENU', 258, 26); ctx.fillText('Curry   400', 234, 38); ctx.fillText('Udon    350', 234, 48); ctx.fillText('Yakisoba 180', 234, 57);
    R(ctx, 220, 66, 100, 36, shade('#c0c8d0', dim)); R(ctx, 220, 64, 100, 4, shade('#e8ecf0', dim));
    for (let i = 0; i < 5; i++) { R(ctx, 226 + i * 18, 58, 12, 7, ['#e8a050', '#f0e0a0', '#c06a3a', '#a8d88a', '#ffffff'][i]); }
    // long tables & stools
    R(ctx, 0, 120, BG_W, 60, shade('#c8b898', dim));
    for (let y = 120; y < BG_H; y += 10) R(ctx, 0, y, BG_W, 1, shade('#b8a888', dim));
    for (const ty of [116, 148]) {
      R(ctx, 10, ty, 200, 7, shade('#e8e0d0', dim)); R(ctx, 10, ty + 7, 200, 2, shade('#b8b0a0', dim));
      for (let x = 20; x < 210; x += 40) { R(ctx, x, ty + 9, 3, 14, '#6a6a72'); disc(ctx, x + 12, ty + 22, 4, shade('#d0402a', dim)); }
      for (let x = 30; x < 200; x += 46) { R(ctx, x, ty - 4, 14, 5, '#ffffff'); R(ctx, x + 2, ty - 6, 10, 3, ['#e8a050', '#c06a3a', '#f0e0a0'][(x / 46 | 0) % 3]); }
    }
    interiorDim(ctx, o);
  },
  music(ctx, o) {
    const dim = o.time >= 2 ? -0.12 : 0;
    R(ctx, 0, 0, BG_W, 124, shade('#e8dcc4', dim));
    // acoustic wall panels
    for (let x = 0; x < BG_W; x += 8) for (let y = 0; y < 124; y += 8) if ((x + y) % 16 === 0) R(ctx, x + 3, y + 3, 1, 1, shade('#c8bca4', dim));
    // staff board
    R(ctx, 20, 18, 140, 54, shade('#2f4a3c', dim)); for (let k = 0; k < 5; k++) R(ctx, 26, 30 + k * 6, 128, 1, '#d8e0d8');
    for (let i = 0; i < 8; i++) { disc(ctx, 40 + i * 14, 30 + ((i * 3) % 5) * 6, 2, '#f0f0e0'); R(ctx, 42 + i * 14, 18 + ((i * 3) % 5) * 6, 1, 12, '#f0f0e0'); }
    // composer portraits
    for (let i = 0; i < 4; i++) { R(ctx, 176 + i * 34, 16, 26, 32, shade('#8a6448', dim)); R(ctx, 179 + i * 34, 19, 20, 26, shade('#d8c8a8', dim)); disc(ctx, 189 + i * 34, 28, 5, shade('#f0d8c0', dim)); R(ctx, 182 + i * 34, 34, 14, 10, shade('#3a3036', dim)); R(ctx, 184 + i * 34, 22, 10, 4, shade('#f4f4f4', dim)); }
    // grand piano
    R(ctx, 170, 86, 120, 40, '#14101a'); R(ctx, 174, 80, 100, 8, '#20182a'); disc(ctx, 286, 104, 20, '#14101a');
    for (let k = 0; k < 24; k++) R(ctx, 176 + k * 4, 108, 3, 10, '#f4f4f0'); for (let k = 0; k < 24; k++) if (k % 7 !== 2 && k % 7 !== 6) R(ctx, 178 + k * 4, 108, 2, 6, '#14101a');
    R(ctx, 180, 126, 4, 22, '#14101a'); R(ctx, 276, 126, 4, 22, '#14101a');
    // floor & music stands
    planks(ctx, 124, shade('#b08858', dim));
    for (const x of [40, 90]) { R(ctx, x, 104, 2, 40, '#3a3036'); R(ctx, x - 10, 100, 22, 8, '#4a4050'); R(ctx, x - 6, 144, 14, 2, '#3a3036'); }
    interiorDim(ctx, o);
  },
  gym(ctx, o) {
    const dim = o.time >= 2 ? -0.15 : 0;
    R(ctx, 0, 0, BG_W, 110, shade('#d8ccb4', dim));
    // high windows & roof beams
    for (let x = 6; x < BG_W; x += 44) { R(ctx, x, 6, 32, 16, o.time >= 2 ? '#3a3a6a' : shade('#a8d0f0', dim)); R(ctx, x + 15, 6, 2, 16, shade('#d8ccb4', dim)); }
    for (let x = 0; x < BG_W; x += 44) R(ctx, x, 0, 4, 110, shade('#a89878', dim));
    // stage with curtain
    R(ctx, 90, 30, 140, 64, shade('#8a2a3a', dim)); for (let x = 90; x < 230; x += 8) R(ctx, x, 30, 3, 64, shade('#6a1a2a', dim));
    R(ctx, 86, 26, 148, 6, shade('#c8a040', dim)); R(ctx, 80, 94, 160, 16, shade('#a07850', dim));
    // basketball hoops
    for (const x of [24, 270]) { R(ctx, x, 30, 34, 24, '#f4f4f4'); R(ctx, x + 10, 40, 14, 10, '#e84a2a'); R(ctx, x + 2, 32, 30, 20, 'rgba(0,0,0,0)'); R(ctx, x + 11, 54, 12, 2, '#e84a2a'); for (let k = 0; k < 4; k++) R(ctx, x + 12 + k * 3, 56, 1, 8, '#ffffff'); }
    // court floor with lines
    planks(ctx, 110, shade('#d8a868', dim));
    R(ctx, 0, 140, BG_W, 2, '#ffffff'); disc(ctx, 160, 158, 22, 'rgba(0,0,0,0)');
    for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2; R(ctx, 160 + Math.cos(t) * 26, 158 + Math.sin(t) * 10, 2, 1, '#ffffff'); }
    R(ctx, 159, 110, 2, 70, '#ffffff');
    disc(ctx, 60, 166, 5, '#e8822a'); R(ctx, 55, 166, 10, 1, '#5a2a1a');
    interiorDim(ctx, o);
  },
  infirmary(ctx, o) {
    const dim = o.time >= 2 ? -0.1 : 0;
    R(ctx, 0, 0, BG_W, 124, shade('#eef2f0', dim));
    windowView(ctx, 210, 16, 90, 60, o);
    R(ctx, 204, 12, 10, 70, shade('#ffffff', dim)); R(ctx, 296, 12, 10, 70, shade('#ffffff', dim));
    // medicine cabinet & eye chart
    R(ctx, 20, 20, 56, 70, shade('#d8e4e8', dim)); for (let k = 0; k < 3; k++) { R(ctx, 24, 26 + k * 22, 48, 2, shade('#a8b8c0', dim)); for (let b = 0; b < 5; b++) R(ctx, 26 + b * 9, 16 + k * 22 + 2, 6, 8, ['#ffffff', '#e86a6a', '#6ab0e8', '#f0d060', '#a8e0a8'][b]); }
    R(ctx, 90, 22, 26, 40, '#ffffff'); ctx.fillStyle = '#2a2a2a'; ctx.font = '8px monospace'; ctx.fillText('E', 99, 32); ctx.font = '6px monospace'; ctx.fillText('F P', 96, 42); ctx.font = '4px monospace'; ctx.fillText('T O Z', 95, 50);
    // beds with curtains
    R(ctx, 0, 124, BG_W, 56, shade('#d0dcd8', dim)); for (let x = 0; x < BG_W; x += 20) R(ctx, x, 124, 1, 56, shade('#c0ccc8', dim));
    for (const bx of [40, 160]) {
      R(ctx, bx, 116, 96, 22, shade('#ffffff', dim)); R(ctx, bx, 112, 26, 10, shade('#f4f8ff', dim)); R(ctx, bx + 30, 118, 66, 18, shade('#cfe0f4', dim));
      R(ctx, bx, 138, 4, 18, '#9aa4b0'); R(ctx, bx + 92, 138, 4, 18, '#9aa4b0');
    }
    R(ctx, 138, 40, 2, 100, '#b8c0c8'); for (let y = 44; y < 140; y += 6) R(ctx, 140, y, 14, 5, shade('#e8f0f8', dim));
    interiorDim(ctx, o);
  },
  title(ctx, o) { SCENES.riverside(ctx, { ...o, time: 2, season: 'spring', weather: 'sunny', wet: false }); },
};

function drawProcedural(ctx, id, opts = {}) {
  if (ctx.canvas.width !== BG_W) { ctx.canvas.width = BG_W; ctx.canvas.height = BG_H; }
  const o = { time: opts.time ?? 1, season: opts.season || 'spring', weather: opts.weather || 'sunny', seed: opts.seed || 1, decor: opts.decor };
  o.wet = o.weather === 'rain' || o.weather === 'storm';
  o.snowy = o.weather === 'snow' || (o.season === 'winter' && opts.snowGround);
  if (o.wet && o.time === 1) o.time = 1;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, BG_W, BG_H);
  const fn = SCENES[id] || SCENES.park;
  fn(ctx, o);
  if (o.time === 2 && !['home', 'cafe', 'classroom', 'konbini', 'bookstore', 'library', 'arcade', 'clubroom', 'wagashi', 'entrance', 'cafeteria', 'music', 'gym', 'infirmary'].includes(id)) warm(ctx, 0.08);
  if (o.weather === 'snow' && !['home', 'cafe', 'classroom', 'konbini', 'bookstore', 'library', 'arcade', 'clubroom', 'wagashi', 'shotengai', 'entrance', 'cafeteria', 'music', 'gym', 'infirmary'].includes(id)) { ctx.fillStyle = 'rgba(240,246,255,0.85)'; ctx.fillRect(0, 160, BG_W, 20); }
}

// ---------------------------------------------------------------- hand-made backgrounds (assets/backgrounds)
// Each file name says when it fits: "<location> t<slot> <season> <weather>". We pick the closest
// match for the moment in the story and gently tint it for time of day / weather it was not painted for.
const INTERIOR = new Set(['home', 'cafe', 'classroom', 'konbini', 'bookstore', 'library', 'arcade', 'clubroom', 'wagashi', 'entrance', 'cafeteria', 'music', 'gym', 'infirmary']);
const WET = (w) => w === 'rain' || w === 'storm';
const BYID = {};
for (const e of BG_FILES) (BYID[e.id] ||= []).push(e);
// Places without a painting of their own borrow the closest painted scene, so the old code-drawn art never shows.
const STAND_IN = { cafe: 'wagashi', arcade: 'shotengai', observatory: 'rooftop', title: 'title' };
const paintedId = (id) => (BYID[id] ? id : BYID[STAND_IN[id]] ? STAND_IN[id] : null);
const OBSERVATORY_NIGHT = (id, opts) => (id === 'observatory' ? { ...opts, time: 3 } : opts);
const cache = new Map(); // file -> {img, ready, failed, promise}
export const bgUrl = (file) => new URL('../assets/backgrounds/' + encodeURIComponent(file), import.meta.url).href;
export const hasImageBg = (id) => !!paintedId(id);
/** Warm the cache with every painting in the background (called once at start-up). */
export function preloadAll() { for (const e of BG_FILES) load(e.file); }

function score(e, o) {
  let s = 0;
  if (e.season === o.season) s += 4;
  if (WET(e.weather) && WET(o.weather)) s += 3;                    // season wins first (sakura stays in April rain), then weather
  else if (e.weather === o.weather) s += 3;
  else if (WET(e.weather) && !WET(o.weather)) s -= 4;               // never show puddles on a dry day
  else if (e.weather === 'snow') s += (o.season === 'winter' ? 1.5 : -4);
  else if ((e.weather === 'sunny' || e.weather === 'cloudy') && (o.weather === 'sunny' || o.weather === 'cloudy')) s += 1.5;
  const t = e.night ? 3 : e.t, want = o.time;
  s += t === want ? 2 : Math.abs(t - want) === 1 ? 1 : 0;
  if (e.lit && want < 2) s -= 3;                                       // evening-lit versions only after school
  return s;
}
export function pickBgFile(id, opts = {}) {
  const pid = paintedId(id); const list = pid && BYID[pid]; if (!list) return null;
  const o = { time: opts.time ?? 1, season: opts.season || 'spring', weather: opts.weather || 'sunny' };
  let best = -1e9, top = [];
  for (const e of list) { const sc = score(e, o); if (sc > best + 1e-9) { best = sc; top = [e]; } else if (Math.abs(sc - best) < 1e-9) top.push(e); }
  return top[(opts.seed || 0) % top.length];   // alternate views (shrine_alt …) rotate day by day
}
function load(file) {
  let c = cache.get(file); if (c) return c;
  c = { img: null, ready: false, failed: false };
  c.promise = new Promise((res) => {
    if (typeof Image === 'undefined') { c.failed = true; return res(c); }
    const img = new Image(); img.decoding = 'async';
    img.onload = () => { c.img = img; c.ready = true; res(c); };
    img.onerror = () => { c.failed = true; res(c); };
    img.src = bgUrl(file);
  });
  cache.set(file, c); return c;
}
/** Resolve once the picture for this moment is decoded (or after `timeout` ms), so fades never show a pop-in. */
export function preloadBackground(id, opts = {}, timeout = 5000) {
  opts = OBSERVATORY_NIGHT(id, opts);
  const e = pickBgFile(id, opts); if (!e) return Promise.resolve();
  const c = load(e.file); if (c.ready || c.failed) return Promise.resolve();
  return Promise.race([c.promise, new Promise((r) => setTimeout(r, timeout))]);
}
function tint(ctx, e, o, id, W, H) {
  const indoor = INTERIOR.has(id), t = e.night ? 3 : e.t;
  const fill = (mode, color) => { ctx.globalCompositeOperation = mode; ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; };
  if (o.time === 3 && t < 3) { fill('multiply', indoor ? '#9a94c0' : '#5a5c9c'); fill('source-over', indoor ? 'rgba(255,200,140,0.06)' : 'rgba(30,20,80,0.18)'); }
  else if (o.time === 2 && t < 2) { fill('multiply', indoor ? '#f6dcc4' : '#f2c4a4'); fill('source-over', 'rgba(255,150,90,0.08)'); }
  else if (o.time === 0 && t >= 1 && !indoor) fill('source-over', 'rgba(255,236,214,0.07)');
  if (!indoor && WET(o.weather) && !WET(e.weather)) fill('multiply', o.weather === 'storm' ? '#8c92a4' : '#b0b6c6');
  else if (!indoor && o.weather === 'cloudy' && e.weather === 'sunny') fill('multiply', '#dcdee6');
  if (!indoor && o.weather === 'snow' && e.weather !== 'snow') fill('source-over', 'rgba(226,234,255,0.14)');
}
function drawImageBg(ctx, id, e, img, opts) {
  const W = img.naturalWidth || 1280, H = img.naturalHeight || 720;
  if (ctx.canvas.width !== W || ctx.canvas.height !== H) { ctx.canvas.width = W; ctx.canvas.height = H; }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, W, H); ctx.canvas.dataset.painted = '1';
  if (!opts.noTint) tint(ctx, e, { time: opts.time ?? 1, weather: opts.weather || 'sunny' }, id, W, H);
}

/** Draw a location background. Uses the hand-made picture when one exists, otherwise the procedural scene. */
export function drawBackground(ctx, id, opts = {}) {
  opts = OBSERVATORY_NIGHT(id, opts);
  const pid = paintedId(id) || id;
  const e = pickBgFile(id, opts);
  const key = id + '|' + (e ? e.file : 'proc') + '|' + (opts.time ?? 1) + '|' + (opts.weather || 'sunny');
  ctx.canvas.dataset.bgKey = key;
  if (e) {
    const c = load(e.file);
    if (c.ready) { drawImageBg(ctx, pid, e, c.img, opts); return 'image'; }
    if (!c.failed) {
      // Still loading: keep whatever picture is on screen (or a plain dark frame) — never the old drawn art.
      if (!ctx.canvas.dataset.painted) { ctx.fillStyle = '#1c1426'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); }
      c.promise.then(() => { if (c.ready && ctx.canvas.dataset.bgKey === key) drawImageBg(ctx, pid, e, c.img, opts); });
      return 'pending';
    }
  }
  drawProcedural(ctx, id, opts); return 'procedural';   // only if a picture file is missing or broken
}
export const BG_IDS = Object.keys(SCENES);

// ---------------------------------------------------------------- particle overlay
export class Particles {
  constructor(canvas) { this.c = canvas; this.ctx = canvas.getContext('2d'); this.p = []; this.mode = null; this.raf = null; }
  set(mode, indoor) {
    this.mode = indoor ? null : mode; this.p = [];
    if (!this.raf) this.loop();
  }
  spawn() {
    const m = this.mode; if (!m) return;
    const W = BG_W, H = BG_H;
    const want = { rain: 90, storm: 140, snow: 60, sakura: 26, leaves: 18, fireflies: 14 }[m] || 0;
    while (this.p.length < want) {
      this.p.push({ x: Math.random() * W, y: Math.random() * -H, vx: m === 'rain' || m === 'storm' ? -0.6 : (Math.random() - 0.5) * 0.4, vy: m === 'rain' ? 4 : m === 'storm' ? 6 : m === 'snow' ? 0.4 + Math.random() * 0.4 : m === 'fireflies' ? 0 : 0.5 + Math.random() * 0.5, t: Math.random() * 100 });
    }
  }
  loop() {
    const ctx = this.ctx; const reduce = globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = () => {
      ctx.clearRect(0, 0, BG_W, BG_H);
      if (this.mode && !reduce) {
        this.spawn();
        for (const q of this.p) {
          q.t += 1; q.x += q.vx + (this.mode === 'sakura' || this.mode === 'leaves' ? Math.sin(q.t / 20) * 0.5 : 0) + (this.mode === 'snow' ? Math.sin(q.t / 30) * 0.3 : 0);
          q.y += q.vy; if (this.mode === 'fireflies') { q.x += Math.sin(q.t / 40) * 0.3; q.y = (q.y + Math.cos(q.t / 50) * 0.3); if (q.y < 0) q.y = 60 + Math.random() * 100; }
          if (q.y > BG_H || q.x < -5 || q.x > BG_W + 5) { q.y = -4; q.x = Math.random() * BG_W; }
          if (this.mode === 'rain' || this.mode === 'storm') { ctx.fillStyle = 'rgba(200,220,255,0.6)'; ctx.fillRect(q.x | 0, q.y | 0, 1, 4); }
          else if (this.mode === 'snow') { ctx.fillStyle = '#fff'; ctx.fillRect(q.x | 0, q.y | 0, q.t % 3 ? 1 : 2, q.t % 3 ? 1 : 2); }
          else if (this.mode === 'sakura') { ctx.fillStyle = q.t % 2 ? '#ffc0d8' : '#ffe4ef'; ctx.fillRect(q.x | 0, q.y | 0, 2, 1); }
          else if (this.mode === 'leaves') { ctx.fillStyle = ['#e8823a', '#c4502a', '#f6c04e'][(q.t / 7 | 0) % 3]; ctx.fillRect(q.x | 0, q.y | 0, 2, 2); }
          else if (this.mode === 'fireflies') { ctx.fillStyle = `rgba(220,255,120,${0.4 + Math.sin(q.t / 10) * 0.4})`; ctx.fillRect(q.x | 0, q.y | 0, 1, 1); }
        }
        if (this.mode === 'storm' && Math.random() < 0.004) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(0, 0, BG_W, BG_H); }
      }
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
}
