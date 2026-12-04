// Character memory: only emotionally meaningful events are stored.
import { PREFS, BAL } from './config.js';
import { fmtDate } from './calendar.js';
import { gainTrust, gainAP } from './affection.js';

export const MEM_CATS = {
  first: 'Firsts', gift: 'Gifts', place: 'Places', promise: 'Promises', talk: 'Conversations',
  pref: 'Things you learned', moment: 'Special moments', missed: 'Missed chances', argument: 'Arguments',
  birthday: 'Birthday', milestone: 'Milestones', season: 'Seasons', zo: 'Zo',
};

export function addMemory(run, m) {
  const id = m.repeat ? `${m.id}@${run.day}` : m.id;
  if (run.memories.some((x) => x.id === id)) return null;
  const mem = { id, base: m.id, cat: m.cat || 'moment', title: m.title || '', text: m.text || '', weight: m.weight ?? 2,
    day: run.day, album: !!m.album, face: m.face || null, cg: m.cg || null, bg: m.bg || run.location || null, slot: run.slot ?? 1, data: m.data || null };
  run.memories.push(mem);
  run.dayLog.push({ k: 'memory', id: mem.base, title: mem.title, cat: mem.cat, weight: mem.weight });
  return mem;
}
export const hasMemory = (run, base) => run.memories.some((m) => m.base === base);
export const memoriesOf = (run, cat) => run.memories.filter((m) => m.cat === cat);
export const countMemory = (run, base) => run.memories.filter((m) => m.base === base).length;

export function learnPref(run, key) {
  if (run.knownPrefs[key]) return false;
  run.knownPrefs[key] = run.day + 1;
  addMemory(run, { id: 'pref_' + key, cat: 'pref', title: `Learned: ${PREFS[key].label}`, text: `${PREFS[key].label}: ${PREFS[key].value}.`, weight: 1 });
  return true;
}

// ---- Promises
export function makePromise(run, p) {
  if (run.promises.some((x) => x.id === p.id && x.state === 'open')) return;
  run.promises.push({ id: p.id, text: p.text, day: p.day, slot: p.slot ?? 2, loc: p.loc, state: 'open', made: run.day });
  addMemory(run, { id: 'promise_' + p.id, cat: 'promise', title: 'A promise', text: p.text, weight: 3 });
}
export function openPromise(run, id) { return run.promises.find((p) => p.id === id && p.state === 'open'); }
export function keepPromise(run, id) {
  const p = openPromise(run, id); if (!p) return false;
  p.state = 'kept'; gainTrust(run, BAL.promiseKeptTrust);
  run.flags['kept_' + id] = true;
  run.dayLog.push({ k: 'promise_kept', id, text: p.text });
  return true;
}
// called after each slot: any open promise whose time passed is broken
export function checkPromises(run) {
  const nowKey = run.day * 3 + run.slot;
  const broken = [];
  for (const p of run.promises) {
    if (p.state !== 'open') continue;
    if (nowKey > p.day * 3 + p.slot) {
      p.state = 'broken'; broken.push(p);
      gainTrust(run, BAL.promiseBrokenTrust); gainAP(run, BAL.promiseBrokenAp, { raw: true });
      run.flags['broke_' + p.id] = true;
      run.hin.vibe = Math.max(-6, run.hin.vibe - 3);
      addMemory(run, { id: 'missed_' + p.id, cat: 'missed', title: 'A broken promise', text: `You never showed up: "${p.text}"`, weight: 4 });
      run.missed.push({ id: p.id, day: p.day, text: p.text });
      run.dayLog.push({ k: 'promise_broken', id: p.id, text: p.text });
    }
  }
  return broken;
}

export function memorySummary(run) {
  const byCat = {};
  for (const m of run.memories) byCat[m.cat] = (byCat[m.cat] || 0) + 1;
  const top = run.memories.slice().sort((a, b) => b.weight - a.weight || b.day - a.day).slice(0, 8)
    .map((m) => ({ ...m, date: fmtDate(m.day) }));
  return { byCat, top, total: run.memories.length };
}

// Pick a memory she might bring up spontaneously (for callbacks)
export function recallable(run, rng) {
  const pool = run.memories.filter((m) => m.weight >= 3 && run.day - m.day >= 5 && !m.recalled);
  if (!pool.length) return null;
  return rng.pick(pool);
}
