// Data-driven dialogue/scene engine. Pure logic, no DOM: the UI pulls steps from a Scene.
import { streamFor } from './rng.js';
import { T, lang } from './i18n.js';
import { season, dateOf, dayOf } from './calendar.js';
import { weatherFor } from './weather.js';
import { evaluateTone, recordTone, applyTalkResult, gainAP, gainTrust, advanceStage } from './affection.js';
import { reactMood, setMood } from './mood.js';
import { addMemory, hasMemory, makePromise, learnPref, keepPromise, openPromise } from './memory.js';
import { gainStat } from './stats.js';
import { effStat } from './state.js';
import { PREFS, MOODS } from './config.js';
import { ITEMS } from './data/items.js';
import { zoCheck, changeZo, zoMemory, ensureZo } from './zo.js';

// ---------- Conditions ----------
export function check(run, c, ctx = {}) {
  if (!c) return true;
  if (Array.isArray(c)) return c.every((x) => check(run, x, ctx));
  if (c.any) return c.any.some((x) => check(run, x, ctx));
  if (c.not) return !check(run, c.not, ctx);
  const h = run.hin;
  if (c.stage != null && h.stage < c.stage) return false;
  if (c.stageMax != null && h.stage > c.stageMax) return false;
  if (c.mood && !(Array.isArray(c.mood) ? c.mood : [c.mood]).includes(h.mood)) return false;
  if (c.moodNot && (Array.isArray(c.moodNot) ? c.moodNot : [c.moodNot]).includes(h.mood)) return false;
  if (c.flag && ![].concat(c.flag).every((f) => run.flags[f])) return false;
  if (c.notFlag && [].concat(c.notFlag).some((f) => run.flags[f])) return false;
  if (c.mem && ![].concat(c.mem).every((m) => hasMemory(run, m))) return false;
  if (c.notMem && [].concat(c.notMem).some((m) => hasMemory(run, m))) return false;
  if (c.stat) for (const [k, v] of Object.entries(c.stat)) if (effStat(run, k) < v) return false;
  if (c.ap != null && h.ap < c.ap) return false;
  if (c.apMax != null && h.ap > c.apMax) return false;
  if (c.trust != null && h.trust < c.trust) return false;
  if (c.season && ![].concat(c.season).includes(season(run.day))) return false;
  if (c.weather && ![].concat(c.weather).includes(weatherFor(run, run.day))) return false;
  if (c.loc && ![].concat(c.loc).includes(ctx.loc ?? run.location)) return false;
  if (c.slot != null && ![].concat(c.slot).includes(run.slot)) return false;
  if (c.pref && ![].concat(c.pref).every((p) => run.knownPrefs[p])) return false;
  if (c.notPref && [].concat(c.notPref).some((p) => run.knownPrefs[p])) return false;
  if (c.item && ![].concat(c.item).every((i) => run.inventory[i] > 0)) return false;
  if (c.dejaVu && !(run.meta?.dejaVu && run.ngPlus > 0)) return false;
  if (c.ngPlus && !(run.ngPlus > 0)) return false;
  if (c.chain && !run.world.chains.includes(c.chain)) return false;
  if (c.trait && !run.world.traits.includes(c.trait)) return false;
  if (c.month && ![].concat(c.month).includes(dateOf(run.day).m)) return false;
  if (c.dayMin != null && run.day < c.dayMin) return false;
  if (c.dayMax != null && run.day > c.dayMax) return false;
  if (c.dates != null && h.dates < c.dates) return false;
  if (c.metMin != null && h.met < c.metMin) return false;
  if (c.metMax != null && h.met > c.metMax) return false;
  if (c.understanding != null && h.understanding < c.understanding) return false;
  if (c.promise && !openPromise(run, c.promise)) return false;
  if (c.kept && !run.flags['kept_' + c.kept]) return false;
  if (c.broke && !run.flags['broke_' + c.broke]) return false;
  if (c.tone && !((h.toneLog[c.tone.t]?.good || 0) >= c.tone.n)) return false;
  if (c.money != null && run.money < c.money) return false;
  if (c.rnd != null && !streamFor(run.seed, 'cond', run.day, run.slot, ctx.salt || '').chance(c.rnd)) return false;
  if (c.zo && !zoCheck(run, c.zo, ctx)) return false;
  if (c.fn && !c.fn(run, ctx)) return false;
  return true;
}

// ---------- Effects ----------
export function applyFx(run, fx, out = []) {
  if (!fx) return out;
  const h = run.hin;
  if (fx.ap) { const d = gainAP(run, fx.ap); out.push({ k: 'ap', v: d }); }
  if (fx.apRaw) { const d = gainAP(run, fx.apRaw, { raw: true }); out.push({ k: 'ap', v: d }); }
  if (fx.trust) { const d = gainTrust(run, fx.trust); out.push({ k: 'trust', v: d }); }
  if (fx.mood) setMood(run, fx.mood, run.day, 'event', fx.moodLock || 0);
  if (fx.vibe) h.vibe = Math.max(-6, Math.min(6, h.vibe + fx.vibe));
  if (fx.jealousy) h.jealousy = Math.max(0, h.jealousy + fx.jealousy);
  if (fx.stat) for (const [k, v] of Object.entries(fx.stat)) { const d = gainStat(run, k, v); out.push({ k, v: d }); }
  if (fx.money) { run.money = Math.max(0, run.money + fx.money); out.push({ k: 'money', v: fx.money }); }
  if (fx.energy) { run.energy = Math.max(0, Math.min(100, run.energy + fx.energy)); out.push({ k: 'energy', v: fx.energy }); }
  if (fx.pmood) run.pmood = Math.max(0, Math.min(100, run.pmood + fx.pmood));
  if (fx.rep) run.rep = Math.max(0, Math.min(100, run.rep + fx.rep));
  if (fx.flag) for (const f of [].concat(fx.flag)) run.flags[f] = run.flags[f] || run.day + 1;
  if (fx.unflag) for (const f of [].concat(fx.unflag)) delete run.flags[f];
  if (fx.counter) for (const [k, v] of Object.entries(fx.counter)) run.flags[k] = (run.flags[k] || 0) + v;
  if (fx.mem) for (const m of [].concat(fx.mem)) { const r = addMemory(run, m); if (r) out.push({ k: 'memory', v: r.title }); }
  if (fx.promise) { const p = { ...fx.promise }; if (typeof p.day === 'function') p.day = p.day(run); makePromise(run, p); out.push({ k: 'promise', v: p.text }); }
  if (fx.keep) keepPromise(run, fx.keep);
  if (fx.pref) for (const p of [].concat(fx.pref)) if (learnPref(run, p)) out.push({ k: 'pref', v: PREFS[p].label });
  if (fx.item) for (const [id, n] of Object.entries(fx.item)) { run.inventory[id] = Math.max(0, (run.inventory[id] || 0) + n); if (!run.inventory[id]) delete run.inventory[id]; out.push({ k: 'item', v: (n > 0 ? '+' : '') + n + ' ' + (ITEMS[id]?.name || id) }); }
  if (fx.stageUp) { if (advanceStage(run)) { out.push({ k: 'stage', v: h.stage }); run.dayLog.push({ k: 'stage', v: h.stage }); } }
  if (fx.date) { h.dates++; }
  if (fx.met) { h.met++; h.metToday = (h.metToday || 0) + 1; run.dayLog.push({ k: 'met', mood: h.mood }); }
  if (fx.event) run.events[fx.event] = run.day + 1;
  if (fx.override) { const o = fx.override; run.hinOverride[o.day * 3 + o.slot] = o.loc; }
  if (fx.weather) run.weatherOverride[fx.weather.day] = fx.weather.w;
  if (fx.ending) run.pendingEnding = fx.ending;
  if (fx.refund) run._refund = true;
  if (fx.zo) {
    const z = ensureZo(run);
    if (fx.zo.met && !z.met) { z.met = true; z.metDay = run.day; run.flags.zo_met = run.day + 1; run.dayLog.push({ k: 'zo_met' }); }
    changeZo(run, fx.zo, out);
  }
  if (fx.zmem) for (const m of [].concat(fx.zmem)) zoMemory(run, m, out);
  if (fx.call && typeof fx.call === 'function') fx.call(run, out);
  return out;
}

// ---------- Text interpolation ----------
export function fmt(run, text) {
  if (!text) return '';
  const th = lang() === 'th';
  return T(text)
    .replace(/\{f:(\w+)\}/g, (_, k) => String(run.flags[k] ?? '?'))
    .replace(/\{p\}/g, run.playerName)
    .replace(/\{jr\}/g, th ? 'รุ่นน้อง' : 'junior')
    .replace(/\{JR\}/g, th ? 'รุ่นน้อง' : 'Junior')
    .replace(/\{stage\}/g, String(run.hin.stage))
    .replace(/\{mood\}/g, th ? T(MOODS[run.hin.mood]?.name || '') : (MOODS[run.hin.mood]?.name || '').toLowerCase());
}

// Named hooks that generate nodes dynamically (e.g. memory recall)
export const HOOKS = {};

// ---------- Scene runner ----------
export class Scene {
  constructor(run, script, opts = {}) {
    this.run = run;
    this.script = script;
    this.id = script.id || 'scene';
    this.stack = [{ nodes: script.lines || script, i: 0 }];
    this.done = false;
    this.pendingChoice = null;
    this.effects = [];
    this.ctx = opts.ctx || {};
    this.salt = 0;
    this.lastQuality = null;
  }
  rng() { return streamFor(this.run.seed, 'scene', this.id, this.run.day, this.run.slot, this.salt++); }
  push(nodes) { if (nodes && nodes.length) this.stack.push({ nodes, i: 0 }); }

  // Returns next display step: {type:'line'|'choice'|'end'|'bg'|'show'|'sfx'|'music'|'minigame'}
  next() {
    if (this.pendingChoice) return this.pendingChoice;
    while (this.stack.length) {
      const top = this.stack[this.stack.length - 1];
      if (top.i >= top.nodes.length) { this.stack.pop(); continue; }
      const n = top.nodes[top.i++];
      const step = this.exec(n);
      if (step) return step;
    }
    this.done = true;
    return { type: 'end', effects: this.effects };
  }

  exec(n) {
    const run = this.run;
    if (typeof n === 'string') return { type: 'line', speaker: null, text: fmt(run, n) };
    if (n.when && !check(run, n.when, this.ctx)) return null;
    if (n.if !== undefined) { this.push(check(run, n.if, this.ctx) ? n.then : n.else); return null; }
    if (n.pick) { const opts = n.pick; this.push(opts[Math.floor(this.rng().next() * opts.length)]); return null; }
    if (n.byMood) { const branch = n.byMood[run.hin.mood] || n.byMood.default; this.push(branch); return null; }
    if (n.byStage) { let b = null; for (let s = run.hin.stage; s >= 1 && !b; s--) b = n.byStage[s]; this.push(b || n.byStage.default); return null; }
    if (n.byQuality) { this.push(n.byQuality[this.lastQuality] || n.byQuality.default); return null; }
    if (n.call && typeof n.call === 'string') { const f = HOOKS[n.call]; if (f) this.push(f(this) || []); return null; }
    if (n.fx) { applyFx(run, n.fx, this.effects); if (n.h === undefined && n.n === undefined && n.p === undefined && n.z === undefined) return null; }
    if (n.mood) setMood(run, n.mood, run.day, 'scene', n.lock || 0);
    if (n.bg) return { type: 'bg', bg: n.bg, then: n.h !== undefined || n.n !== undefined };
    if (n.show !== undefined) return { type: 'show', sprite: n.show, pos: n.pos };
    if (n.cg !== undefined) return { type: 'cg', cg: n.cg };
    if (n.sfx) return { type: 'sfx', sfx: n.sfx };
    if (n.music !== undefined) return { type: 'music', music: n.music };
    if (n.card) return { type: 'card', card: typeof n.card === 'function' ? n.card(run) : n.card };
    if (n.minigame) return { type: 'minigame', game: n.minigame, opts: n.opts || {} };
    if (n.choice) {
      const options = n.choice.filter((o) => !o.when || check(run, o.when, this.ctx)).map((o) => {
        let locked = false; let reason = '';
        if (o.need) {
          for (const [k, v] of Object.entries(o.need)) {
            if (k === 'money') { if (run.money < v) { locked = true; reason = `¥${v}`; } }
            else if (k === 'item') { if (!run.inventory[v]) { locked = true; reason = T(ITEMS[v]?.name || v); } }
            else if (k === 'pref') { if (!run.knownPrefs[v]) { locked = true; reason = T('You don\'t know this yet'); } }
            else if (effStat(run, k) < v) { locked = true; reason = `${T(k.toUpperCase())} ${v}`; }
          }
        }
        return { ...o, text: fmt(run, o.t), locked, reason };
      });
      this.pendingChoice = { type: 'choice', prompt: n.prompt ? fmt(run, n.prompt) : null, options, node: n };
      return this.pendingChoice;
    }
    if (n.h !== undefined) return { type: 'line', speaker: 'hinode', text: fmt(run, n.h), face: n.f, emote: n.e, sprite: n.sp };
    if (n.z !== undefined) return { type: 'line', speaker: 'zo', text: fmt(run, n.z), face: n.f, emote: n.e };
    if (n.p !== undefined) return { type: 'line', speaker: 'player', text: fmt(run, n.p) };
    if (n.s !== undefined) return { type: 'line', speaker: n.s, text: fmt(run, n.t), face: n.f };
    if (n.n !== undefined) return { type: 'line', speaker: null, text: fmt(run, n.n) };
    return null;
  }

  choose(index) {
    const c = this.pendingChoice; if (!c) return;
    const opt = c.options[index]; if (!opt || opt.locked) return false;
    this.pendingChoice = null;
    const run = this.run;
    run.history.push({ speaker: 'player', text: '▶ ' + opt.text, day: run.day });
    let quality = opt.fixed || null;
    if (opt.tone && !quality) quality = evaluateTone(run, opt.tone, opt.bias || 0).quality;
    if (quality) {
      this.lastQuality = quality;
      if (opt.tone && !opt.fixed) recordTone(run, opt.tone, quality);
      if (!opt.noAp) { const r = applyTalkResult(run, quality); this.effects.push({ k: 'ap', v: r.ap }); if (r.trust) this.effects.push({ k: 'trust', v: r.trust }); }
      reactMood(run, quality, opt.tone);
      run.dayLog.push({ k: 'talk', tone: opt.tone, q: quality });
    }
    if (opt.fx) applyFx(run, opt.fx, this.effects);
    // order: follow-up common nodes after the reaction
    if (opt.go) this.push(opt.go);
    if (opt.r && quality) {
      const order = { great: ['great', 'good', 'ok'], good: ['good', 'great', 'ok'], ok: ['ok', 'good', 'bad'], bad: ['bad', 'awful', 'ok'], awful: ['awful', 'bad', 'ok'] }[quality];
      let hit = false;
      for (const q of order) if (opt.r[q]) { this.push(opt.r[q]); hit = true; break; }
      if (!hit && opt.r.default) this.push(opt.r.default);
    } else if (opt.r && opt.r.default) this.push(opt.r.default);
    else if (opt.then) this.push(opt.then);
    return { quality };
  }
}

export function pickWeighted(run, items, salt) {
  const r = streamFor(run.seed, 'pick', run.day, run.slot, salt);
  const total = items.reduce((s, x) => s + x.w, 0);
  let v = r.next() * total;
  for (const x of items) if ((v -= x.w) <= 0) return x.item;
  return items[items.length - 1]?.item;
}
export { dayOf };
