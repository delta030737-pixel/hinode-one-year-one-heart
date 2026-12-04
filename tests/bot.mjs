// Headless bots that play a full year through the same Game API the UI uses.
import { Game } from '../src/game.js';
import { createRun } from '../src/state.js';
import { evaluateTone, stageCheck } from '../src/affection.js';
import { ITEMS } from '../src/data/items.js';
import { RNG } from '../src/rng.js';
import { effStat } from '../src/state.js';

export function playScene(game, desc, policy, rng, log) {
  const sc = game.makeScene(desc);
  let guard = 0;
  while (guard++ < 400) {
    const st = sc.next();
    if (st.type === 'end') break;
    if (st.type === 'minigame') { game.run.lastMinigame = { score: policy.mgScore ?? 70, win: rng.chance(policy.mgWin ?? 0.5) }; continue; }
    if (st.type === 'choice') {
      const opts = st.options.map((o, i) => ({ o, i })).filter((x) => !x.o.locked);
      let pick;
      let mode = policy.choice;
      if (mode === 'mixed') mode = rng.chance(policy.skill ?? 0.65) ? 'best' : 'random';
      if (mode === 'best') {
        // prefer non-refund, best tone score
        const scored = opts.map((x) => ({ ...x, s: x.o.fx?.refund ? -9 : x.o.fx?.promise ? 5 : x.o.fixed ? (x.o.fixed === 'great' ? 3 : x.o.fixed === 'good' ? 2.5 : 0) : x.o.tone ? evaluateTone(game.run, x.o.tone, x.o.bias || 0).score : 0 }));
        scored.sort((a, b) => b.s - a.s); pick = scored[0];
      } else if (mode === 'worst') {
        const scored = opts.map((x) => ({ ...x, s: x.o.fx?.promise ? -5 : x.o.tone ? evaluateTone(game.run, x.o.tone, x.o.bias || 0).score : 0 }));
        scored.sort((a, b) => a.s - b.s); pick = scored[0];
      } else pick = opts[Math.floor(rng.next() * opts.length)];
      if (!pick) pick = { i: 0 };
      sc.choose(pick.i);
      if (log) log.push('choice:' + (st.options[pick.i]?.text || ''));
      continue;
    }
  }
  return game.sceneDone(desc.meta);
}

// Policy: thoughtful (seeks Hinode, reads mood, buys ring), neglect (never sees her), random
export function playYear({ seed = 'TEST-1', policy = 'thoughtful', background, meta = null, maxDays = 400, verbose = false, setup = null, zoFriend = false } = {}) {
  const run = createRun({ seed, background: background || 'social', meta });
  const game = new Game(run);
  if (setup) setup(run, game);
  const rng = new RNG('bot|' + seed + policy);
  const P = { thoughtful: { choice: 'best', mgScore: 80, mgWin: 0.6 }, decent: { choice: 'mixed', skill: 0.65, mgScore: 65, mgWin: 0.45, seek: 0.6 }, neglect: { choice: 'random', mgScore: 50 }, random: { choice: 'random', mgScore: 60 }, cold: { choice: 'worst', mgScore: 40 } }[policy];
  if (zoFriend) P.zoFriend = true;
  const stats = { scenes: 0, talks: 0, days: 0, errors: [] };
  let ending = null;
  let safety = 0;
  while (!run.finished && safety++ < 2000) {
    if (run.pendingEnding) { ending = game.finishRun(); break; }
    // start slot
    const ev = game.beginSlot();
    if (ev) {
      stats.scenes++;
      const r = playScene(game, ev, P, rng);
      if (r.ending) { ending = game.finishRun(); break; }
      if (r.consumed) { const c = game.completeSlot(); if (c.dayEnded) { stats.days++; if (c.scene) playScene(game, c.scene, P, rng); } if (c.ending) { ending = game.finishRun(); break; } continue; }
    }
    // decide
    const consumed = decide(game, policy, P, rng, stats);
    if (run.pendingEnding) { ending = game.finishRun(); break; }
    const c = game.completeSlot();
    if (c.dayEnded) { stats.days++; if (c.scene) { playScene(game, c.scene, P, rng); } }
    if (c.ending || run.pendingEnding) { ending = game.finishRun(); break; }
  }
  return { run, game, ending: ending?.id || run.ending, stats };
}

function tryTravel(game, loc, P, rng) {
  const t = game.travel(loc);
  if (t.ok && t.scene) { const r = playScene(game, t.scene, P, rng); if (r.consumed) return 'consumed'; }
  return t.ok;
}

function decide(game, policy, P, rng, stats) {
  const run = game.run;
  const doAct = (id) => {
    let res = game.perform(id);
    if (res.minigame) res = game.perform(id, { minigameResult: { score: P.mgScore, win: rng.chance(P.mgWin ?? 0.5) } });
    if (res.ok && res.scene) { stats.talks++; playScene(game, res.scene, P, rng); }
    return res;
  };
  // opportunistic: if festival / promise location matters
  const open = run.promises.find((p) => p.state === 'open' && p.day === run.day && p.slot === run.slot);
  if (open && policy !== 'neglect') { const t = tryTravel(game, open.loc, P, rng); if (t === 'consumed') return true; }
  if (run.day === run.world.festivalDay && run.slot === 2 && policy !== 'neglect' && policy !== 'random') { const t = tryTravel(game, 'festival', P, rng); if (t === 'consumed') return true; }

  // a player who makes a point of getting to know Zo
  if (P.zoFriend && game.zoHere() && run.energy > 25 && rng.chance(0.7)) { const r = doAct(rng.chance(0.5) ? 'z_time' : 'z_talk'); if (r.ok && r.consumed) return true; }
  if (policy === 'thoughtful' || policy === 'decent') {
    const h = game.hinodeAt();
    const school = game.schoolDay() && run.slot < 2;
    // buy key items when affordable
    shopIfUseful(game);
    // rest if tired
    if (run.energy < 22) { tryTravel(game, school ? 'classroom' : 'home', P, rng); const r = doAct(school ? 'class_nap' : 'rest'); if (r.ok) return true; }
    // find hinode (a thoughtful player learns her schedule)
    const wantHer = !(run.hin.metToday >= 1 && run.money < 32000 && run.hin.stage >= 3 && !run.inventory.promise_ring);
    if (h && (policy === 'thoughtful' || rng.chance(P.seek ?? 1)) && game.locationOpen(h).open && !(school && !['classroom', 'library', 'rooftop', 'schoolyard', 'clubroom'].includes(h)) && wantHer && run.hin.metToday < 2) {
      const t = tryTravel(game, h, P, rng); if (t === 'consumed') return true;
      if (game.hinodeHere()) {
        const gifts = game.giftable();
        const best = gifts.find((g) => ITEMS[g].gift === 'love') || gifts.find((g) => ITEMS[g].gift === 'like');
        if (best && run.hin.giftsToday === 0 && rng.chance(0.5)) { const g = game.perform('h_gift', { item: best }); if (g.scene) playScene(game, g.scene, P, rng); }
        if (run.hin.stage >= 3 && run.hin.dates < 8 && rng.chance(0.35) && run.money > 3000) { const r = doAct('h_date'); if (r.ok) return true; }
        const r = doAct('h_talk'); if (r.ok) return true;
      }
    }
    // otherwise grow stats / earn money
    const need = lowestNeed(game);
    const plan = school ? schoolPlan(need) : freePlan(game, need, run);
    for (const [loc, act] of plan) {
      const t = tryTravel(game, loc, P, rng); if (t === 'consumed') return true; if (!t) continue;
      const r = doAct(act); if (r.ok) return true;
    }
    tryTravel(game, 'home', P, rng); return doAct('rest').ok;
  }
  if (policy === 'neglect') {
    const school = game.schoolDay() && run.slot < 2;
    const opts = school ? [['classroom', 'class_focus'], ['library', 'lib_study']] : [['home', 'study_home'], ['cafe', 'job_cafe'], ['home', 'rest']];
    if (run.energy < 20) { tryTravel(game, 'home', P, rng); return doAct('rest').ok; }
    for (const [l, a] of opts) { if (game.hinodeAt() === l) continue; const t = tryTravel(game, l, P, rng); if (t === 'consumed') return true; const r = doAct(a); if (r.ok) return true; }
    tryTravel(game, 'home', P, rng); return doAct('rest').ok;
  }
  // random / cold
  const locs = game.locations().filter((l) => l.open);
  const l = locs[Math.floor(rng.next() * locs.length)];
  const t = tryTravel(game, l.id, P, rng); if (t === 'consumed') return true;
  const acts = game.actions().filter((a) => a.enabled && a.kind !== 'shop' && !a.noSlot);
  if (!acts.length) { tryTravel(game, 'home', P, rng); return doAct('rest').ok; }
  const a = acts[Math.floor(rng.next() * acts.length)];
  return doAct(a.id).ok;
}

function lowestNeed(game) {
  const r = game.run; const s = (k) => effStat(r, k);
  if (r.hin.stage >= 3 && !r.inventory.promise_ring && r.money < 31000) return 'money';
  const order = ['con', 'cha', 'cre', 'int', 'fit'].sort((a, b) => s(a) - s(b));
  if (r.money < 2500) return 'money';
  return order[0];
}
function schoolPlan(need) {
  const m = { con: [['classroom', 'class_present'], ['classroom', 'class_social']], cha: [['classroom', 'class_social']], cre: [['classroom', 'class_art'], ['rooftop', 'roof_dream']], int: [['classroom', 'class_focus'], ['library', 'lib_study']], fit: [['classroom', 'class_pe'], ['schoolyard', 'run_track']], money: [['classroom', 'class_focus']] };
  return [...(m[need] || []), ['classroom', 'class_focus'], ['classroom', 'class_social']];
}
function freePlan(game, need, run) {
  const m = { con: [['shrine', 'pray'], ['arcade', 'fighting'], ['home', 'workout_home']], cha: [['shotengai', 'salon'], ['home', 'groom']], cre: [['home', 'guitar'], ['park', 'sketch']], int: [['library', 'lib_study'], ['home', 'study_home']], fit: [['riverside', 'run_river'], ['park', 'jog_park']], money: [['konbini', 'night_shift'], ['cafe', 'job_cafe']] };
  return [...(m[need] || []), ['cafe', 'job_cafe'], ['home', 'study_home']];
}
function shopIfUseful(game) {
  const run = game.run;
  const want = [];
  if (run.hin.stage >= 3 && !run.inventory.promise_ring && run.money >= 30000) want.push(['shotengai', 'promise_ring']);
  if (!run.inventory.daifuku && run.knownPrefs.food && run.money > 4000) want.push(['wagashi', 'daifuku']);
  if (!run.inventory.film_roll && run.knownPrefs.hobby && run.money > 8000) want.push(['bookstore', 'film_roll']);
  if (!run.outfits.includes('yukata') && run.money > 15000 && run.day > 90 && run.day < 140) want.push(['shotengai', 'yukata']);
  if (!run.inventory.camera && run.money > 20000 && run.hin.stage < 3) want.push(['bookstore', 'camera']);
  for (const [loc, id] of want) {
    if (!game.locationOpen(loc).open) continue;
    const prev = run.location; run.location = loc;
    game.buy(id);
    run.location = prev;
  }
}
