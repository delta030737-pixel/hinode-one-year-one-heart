// Versioned, validated, checksummed saves with autosave backup & corrupted-save recovery.
import { SAVE_VERSION, STATS, GAME_VERSION } from './config.js';
import { hashStr } from './rng.js';
import { newMeta } from './roguelite.js';

const PREFIX = 'hinode1y.';
export const SLOT_COUNT = 5;

export function validateRun(d) {
  const errs = [];
  if (!d || typeof d !== 'object') return { ok: false, errs: ['not an object'] };
  if (typeof d.seed !== 'string') errs.push('seed');
  if (!Number.isInteger(d.day) || d.day < 0 || d.day > 366) errs.push('day');
  if (![0, 1, 2].includes(d.slot)) errs.push('slot');
  if (!d.stats || STATS.some((k) => typeof d.stats[k] !== 'number' || d.stats[k] < 0 || d.stats[k] > 100)) errs.push('stats');
  for (const k of ['energy', 'money', 'pmood', 'rep']) if (typeof d[k] !== 'number' || Number.isNaN(d[k])) errs.push(k);
  if (!d.hin || typeof d.hin.ap !== 'number' || typeof d.hin.trust !== 'number' || !(d.hin.stage >= 1 && d.hin.stage <= 5) || typeof d.hin.mood !== 'string') errs.push('hin');
  for (const k of ['memories', 'promises', 'diary', 'history']) if (!Array.isArray(d[k])) errs.push(k);
  for (const k of ['flags', 'inventory', 'knownPrefs', 'events', 'world']) if (!d[k] || typeof d[k] !== 'object') errs.push(k);
  if (d.world && (!Array.isArray(d.world.traits) || !d.world.sched)) errs.push('world');
  if (d.zo !== undefined) {   // Zo (v4+). Missing is fine: it is created on load.
    const z = d.zo;
    if (!z || typeof z !== 'object' || ['hz', 'zh', 'ztrust', 'pz', 'tension', 'conf', 'compat'].some((k) => typeof z[k] !== 'number' || !Number.isFinite(z[k]) || z[k] < -100 || z[k] > 100) || !Array.isArray(z.memories) || typeof z.sched !== 'object') errs.push('zo');
  }
  return { ok: errs.length === 0, errs };
}

function migrate(env) {
  // Future-proofing: upgrade older save versions in place.
  let d = env.data;
  if (env.v < 2) { d.cooldowns = d.cooldowns || {}; d.buffs = d.buffs || {}; }
  if (env.v < 3) { d.hinOverride = d.hinOverride || {}; d.weatherOverride = d.weatherOverride || {}; d.knownSchedule = d.knownSchedule || {}; d.meta = d.meta || {}; }
  if (env.v < 4 && env.kind !== 'meta') { /* v4 adds Zo: run.zo is created by ensureZo() when the game loads; nothing else changes */ d.flags = d.flags || {}; }
  env.v = SAVE_VERSION; return env;
}

export function serialize(run, kind = 'run', label = '') {
  const data = JSON.parse(JSON.stringify(run));
  delete data._refund;
  return JSON.stringify({ format: 'hinode-one-year', v: SAVE_VERSION, game: GAME_VERSION, kind, label, savedAt: new Date().toISOString(), checksum: hashStr(JSON.stringify(data)), data });
}

export function deserialize(text) {
  let env;
  try { env = JSON.parse(text); } catch { throw new Error('Save file is not valid JSON.'); }
  if (!env || env.format !== 'hinode-one-year' || !env.data) throw new Error('Not a Hinode save file.');
  if (typeof env.v !== 'number' || env.v > SAVE_VERSION) throw new Error('Save is from a newer version of the game.');
  if (env.checksum !== undefined && env.checksum !== hashStr(JSON.stringify(env.data))) throw new Error('Save checksum mismatch (file corrupted or edited).');
  env = migrate(env);
  if (env.kind !== 'meta') { const v = validateRun(env.data); if (!v.ok) throw new Error('Save data invalid: ' + v.errs.join(', ')); }
  return env;
}

// ---------- Storage (localStorage with in-memory fallback)
const mem = {};
const store = {
  get(k) { try { return globalThis.localStorage ? localStorage.getItem(PREFIX + k) : (mem[k] ?? null); } catch { return mem[k] ?? null; } },
  set(k, v) { try { if (globalThis.localStorage) localStorage.setItem(PREFIX + k, v); else mem[k] = v; return true; } catch (e) { mem[k] = v; return false; } },
  del(k) { try { if (globalThis.localStorage) localStorage.removeItem(PREFIX + k); else delete mem[k]; } catch { delete mem[k]; } },
};

export function autosave(run) {
  const prev = store.get('auto');
  if (prev) store.set('auto.bak', prev);
  return store.set('auto', serialize(run, 'run', 'Autosave'));
}
export function loadAuto() {
  for (const k of ['auto', 'auto.bak']) {
    const t = store.get(k); if (!t) continue;
    try { return { env: deserialize(t), recovered: k === 'auto.bak' }; } catch (e) { console.warn('Autosave', k, 'unreadable:', e.message); }
  }
  return null;
}
export function hasAuto() { return !!store.get('auto'); }
export function clearAuto() { store.del('auto'); store.del('auto.bak'); }

export function saveSlot(i, run, label) { return store.set('slot' + i, serialize(run, 'run', label)); }
export function loadSlot(i) { const t = store.get('slot' + i); if (!t) return null; return deserialize(t); }
export function deleteSlot(i) { store.del('slot' + i); }
export function slotInfo(i) {
  const t = store.get('slot' + i); if (!t) return null;
  try { const e = JSON.parse(t); return { label: e.label, savedAt: e.savedAt, day: e.data.day, stage: e.data.hin?.stage, seed: e.data.seed, ok: (() => { try { deserialize(t); return true; } catch { return false; } })() }; }
  catch { return { corrupted: true }; }
}

export function saveMeta(meta) { return store.set('meta', JSON.stringify({ format: 'hinode-meta', v: 1, checksum: hashStr(JSON.stringify(meta)), data: meta })); }
export function loadMeta() {
  const t = store.get('meta'); if (!t) return newMeta();
  try {
    const e = JSON.parse(t); if (e.checksum !== hashStr(JSON.stringify(e.data))) throw new Error('checksum');
    const base = newMeta(); return { ...base, ...e.data, settings: { ...base.settings, ...(e.data.settings || {}) } };
  } catch (e) { console.warn('Meta corrupted, backing up and resetting', e); store.set('meta.corrupt', t); return newMeta(); }
}

export function exportAll(run, meta) {
  return JSON.stringify({ format: 'hinode-export', v: SAVE_VERSION, exportedAt: new Date().toISOString(), run: run ? JSON.parse(serialize(run)) : null, meta: { checksum: hashStr(JSON.stringify(meta)), data: meta } }, null, 1);
}
export function importAll(text) {
  let obj; try { obj = JSON.parse(text); } catch { throw new Error('Not valid JSON.'); }
  if (obj.format === 'hinode-one-year') return { run: deserialize(text).data, meta: null };
  if (obj.format !== 'hinode-export') throw new Error('Not a Hinode export file.');
  const run = obj.run ? deserialize(JSON.stringify(obj.run)).data : null;
  let meta = null;
  if (obj.meta && obj.meta.data) { if (obj.meta.checksum !== hashStr(JSON.stringify(obj.meta.data))) throw new Error('Meta checksum mismatch.'); meta = { ...newMeta(), ...obj.meta.data }; }
  return { run, meta };
}
