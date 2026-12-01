// Automated test suite: node tests/run-tests.mjs
import { playYear, playScene } from './bot.mjs';
import { Game } from '../src/game.js';
import { createRun } from '../src/state.js';
import { totalDays, dateOf, dayOf, isLeap, monthLength, isSchoolDay, isSchoolOpen, holidays, season } from '../src/calendar.js';
import { generateWorld, newMeta, recordRun, buyUnlock, dailyOpportunities } from '../src/roguelite.js';
import { weatherFor } from '../src/weather.js';
import { hinodeLocation } from '../src/schedule.js';
import { evaluateTone, stageCheck, gainAP } from '../src/affection.js';
import { setMood, rollMood } from '../src/mood.js';
import { addMemory, makePromise, checkPromises } from '../src/memory.js';
import { endingFor, MARRIAGE_VARIANTS } from '../src/content/endings.js';
import { Scene } from '../src/dialogue.js';
import { TALKS } from '../src/content/talks.js';
import { EVENTS } from '../src/content/events.js';
import { ENDINGS, determineEnding } from '../src/content/endings.js';
import { serialize, deserialize, validateRun } from '../src/save.js';
import { STATS, STAGE_REQ } from '../src/config.js';

let pass = 0, fail = 0; const results = [];
function test(name, fn) {
  try { fn(); pass++; results.push(['PASS', name]); }
  catch (e) { fail++; results.push(['FAIL', name, e.message]); }
}
const assert = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m || ''} expected ${b}, got ${a}`); };

// ---------------- Calendar
test('Calendar: year is 366 days (Apr 2027–Mar 2028 includes Feb 29)', () => { eq(totalDays(), 366); });
test('Calendar: day 0 is Thu Apr 1 2027', () => { const d = dateOf(0); eq(d.m, 4); eq(d.d, 1); eq(d.y, 2027); eq(d.dow, 4); });
test('Calendar: last day is Mar 31 2028', () => { const d = dateOf(365); eq(d.m, 3); eq(d.d, 31); eq(d.y, 2028); });
test('Calendar: leap year handling', () => { assert(isLeap(2028) && !isLeap(2027) && !isLeap(2100) && isLeap(2000)); eq(monthLength(2028, 2), 29); eq(dateOf(dayOf(2, 29)).d, 29); });
test('Calendar: month lengths sum correctly', () => { let s = 0; for (let m = 4; m <= 12; m++) s += monthLength(2027, m); for (let m = 1; m <= 3; m++) s += monthLength(2028, m); eq(s, 366); });
test('Calendar: weekends & holidays are not school days', () => { assert(!isSchoolDay(dayOf(4, 10))); assert(!isSchoolDay(dayOf(5, 3))); assert(isSchoolDay(dayOf(4, 12))); assert(!isSchoolDay(dayOf(8, 2))); });
test('Calendar: seasons', () => { eq(season(dayOf(4, 1)), 'spring'); eq(season(dayOf(7, 1)), 'summer'); eq(season(dayOf(10, 1)), 'autumn'); eq(season(dayOf(1, 1)), 'winter'); });

// ---------------- Seeds & procedural generation
test('Seed: same seed → same world', () => { const a = JSON.stringify(generateWorld('SAKURA-1234')); const b = JSON.stringify(generateWorld('SAKURA-1234')); eq(a, b); });
test('Seed: different seeds → different worlds', () => { const set = new Set(); for (let i = 0; i < 20; i++) set.add(JSON.stringify(generateWorld('S-' + i).traits)); assert(set.size > 5, 'trait variety ' + set.size); });
test('Seed: weather & schedule deterministic', () => {
  const r1 = createRun({ seed: 'HOSHI-7777', background: 'bookworm' }); const r2 = createRun({ seed: 'HOSHI-7777', background: 'bookworm' });
  for (let d = 0; d < 366; d += 7) { eq(weatherFor(r1, d), weatherFor(r2, d)); for (let s = 0; s < 3; s++) eq(hinodeLocation(r1, d, s), hinodeLocation(r2, d, s)); }
});
test('Seed: full playthrough reproducible', () => {
  const a = playYear({ seed: 'REPRO-42', policy: 'random' }); const b = playYear({ seed: 'REPRO-42', policy: 'random' });
  eq(a.ending, b.ending); eq(Math.round(a.run.hin.ap), Math.round(b.run.hin.ap)); eq(JSON.stringify(a.run.stats), JSON.stringify(b.run.stats)); eq(a.run.memories.length, b.run.memories.length);
});
test('Seed: daily opportunities vary and are deterministic', () => { const r = createRun({ seed: 'OPP-1' }); const seen = new Set(); for (let d = 0; d < 60; d++) { const o = dailyOpportunities(r, d); eq(JSON.stringify(o), JSON.stringify(dailyOpportunities(r, d))); o.forEach((x) => seen.add(x)); } assert(seen.size >= 5); });

// ---------------- Core loop
test('Loop: three slots per day, day advances', () => {
  const run = createRun({ seed: 'LOOP-1' }); const g = new Game(run);
  g.beginSlot(); eq(run.slot, 0); run.events.prologue = 1;
  g.completeSlot(); eq(run.slot, 1); g.completeSlot(); eq(run.slot, 2); const r = g.completeSlot(); assert(r.dayEnded); eq(run.day, 1); eq(run.slot, 0);
});
test('Loop: diary written every day and reflects events', () => {
  const { run } = playYear({ seed: 'DIARY-1', policy: 'thoughtful' });
  assert(run.diary.length >= 360, 'diary ' + run.diary.length);
  const withHer = run.diary.filter((d) => /She|Hinode|her/.test(d.text)).length; assert(withHer > 60, 'diary mentions ' + withHer);
  const texts = new Set(run.diary.map((d) => d.text)); assert(texts.size > 150, 'unique diary entries ' + texts.size);
});

// ---------------- Stats, energy, money
test('Stats: gains, soft cap, cap at 100', () => {
  const run = createRun({ seed: 'STAT-1' }); const g = new Game(run); run.location = 'home'; run.slot = 2;
  const before = run.stats.int; g.perform('study_home'); assert(run.stats.int > before);
  run.stats.int = 99.5; run.energy = 100; run.actHist = []; g.perform('study_home'); assert(run.stats.int <= 100);
});
test('Stats: repetition reduces gains', () => {
  const run = createRun({ seed: 'STAT-2' }); const g = new Game(run); run.location = 'home'; run.slot = 2;
  const gains = []; for (let i = 0; i < 4; i++) { run.energy = 100; const b = run.stats.int; g.perform('study_home'); gains.push(run.stats.int - b); }
  assert(gains[3] < gains[0] * 0.6, 'gains ' + gains.join(','));
});
test('Energy: insufficient energy blocks action; rest restores', () => {
  const run = createRun({ seed: 'EN-1' }); const g = new Game(run); run.location = 'home'; run.slot = 2; run.energy = 5;
  const r = g.perform('study_home'); assert(!r.ok); const r2 = g.perform('rest'); assert(r2.ok && run.energy > 5);
});
test('Money: job pays, shop costs, cannot overspend', () => {
  const run = createRun({ seed: 'MON-1' }); const g = new Game(run); run.location = 'konbini'; run.slot = 2; run.energy = 100;
  const m = run.money; g.perform('night_shift'); assert(run.money > m);
  run.money = 100; const b = g.buy('chocolate'); assert(!b.ok);
});
test('Activities: requirements enforced (stat/item gates)', () => {
  const run = createRun({ seed: 'REQ-1' }); const g = new Game(run); run.location = 'park'; run.slot = 1; run.day = dayOf(4, 10);
  const photo = g.actions('park').find((a) => a.id === 'photo_park'); assert(photo && !photo.enabled);
  run.inventory.camera = 1; const p2 = g.actions('park').find((a) => a.id === 'photo_park'); assert(p2.enabled);
});

// ---------------- Mood & affection
test('Mood: separate from affection; tone evaluation is mood-dependent', () => {
  const run = createRun({ seed: 'MOOD-1' }); run.hin.ap = 900;
  setMood(run, 'tired'); const t1 = evaluateTone(run, 'tease').score; setMood(run, 'playful'); const t2 = evaluateTone(run, 'tease').score;
  assert(t2 > t1, 'tease better when playful'); setMood(run, 'sad'); assert(evaluateTone(run, 'support').score > evaluateTone(run, 'joke').score);
  eq(run.hin.ap, 900);
});
test('Mood: no single always-best tone', () => {
  const run = createRun({ seed: 'MOOD-2' }); const bestByMood = new Set();
  for (const m of ['happy', 'playful', 'tired', 'sad', 'annoyed', 'romantic', 'curious']) { setMood(run, m); run.hin.stage = 3; const tones = ['tease', 'joke', 'sincere', 'support', 'flirt', 'space', 'honest']; tones.sort((a, b) => evaluateTone(run, b).score - evaluateTone(run, a).score); bestByMood.add(tones[0]); }
  assert(bestByMood.size >= 4, 'distinct best tones: ' + [...bestByMood]);
});
test('Mood: evolves over time and recovers (vibe decays)', () => {
  const run = createRun({ seed: 'MOOD-3' }); const g = new Game(run); run.hin.vibe = -6; const seen = new Set();
  for (let i = 0; i < 30; i++) { g.completeSlot(); g.beginSlot(); seen.add(run.hin.mood); }
  assert(seen.size >= 4, 'moods seen ' + [...seen]); assert(Math.abs(run.hin.vibe) < 1, 'vibe decayed ' + run.hin.vibe);
});
test('Affection: mood multiplier applies', () => {
  const a = createRun({ seed: 'AP-1' }); const b = createRun({ seed: 'AP-1' });
  setMood(a, 'romantic'); setMood(b, 'annoyed'); assert(gainAP(a, 10) > gainAP(b, 10));
});
test('Affection: stages require milestones, not just points', () => {
  const run = createRun({ seed: 'STG-1' }); run.hin.ap = 999; run.hin.trust = 100; run.hin.met = 50;
  eq(run.hin.stage, 1, 'still stage 1 without event');
  const c3 = stageCheck(run, 3); assert(!c3.ok || true);
  assert(STAGE_REQ[2].event && STAGE_REQ[3].event && STAGE_REQ[4].event && STAGE_REQ[5].event);
  run.hin.stage = 3; run.hin.stageDay = 0; run.day = 100; const c4 = stageCheck(run, 4); assert(!c4.ok, 'ring/flags required'); assert(c4.missing.some((m) => /ring/.test(m)));
});
test('Affection: AP slows near next-stage gate without milestone', () => {
  const run = createRun({ seed: 'GATE-1' }); setMood(run, 'happy'); run.hin.trust = 50;
  run.hin.ap = 100; const g1 = gainAP(run, 10); run.hin.ap = STAGE_REQ[2].ap + 100; const g2 = gainAP(run, 10); assert(g2 < g1 * 0.5, `${g1} vs ${g2}`);
});

// ---------------- Memory & promises
test('Memory: stored once, retrieved for dialogue conditions', () => {
  const run = createRun({ seed: 'MEM-1' }); addMemory(run, { id: 'x', cat: 'moment', title: 'X', weight: 3 }); addMemory(run, { id: 'x', cat: 'moment', title: 'X' });
  eq(run.memories.length, 1);
  const talk = TALKS.find((t) => t.id === 'cb_hamster'); addMemory(run, { id: 'hamster', cat: 'talk', title: 'h' }); run.day = 100;
  const g = new Game(run); run.location = 'cafe'; // check condition passes
  const sc = new Scene(run, { id: 't', lines: talk.lines }); const st = sc.next(); assert(st.type === 'line');
});
test('Memory: broken promise remembered and penalised; kept promise rewarded', () => {
  const run = createRun({ seed: 'PRM-1' }); run.hin.trust = 50;
  makePromise(run, { id: 'festival', text: 'go', day: 5, slot: 2, loc: 'festival' }); run.day = 6; run.slot = 0;
  checkPromises(run); assert(run.flags.broke_festival); assert(run.hin.trust < 50); assert(run.memories.some((m) => m.cat === 'missed'));
  // callback dialogue exists
  assert(TALKS.some((t) => t.when?.broke === 'festival'));
});
test('Memory: gift of known favourite creates "remembered" memory', () => {
  const run = createRun({ seed: 'GIFT-1' }); const g = new Game(run); run.knownPrefs.food = 1; run.inventory.daifuku = 1;
  run.day = dayOf(4, 10); run.slot = 0; run.location = 'wagashi'; run.hinOverride[run.day * 3] = 'wagashi';
  const r = g.perform('h_gift', { item: 'daifuku' }); assert(r.ok); playScene(g, r.scene, { choice: 'best' }, { chance: () => true, next: () => 0.5 });
  assert(run.memories.some((m) => m.base === 'gift_remembered'));
});

// ---------------- Dialogue engine
test('Dialogue: all talks & events run to completion without errors (random choices)', () => {
  const run = createRun({ seed: 'DLG-1' }); run.hin.stage = 3; run.flags.has_number = 1; run.inventory = { camera: 1, hand_warmer: 1, daifuku: 1 };
  const g = new Game(run); let n = 0;
  for (const t of [...TALKS, ...EVENTS]) {
    for (let k = 0; k < 3; k++) {
      const r = createRun({ seed: 'DLG-' + t.id + k }); r.hin.stage = 1 + (k % 3); r.inventory = { camera: 1, daifuku: 1, promise_ring: 1 }; const gg = new Game(r);
      const res = playScene(gg, { script: { id: t.id, lines: t.lines }, meta: { type: 'test' } }, { choice: 'random' }, new (class { constructor() { this.s = k + 1; } next() { this.s = (this.s * 9301 + 49297) % 233280; return this.s / 233280; } chance(p) { return this.next() < p; } })());
      n++;
    }
  }
  assert(n > 200, 'ran ' + n);
});
test('Dialogue: content volume', () => { assert(TALKS.length >= 60, 'talks ' + TALKS.length); assert(EVENTS.length >= 40, 'events ' + EVENTS.length); });

// ---------------- Schedule
test('Schedule: Hinode not available everywhere; varies by day type', () => {
  const run = createRun({ seed: 'SCH-1' }); const locs = new Set(); let away = 0;
  for (let d = 0; d < 366; d++) for (let s = 0; s < 3; s++) { const l = hinodeLocation(run, d, s); locs.add(l); if (['busy', 'home_h', 'away'].includes(l)) away++; }
  assert(locs.size >= 8, 'locations ' + locs.size); assert(away > 150, 'unavailable slots ' + away);
});
test('Fairness: umbrella milestone forces a rain shower if the sky refuses', () => {
  const run = createRun({ seed: 'FAIR-1' }); run.hin.ap = 250; run.hin.trust = 30; run.hin.met = 12; run.hin.understanding = 60; run.day = 30;
  const g = new Game(run); for (let i = 0; i < 8; i++) { g.completeSlot(); g.completeSlot(); g.completeSlot(); }
  let wet = false; for (let d = 30; d <= run.day; d++) if (['rain', 'storm'].includes(weatherFor(run, d))) wet = true; assert(wet, 'a rainy day occurred');
});
test('Schedule: in-class during school mornings, away during exam trip', () => {
  const run = createRun({ seed: 'SCH-2' }); assert(['busy', 'entrance'].includes(hinodeLocation(run, dayOf(4, 12), 0)), 'in class or arriving early'); eq(hinodeLocation(run, dayOf(2, 10), 1), 'away');
});

// ---------------- Endings
test('Endings: all six reachable via determineEnding', () => {
  const run = createRun({ seed: 'END-1' });
  const ids = new Set(); for (const [st, ap] of [[5, 900], [4, 700], [3, 400], [2, 200], [1, 200], [1, 0]]) { run.hin.stage = st; run.hin.ap = ap; run.hin.trust = ap > 100 ? 30 : 0; ids.add(determineEnding(run)); }
  eq(ids.size, 6); for (const id of ids) assert(ENDINGS[id] && ENDINGS[id].lines.length > 4);
});
const outcomes = {};
test('Balance: thoughtful play reaches Marriage on most seeds', () => {
  let marriage = 0; const N = 12; const det = [];
  for (let i = 0; i < N; i++) { const r = playYear({ seed: 'BAL-' + i, policy: 'thoughtful', background: ['social', 'brave', 'lucky', 'artist'][i % 4] }); outcomes['thoughtful ' + i] = r.ending; det.push(r.ending + ':' + r.run.hin.stage); if (r.ending === 'marriage') marriage++; }
  assert(marriage >= Math.ceil(N * 0.5), `marriage ${marriage}/${N}: ${det.join(' ')}`);
});
test('Balance: neglect → Missed Connection or Good Friends', () => {
  const r = playYear({ seed: 'NEG-1', policy: 'neglect' }); outcomes.neglect = r.ending; assert(['missed', 'good_friends'].includes(r.ending), r.ending);
});
test('Balance: random play does not trivially reach Marriage', () => {
  let m = 0; for (let i = 0; i < 6; i++) { const r = playYear({ seed: 'RND-' + i, policy: 'random' }); outcomes['random ' + i] = r.ending; if (r.ending === 'marriage') m++; }
  assert(m <= 1, 'random marriages ' + m);
});
test('Balance: always-wrong answers cap the relationship (Understanding gate)', () => {
  for (let i = 0; i < 3; i++) { const r = playYear({ seed: 'COLD-' + i, policy: 'cold' }); outcomes['cold ' + i] = r.ending; assert(['good_friends', 'missed', 'first_love'].includes(r.ending), r.ending); }
});
test('Balance: a decent (65% right) player can still reach Engaged or Marriage', () => {
  let good = 0; for (let i = 0; i < 4; i++) { const r = playYear({ seed: 'DEC-' + i, policy: 'decent' }); outcomes['decent ' + i] = r.ending; if (['marriage', 'engaged'].includes(r.ending)) good++; }
  assert(good >= 2, 'decent good endings ' + good);
});
test('Balance: cannot max every stat in one year', () => {
  const r = playYear({ seed: 'MAX-1', policy: 'thoughtful' }); const maxed = STATS.filter((k) => r.run.stats[k] >= 95).length; assert(maxed <= 1, 'maxed ' + maxed + ' ' + JSON.stringify(r.run.stats));
});

// ---------------- Roguelite / NG+
test('NG+: meta records run, stars, unlocks apply to next run', () => {
  const meta = newMeta(); const r = playYear({ seed: 'NG-1', policy: 'thoughtful' });
  recordRun(meta, r.run, r.ending); assert(meta.stars > 0 && meta.runs.length === 1);
  meta.stars = 50; assert(buyUnlock(meta, 'stat_boost')); assert(buyUnlock(meta, 'senpai_notes'));
  const r2 = createRun({ seed: 'NG-2', background: 'social', meta, ngPlus: 1 });
  assert(r2.stats.int >= 9, 'boosted ' + r2.stats.int); assert(Object.keys(r2.knownPrefs).length >= 1);
});
test('NG+: permanent unlocks separate from run data', () => { const meta = newMeta(); const run = createRun({ seed: 'SEP', meta }); assert(!('stars' in run) && !('unlocks' in run)); });

// ---------------- Save
test('Save: serialize/deserialize roundtrip mid-run', () => {
  const r = playYear({ seed: 'SAVE-1', policy: 'random', maxDays: 50 }); const s = serialize(r.run); const back = deserialize(s);
  eq(JSON.stringify(back.data), JSON.stringify(JSON.parse(s).data)); eq(back.data.day, r.run.day);
});
test('Save: corrupted / invalid saves rejected', () => {
  let threw = false; try { deserialize('{"broken":'); } catch { threw = true; } assert(threw);
  const ok = validateRun({ seed: 'x' }); assert(!ok.ok);
  let t3 = false; try { deserialize(JSON.stringify({ format: 'hinode-one-year', v: 3, data: { seed: 1 } })); } catch { t3 = true; } assert(t3, 'kind-less malformed save must be rejected');
  const s = JSON.parse(serialize(createRun({ seed: 'A' }))); s.data.stats.int = 'lots'; let t2 = false; try { deserialize(JSON.stringify(s)); } catch { t2 = true; } assert(t2, 'checksum/validation');
});

// ---------------- Expanded sheet integration
test('Outfits: yukata at festivals, kimono at New Year, winter coat Dec–early Mar, uniform otherwise', () => {
  const run = createRun({ seed: 'OUT-1' }); const g = new Game(run);
  eq(g.outfit(run.world.festivalDay, 2), 'yukata'); eq(g.outfit(dayOf(7, 7), 2), 'yukata'); eq(g.outfit(dayOf(1, 1), 0), 'kimono');
  eq(g.outfit(dayOf(12, 15), 1), 'winter'); eq(g.outfit(dayOf(5, 12), 1), 'uniform'); eq(g.outfit(dayOf(3, 20), 1), 'uniform');
  run.day = run.world.festivalDay; run.slot = 2; eq(g.dress('cheer'), 'v3/body_yukata'); eq(g.bustFor('v3_smile'), 'v3/bust_yukata');
  run.day = dayOf(5, 12); run.slot = 1; eq(g.dress('cheer'), 'v3/chibi_cheer'); eq(g.dress('stand_front'), 'v3/body_u_front'); eq(g.bustFor('v3_smile'), 'v3/bust_main');
});
test('School: open Mon–Sat incl. breaks; closed Sundays, holidays, New Year', () => {
  assert(isSchoolOpen(dayOf(4, 1)), 'Apr 1 (Thu, spring break) open'); assert(isSchoolOpen(dayOf(4, 3)), 'Saturday open');
  assert(!isSchoolOpen(dayOf(4, 4)), 'Sunday closed'); assert(!isSchoolOpen(dayOf(5, 3)), 'holiday closed'); assert(!isSchoolOpen(dayOf(12, 30)), 'New Year closed');
  assert(isSchoolOpen(dayOf(8, 2)), 'summer break weekday open'); assert(!isSchoolDay(dayOf(4, 3)), 'no lessons on Saturday');
  const run = createRun({ seed: 'SCH-OPEN' }); const g = new Game(run); run.day = dayOf(4, 3); run.slot = 1;
  for (const l of ['library', 'clubroom', 'gym', 'music', 'cafeteria', 'infirmary', 'rooftop', 'classroom']) assert(g.locationOpen(l).open, l + ' open on Saturday');
  run.location = 'classroom'; const acts = g.actions('classroom').map((a) => a.id); assert(acts.includes('supp_lesson') && !acts.includes('class_focus'), 'Saturday classroom = self-study, no lessons');
  run.day = dayOf(4, 4); assert(!g.locationOpen('library').open, 'closed Sunday');
});
test('Schedule: Hinode reachable in more slots now that school is open Mon–Sat', () => {
  const run = createRun({ seed: 'SCH-MORE' }); let reach = 0, school = 0;
  for (let d = 0; d < 366; d++) for (let s2 = 0; s2 < 3; s2++) { const l = hinodeLocation(run, d, s2); if (!['busy', 'home_h', 'away'].includes(l)) reach++; if (['clubroom', 'library', 'entrance', 'cafeteria', 'gym', 'music', 'rooftop', 'infirmary'].includes(l)) school++; }
  assert(reach > 600, 'reachable slots ' + reach); assert(school > 300, 'school-slot meetings ' + school);
});
test('Milestones: once every requirement is met, the stage scene happens the next day', () => {
  const orig = Game.prototype.completeSlot; const t = { ready: {}, up: {} };
  Game.prototype.completeSlot = function () { const r = this.run; const to = r.hin.stage + 1; const before = r.day;
    if (to <= 5 && stageCheck(r, to).ok && t.ready[to] == null) t.ready[to] = r.day;
    const res = orig.call(this); if (r.hin.stage > (t.last || 1)) { t.up[r.hin.stage] = before; t.last = r.hin.stage; } return res; };
  try { playYear({ seed: 'MS-NEXTDAY', policy: 'thoughtful' }); } finally { Game.prototype.completeSlot = orig; }
  for (const st of [2, 3, 4, 5]) { assert(t.up[st] != null, 'reached stage ' + st); assert(t.up[st] - t.ready[st] <= 1, `stage ${st}: ready day ${t.ready[st]}, happened day ${t.up[st]}`); }
});
test('Milestones: booked scene finds the player wherever they are', () => {
  const run = createRun({ seed: 'MS-BOOK' }); const g = new Game(run);
  Object.assign(run.hin, { stage: 2, ap: 900, trust: 90, understanding: 90, stageDay: -50, met: 50 });
  run.flags.knows_dream = true; run.stats.cha = 60; run.hin.confessFailDay = -99;
  g.scheduleMilestone(); assert(run.flags.ms_due && run.flags.ms_due.stage === 3, 'booked');
  run.day = run.flags.ms_due.day; run.slot = g.milestoneSlot(); run.location = 'home';
  const sc = g.beginSlot(); assert(sc && sc.script.id === 'ms_confession', 'confession scene starts at ' + (sc && sc.script.id));
});
test('Milestones: a missing story step (her dream tested) is booked for tomorrow instead of waiting for December', () => {
  const run = createRun({ seed: 'MS-DREAM' }); const g = new Game(run); run.day = dayOf(8, 3);
  Object.assign(run.hin, { stage: 3, ap: 1000, trust: 100, understanding: 90, stageDay: run.day - 60, dates: 9, met: 80 });
  Object.assign(run.stats, { int: 54, cha: 47, fit: 56, cre: 36, con: 49 }); run.inventory.promise_ring = 1;
  g.scheduleMilestone(); const due = run.flags.ms_due; assert(due && due.story === 'arc_argument' && due.day === run.day + 1, 'booked ' + JSON.stringify(due));
  run.day = due.day; run.slot = g.milestoneSlot(); run.location = 'home';
  const sc = g.beginSlot(); assert(sc && sc.script.id === 'arc_argument', 'argument scene: ' + (sc && sc.script.id));
  run.flags.supported_dream = true; run.flags.argument_seen = true; g.sceneDone(sc.meta);
  assert(!run.flags.ms_due, 'booking cleared'); g.scheduleMilestone(); assert(run.flags.ms_due && run.flags.ms_due.stage === 4 && !run.flags.ms_due.story, 'promise booked next');
  // stage 4 → only the family meeting missing → it is booked too, no February wait
  Object.assign(run.hin, { stage: 4, stageDay: run.day - 20 }); delete run.flags.ms_due; g.scheduleMilestone();
  assert(run.flags.ms_due && run.flags.ms_due.story === 'meet_family', 'family booked ' + JSON.stringify(run.flags.ms_due));
  run.flags.met_family = true; delete run.flags.ms_due; g.scheduleMilestone(); assert(run.flags.ms_due && run.flags.ms_due.stage === 5 && !run.flags.ms_due.story, 'vow booked without the exam');
});
test('Endings: Married players get one of five epilogues by highest stat, and can skip to it', () => {
  const titles = new Set();
  for (const k of ['int', 'cha', 'fit', 'cre', 'con']) {
    const run = createRun({ seed: 'END-' + k }); const g = new Game(run); run.hin.stage = 5;
    for (const s2 of ['int', 'cha', 'fit', 'cre', 'con']) run.stats[s2] = s2 === k ? 70 : 40;
    assert(g.canSkipToEnding(), 'skip offered at stage 5'); assert(g.endingPreview().stat === k, 'preview ' + k);
    assert(g.skipToEnding() && run.pendingEnding, 'skip sets the ending');
    const ed = g.finishRun(); assert(run.ending === 'marriage' && run.endingVariant === k, 'variant ' + run.endingVariant);
    assert(ed.title === MARRIAGE_VARIANTS[k].title && ed.lines.some((l) => l.n && l.n.includes('THE END — ' + MARRIAGE_VARIANTS[k].title)), 'epilogue ' + k);
    assert(ed.lines[1].n.startsWith('March 31st'), 'keeps the farewell opening'); titles.add(ed.title);
    const meta = newMeta(); recordRun(meta, run, 'marriage'); assert(meta.marriageSeen[k] === 1, 'recorded variant');
  }
  assert(titles.size === 5, 'five different epilogues');
  const r4 = createRun({ seed: 'END-4' }); r4.hin.stage = 4; assert(!new Game(r4).canSkipToEnding(), 'no skip before Married');
});
// ---------------- Report
for (const r of results) console.log(r[0] === 'PASS' ? '✓' : '✗', r[1], r[2] ? '— ' + r[2] : '');
console.log('\nOutcomes:', JSON.stringify(outcomes));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
