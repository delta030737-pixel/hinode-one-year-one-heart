// Zo — Hinode's classmate and the player's romantic rival.
// Everything here is plain logic on the run object (no DOM), seeded by the run seed like the rest of the game.
//
// Two independent relationships are tracked, neither of which touches the player's own Affection/Trust:
//   Hinode ↔ Zo : hz (her feelings for him), zh (his feelings for her), ztrust (trust between them),
//                 compat (how well they fit, seeded per run), status (classmates → friends → close → drawn →
//                 together / turned down), shared memories.
//   Player ↔ Zo : pz (−100 hostile … +100 genuine friends), tension (rivalry heat), Zo's mood & confidence.
// Hinode's feelings for Zo can only grow past certain points through story events (a promise, an unspoken
// feeling, a confession), never just because time passes, and they grow much more slowly while the player
// is close to her. She chooses Zo only if he has clearly earned it AND the player has not.
import { streamFor } from './rng.js';
import { dateOf, isSchoolDay, isSchoolOpen, dayOf } from './calendar.js';
import { hinodeLocation } from './schedule.js';
import { LOCATIONS } from './data/locations.js';
import { addMemory } from './memory.js';

export const ZO_BASE = 'assets/characters/zo/';
export const zoFaceUrl = (f) => ZO_BASE + 'faces/' + zoFace(f) + '.png';
export const zoBustUrl = (f) => ZO_BASE + 'busts/' + zoFace(f) + '.png';
export const zoSpriteUrl = (s) => ZO_BASE + (s.includes('/') ? s : 'body/' + s) + '.png';
export const ZO_FACES = ['neutral', 'serious', 'surprised', 'worried', 'shocked', 'smile', 'irritated', 'calm', 'flustered', 'annoyed', 'stern', 'nervous', 'gentle', 'awkward', 'glance', 'sulk', 'lookaway', 'turn', 'thinking', 'hurt', 'content'];
const FACE_ALIAS = { happy: 'smile', blush: 'flustered', shy: 'flustered', embarrassed: 'flustered', jealous: 'sulk', sad: 'hurt', angry: 'annoyed', curious: 'thinking', tired: 'content', insecure: 'lookaway', determined: 'serious', soft: 'gentle', hurtful: 'hurt' };
export function zoFace(f) { return ZO_FACES.includes(f) ? f : FACE_ALIAS[f] || 'neutral'; }

// Zo's emotional states (what the player can observe)
export const ZO_MOODS = {
  calm: { name: 'Calm', face: 'neutral', sprite: 'front' },
  thoughtful: { name: 'Thoughtful', face: 'thinking', sprite: 'chibi/think' },
  happy: { name: 'In a good mood', face: 'smile', sprite: 'chibi/hum' },
  flustered: { name: 'Flustered', face: 'flustered', sprite: 'chibi/shy' },
  jealous: { name: 'Bothered', face: 'sulk', sprite: 'chibi/sulk' },
  insecure: { name: 'Unsure of himself', face: 'lookaway', sprite: 'chibi/glance' },
  determined: { name: 'Determined', face: 'serious', sprite: 'chibi/cross' },
  hurt: { name: 'Hurting', face: 'hurt', sprite: 'gloom' },
};

export const ZO_STATUS = {
  classmates: 'Classmates', friends: 'Old friends', close: 'Close', drawn: 'Drawn to each other', together: 'Together', turned_down: 'Turned down',
};
// Hinode's feelings for Zo are capped until the story moves them on
const HZ_CAP = { start: 49, zo_promise: 69, zo_unspoken: 100 };

export function ensureZo(run) {
  if (run.zo && typeof run.zo === 'object' && run.zo.v) return run.zo;
  const r = streamFor(run.seed, 'zo-init');
  const lunch = r.pick(['rooftop', 'library', 'library', 'music', 'cafeteria']);
  const haunts = r.shuffle(['bookstore', 'cafe', 'park', 'riverside', 'library', 'shrine', 'station', 'konbini', 'shotengai']).slice(0, 4);
  run.zo = {
    v: 1, met: false, metDay: null,
    hz: 18 + r.int(0, 8), zh: 38 + r.int(0, 10), ztrust: 22, compat: 38 + r.int(0, 34),
    pz: 0, tension: 0, conf: 25, mood: 'calm', moodDay: 0,
    together: 0, lastTogether: -99, seenTogether: 0, playerTalks: 0, lastTalk: -99, lastObserve: -1,
    sched: { lunch, haunts, committee: r.shuffle([1, 2, 3, 4, 5]).slice(0, 2), seek: 0.8 + r.next() * 0.5 },
    memories: [], eligible: {}, override: {}, news: [], tp: 0,
  };
  return run.zo;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = (v) => Math.round(v * 10) / 10;

// ---------------------------------------------------------------- status & standing
export function zoStatus(run) {
  const z = ensureZo(run), f = run.flags;
  if (f.hin_with_zo) return 'together';
  if (f.zo_rejected) return 'turned_down';
  if (z.hz >= 70 && run.events.zo_unspoken) return 'drawn';
  if (z.hz >= 50 && run.events.zo_promise) return 'close';
  if (z.hz >= 30) return 'friends';
  return 'classmates';
}
/** Player ↔ Zo, as a label the player can see. */
export function rivalryLabel(run) {
  const z = ensureZo(run);
  if (!z.met) return 'Not met yet';
  if (z.pz >= 50) return 'Genuine Friends';
  if (z.pz >= 25) return z.tension >= 45 ? 'Friendly Rivals' : 'Mutual Respect';
  if (z.pz <= -25) return 'Competitive Rivals';
  if (z.tension >= 40) return 'Awkward Rivals';
  return 'Acquaintances';
}
export function hzCap(run) {
  let cap = HZ_CAP.start;
  if (run.events.zo_promise) cap = HZ_CAP.zo_promise;
  if (run.events.zo_unspoken) cap = HZ_CAP.zo_unspoken;
  cap = Math.min(cap, Math.round(25 + ensureZo(run).compat * 0.8));               // some runs they're simply best friends
  if (run.hin.stage >= 3 && !run.flags.hin_with_zo) cap = Math.min(cap, 55);   // she is with you: he stays a friend
  if (run.flags.zo_rejected) cap = Math.min(cap, 60);
  return cap;
}
/** How strongly Hinode is drawn to each of them right now (used for the final decision and for her reactions). */
export function pulls(run) {
  const h = run.hin, z = ensureZo(run);
  const player = (h.stage - 1) * 25 + Math.min(1000, h.ap) * 0.1 + h.trust * 0.4 + h.understanding * 0.2 + Math.min(20, h.met * 0.12)
    + (run.flags.tp_honest ? 10 : 0) + (run.flags.tp_support ? 4 : 0) - (run.flags.tp_possessive ? 12 : 0) - (run.flags.possessive_zo ? 4 : 0) - Math.min(15, Math.max(0, neglectDays(run) - 3) * 0.8);
  const zo = z.hz * 0.7 + z.ztrust * 0.15 + Math.min(12, z.memories.filter((m) => !['met_player', 'interrupted', 'lost_sunday', 'saw_laugh', 'honest_talk', 'with_player', 'respect_dream'].includes(m.id)).length) * 1.2;
  return { player: r1(player), zo: r1(zo) };
}
export function neglectDays(run) { return run.day - (run.hin.lastMetDay ?? -99); }

// ---------------------------------------------------------------- changes
export function changeZo(run, d = {}, out = []) {
  const z = ensureZo(run);
  if (d.hz) { const before = z.hz; const gain = d.hz > 0 ? d.hz * stageDamp(run) : d.hz; z.hz = r1(clamp(z.hz + gain, 0, Math.max(before, hzCap(run)))); }
  if (d.zh) z.zh = r1(clamp(z.zh + d.zh, 0, 100));
  if (d.ztrust) z.ztrust = r1(clamp(z.ztrust + d.ztrust, 0, 100));
  if (d.compat) z.compat = r1(clamp(z.compat + d.compat, 0, 100));
  if (d.pz) { const before = z.pz; z.pz = r1(clamp(z.pz + d.pz, -100, 100)); out.push({ k: 'zo', v: r1(z.pz - before) }); }
  if (d.tension) z.tension = r1(clamp(z.tension + d.tension, 0, 100));
  if (d.conf) z.conf = r1(clamp(z.conf + d.conf, 0, 100));
  if (d.mood) { z.mood = d.mood; z.moodDay = run.day; }
  return out;
}
function stageDamp(run) {
  const h = run.hin; if (run.flags.hin_with_zo) return 1;
  const n = neglectDays(run);
  let m = h.stage >= 3 ? 0.3 : h.stage === 2 ? 0.75 : 1;
  if (n >= 7) m *= 1.8; else if (n >= 3) m *= 1.35; else if (n <= 0) m *= 0.7;   // she notices when you are not around
  return m;
}
/** A memory one of them keeps. who: 'zo' (Zo's), 'hinode' (goes into Hinode's own memories), 'both'. */
export function zoMemory(run, m, out = []) {
  const z = ensureZo(run);
  if (m.who !== 'hinode' && !z.memories.some((x) => x.id === m.id)) {
    z.memories.push({ id: m.id, day: run.day, title: m.title, text: m.text, seen: m.seen !== false });
    if (m.seen !== false) out.push({ k: 'memory', v: 'Zo · ' + m.title });
  }
  if (m.who === 'hinode' || m.who === 'both') {
    const r = addMemory(run, { id: 'zo_' + m.id, cat: m.cat || 'zo', title: m.htitle || m.title, text: m.htext || m.text, weight: m.weight ?? 2, album: !!m.album });
    if (r && m.seen !== false) out.push({ k: 'memory', v: r.title });
  }
  return out;
}
export const zoRemembers = (run, id) => ensureZo(run).memories.some((m) => m.id === id);

// ---------------------------------------------------------------- schedule
const PUBLIC = (loc) => !!LOCATIONS[loc];
function fits(loc, day, slot) {
  const L = LOCATIONS[loc]; if (!L) return true;
  if (L.slots && !L.slots.includes(slot)) return false;
  if (L.school && !isSchoolOpen(day)) return false;
  if (L.closedDow && L.closedDow.includes(dateOf(day).dow)) return false;
  return !L.eventOnly && !L.unlock;
}
export function zoBaseLocation(run, day, slot) {
  const l = rawBase(run, day, slot);
  return fits(l, day, slot) ? l : (fits('bookstore', day, slot) ? 'bookstore' : 'home_z');
}
function rawBase(run, day, slot) {
  const z = ensureZo(run), s = z.sched; const { m, d, dow } = dateOf(day);
  const r = streamFor(run.seed, 'zo', day, slot);
  if (m === 2 && d >= 9 && d <= 11) return 'away';                       // his own entrance exams
  if (run.flags.zo_rejected && run.day - (run.flags.zo_rejected - 1) < 4 && slot > 0) return 'home_z';   // he needs a few days
  if (isSchoolDay(day)) {
    if (slot === 0) return r.chance(0.3) ? 'library' : 'busy';
    if (slot === 1) return r.chance(0.65) ? s.lunch : r.pick(['rooftop', 'library', 'cafeteria', 'music']);
    if (s.committee.includes(dow)) return 'library';                     // library committee
    return r.chance(0.5) ? 'bookstore' : r.pick(s.haunts);               // his family's bookshop, or one of his places
  }
  if (dow === 6 && slot === 0) return 'bookstore';                       // Saturday mornings at the shop
  if (slot === 2) return r.chance(0.45) ? 'home_z' : r.pick([...s.haunts, 'konbini']);
  return r.chance(0.2) ? 'home_z' : r.pick(s.haunts);
}
/** Where Zo is. He sometimes seeks Hinode out — more often the more he cares, less when she is with you. */
export function zoLocation(run, day = run.day, slot = run.slot) {
  const z = ensureZo(run); const key = day * 3 + slot;
  if (z.override[key] !== undefined) return z.override[key];
  const base = zoBaseLocation(run, day, slot);
  if (base === 'away') return base;
  const hl = hinodeLocation(run, day, slot);
  if (!PUBLIC(hl) || hl === 'home' || run.flags.zo_rejected) return base;
  if (isSchoolDay(day) && slot === 0) return base;
  let p = (0.05 + z.zh / 600 + z.hz / 500) * z.sched.seek;
  if (run.hin.stage >= 3 && !run.flags.hin_with_zo) p *= 0.45;
  if (run.flags.hin_with_zo) p = 0.45;
  if (!z.met) p *= 0.5;
  return streamFor(run.seed, 'zo-seek', day, slot).chance(Math.min(0.42, p)) ? hl : base;
}
export const zoAt = (run, loc = run.location) => ensureZo(run).met && zoLocation(run) === loc;

// ---------------------------------------------------------------- simulation
/** Called once at the end of every time slot (before the slot advances). */
export function zoSlotTick(run) {
  const z = ensureZo(run);
  const hl = hinodeLocation(run, run.day, run.slot); const zl = zoLocation(run, run.day, run.slot);
  const together = PUBLIC(hl) && hl === zl;
  if (!together) return;
  const first = z.lastTogether !== run.day;
  z.together++; z.lastTogether = run.day;
  const fit = 0.5 + z.compat / 100;
  if (first) changeZo(run, { hz: 0.32 * fit, ztrust: 0.25 * fit, zh: 0.15 });   // time together adds up slowly; stories move it
  if (run.location === hl && z.met && z.lastSeenDay !== run.day) {
    z.seenTogether++; z.lastSeenDay = run.day;
    const dating = run.hin.stage >= 3 && !run.flags.hin_with_zo;
    changeZo(run, { tension: dating ? 1 : run.hin.stage >= 2 ? 3 : 1.5 });
    run.dayLog.push({ k: 'zo_seen', loc: hl });
  }
}
// Off-screen story beats: if the player isn't there to see them, they still happen — and are heard about later.
const OFFSCREEN = [
  { id: 'zo_promise', after: 8, ok: (run, z) => z.met && z.hz >= 42 && z.zh >= 50 && run.day >= dayOf(6, 1),
    fx: (run, out) => { zoMemory(run, { id: 'promise', who: 'both', title: 'A small promise', text: 'Zo promised to help print Hinode\'s portfolio in the bookshop\'s back room before the deadline.', htitle: 'Zo\'s promise', htext: 'Zo promised to help with my portfolio prints. He always remembers the things I forget.', seen: false }, out); changeZo(run, { hz: 4, ztrust: 6, conf: 6 }); },
    news: 'You hear from the photo club that Zo promised to help Hinode print her portfolio.' },
  { id: 'zo_unspoken', after: 10, ok: (run, z) => run.events.zo_promise && z.zh >= 65 && z.hz >= 60 && run.hin.stage <= 2,
    fx: (run, out) => { zoMemory(run, { id: 'unspoken', who: 'both', title: 'What he didn\'t say', text: 'Zo walked Hinode to the station and almost said something. He gave her his scarf instead.', htitle: 'Zo\'s scarf', htext: 'Zo gave me his scarf at the station. He looked like he wanted to say something else.', seen: false }, out); changeZo(run, { hz: 5, conf: 8 }); },
    news: 'Hinode mentions, a little too casually, that Zo walked her to the station.' },
];
export function zoDayEnd(run) {
  const z = ensureZo(run); const out = [];
  // drift
  if (z.lastTogether !== run.day && z.hz > 20) changeZo(run, { hz: -0.15 });
  z.tension = r1(Math.max(0, z.tension - (run.hin.stage >= 3 || run.flags.zo_rejected ? 1.6 : 0.8)));   // he makes peace with it
  // he grows braver as they grow closer, and loses nerve when he sees you two together
  if (z.lastTogether === run.day) changeZo(run, { conf: run.hin.stage >= 3 ? 0.05 : 0.15 });
  // off-screen beats
  for (const b of OFFSCREEN) {
    if (run.events[b.id]) { delete z.eligible[b.id]; continue; }
    if (!b.ok(run, z)) { delete z.eligible[b.id]; continue; }
    z.eligible[b.id] = z.eligible[b.id] || run.day;
    if (run.day - z.eligible[b.id] >= b.after) {
      run.events[b.id] = run.day + 1; run.flags[b.id + '_offscreen'] = run.day + 1; b.fx(run, out);
      z.news.push({ day: run.day, text: b.news }); run.dayLog.push({ k: 'zo_news', text: b.news });
    }
  }
  // Zo's mood follows his situation
  const f = run.flags; let mood = z.mood;
  if (f.zo_rejected && run.day - (f.zo_rejected - 1) < 10) mood = 'hurt';
  else if (f.hin_with_zo) mood = 'happy';
  else if (z.tension >= 45 && run.hin.stage >= 2) mood = z.conf >= 50 ? 'determined' : 'jealous';
  else if (z.tension >= 30) mood = 'insecure';
  else if (z.lastTogether === run.day) mood = streamFor(run.seed, 'zo-mood', run.day).chance(0.5) ? 'happy' : 'flustered';
  else mood = streamFor(run.seed, 'zo-mood', run.day).pick(['calm', 'calm', 'thoughtful']);
  if (run.day - z.moodDay >= 1 || mood !== z.mood) { z.mood = mood; z.moodDay = run.day; }
  return out;
}

// ---------------------------------------------------------------- Hinode's decision
/** When Zo confesses. Returns 'accept' | 'decline'. Earned, never random. */
export function hinodeDecides(run) {
  const z = ensureZo(run), h = run.hin;
  if (h.stage >= 3) return 'decline';                     // she is with the player
  const p = pulls(run);
  if (z.hz >= 70 && z.ztrust >= 45 && run.events.zo_promise && run.events.zo_unspoken && p.zo > p.player + 8) return 'accept';
  return 'decline';
}
export function zoCanConfess(run) {
  const z = ensureZo(run);
  return z.met && run.events.zo_unspoken && !run.flags.zo_rejected && !run.flags.hin_with_zo && z.zh >= 72 && z.conf >= 40
    && (run.day >= dayOf(11, 20) || (z.hz >= 78 && run.day >= dayOf(9, 15)));
}
/** Short, non-numeric read of how Hinode and Zo are, as seen by the player. */
export function zoImpression(run) {
  const z = ensureZo(run), st = zoStatus(run);
  if (!z.met) return '';
  return {
    classmates: 'They nod at each other in the hallway. Classmates — nothing more, as far as you can tell.',
    friends: 'They talk easily, like people who have known each other for years.',
    close: 'They have their own jokes now. She laughs at things he says that you don\'t quite get.',
    drawn: 'When he speaks, she listens with her whole face. It\'s hard not to notice.',
    together: 'They walk home together now. She still waves at you every morning.',
    turned_down: 'Zo keeps a careful, polite distance from her. He is trying.',
  }[st];
}

// ---------------------------------------------------------------- conditions used by scripts: { zo: {...} }
export function zoCheck(run, c, ctx = {}) {
  const z = ensureZo(run); const loc = ctx.loc ?? run.location;
  if (c.met !== undefined && !!z.met !== c.met) return false;
  for (const [k, key] of [['hz', 'hz'], ['zh', 'zh'], ['ztrust', 'ztrust'], ['pz', 'pz'], ['tension', 'tension'], ['conf', 'conf'], ['compat', 'compat']]) {
    if (c[k] != null && z[key] < c[k]) return false;
    if (c[k + 'Max'] != null && z[key] > c[k + 'Max']) return false;
  }
  if (c.status && ![].concat(c.status).includes(zoStatus(run))) return false;
  if (c.neglect != null && (run.hin.prevGap ?? 0) < c.neglect) return false;
  const zoHere = () => (c.raw || z.met) && zoLocation(run) === loc;
  const hinHere = () => hinodeLocation(run, run.day, run.slot) === loc;
  if (c.here && !zoHere()) return false;
  if (c.both && !(zoHere() && hinHere())) return false;
  if (c.alone && !(zoHere() && !hinHere())) return false;
  return true;
}
