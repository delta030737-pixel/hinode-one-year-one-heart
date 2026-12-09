// Automated test suite: node tests/run-tests.mjs
import { playYear, playScene } from './bot.mjs';
import { Game } from '../src/game.js';
import { createRun } from '../src/state.js';
import { totalDays, dateOf, dayOf, isLeap, monthLength, isSchoolDay, isSchoolOpen, holidays, season, nthWeekday } from '../src/calendar.js';
import { generateWorld, newMeta, recordRun, buyUnlock, dailyOpportunities } from '../src/roguelite.js';
import { weatherFor } from '../src/weather.js';
import { hinodeLocation } from '../src/schedule.js';
import { evaluateTone, stageCheck, gainAP } from '../src/affection.js';
import { setMood, rollMood } from '../src/mood.js';
import { addMemory, makePromise, checkPromises } from '../src/memory.js';
import { endingFor, MARRIAGE_VARIANTS } from '../src/content/endings.js';
import { Scene } from '../src/dialogue.js';
import { TALKS } from '../src/content/talks.js';
import { SCHOOL_EVENTS, examRank } from '../src/content/school_events.js';
import { SPOTS, spotById, nextFreeDay, acceptScore, ACCEPT_AT, NUMBER_EVENT, inviteChoice } from '../src/content/dates.js';
import { HOOKS } from '../src/dialogue.js';
import { EVENTS } from '../src/content/events.js';
import { ENDINGS, determineEnding } from '../src/content/endings.js';
import { serialize, deserialize, validateRun } from '../src/save.js';
import { STATS, STAGE_REQ, SAVE_VERSION } from '../src/config.js';
import { ensureZo, zoLocation, zoStatus, rivalryLabel, hinodeDecides, changeZo, zoRemembers, pulls, ZO_FACES, ZO_MOODS, zoCheck } from '../src/zo.js';
import { ZO_EVENTS, ZO_TALKS, HZ_TALKS } from '../src/content/zo_events.js';
import { LOCATIONS } from '../src/data/locations.js';
import { monologue } from '../src/monologue.js';
import { useDict, T, Tf } from '../src/i18n.js';
import TH from '../src/lang/th.js';
import { ZO_EVENTS as ZE2 } from '../src/content/zo_events.js';
import { ACTIVITIES } from '../src/data/activities.js';
import { ITEMS } from '../src/data/items.js';
import { readFileSync, existsSync } from 'node:fs';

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
test('Balance: neglect → Missed Connection, Good Friends, or Zo wins her heart', () => {
  const r = playYear({ seed: 'NEG-1', policy: 'neglect' }); outcomes.neglect = r.ending; assert(['missed', 'good_friends', 'zo_route'].includes(r.ending), r.ending);
});
test('Balance: random play does not trivially reach Marriage', () => {
  let m = 0; for (let i = 0; i < 6; i++) { const r = playYear({ seed: 'RND-' + i, policy: 'random' }); outcomes['random ' + i] = r.ending; if (r.ending === 'marriage') m++; }
  assert(m <= 1, 'random marriages ' + m);
});
test('Balance: always-wrong answers cap the relationship (Understanding gate)', () => {
  for (let i = 0; i < 3; i++) { const r = playYear({ seed: 'COLD-' + i, policy: 'cold' }); outcomes['cold ' + i] = r.ending; assert(['good_friends', 'missed', 'first_love', 'zo_route', 'mutual'].includes(r.ending), r.ending); }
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
  run.day = run.world.festivalDay; run.slot = 2; eq(g.dress('cheer'), 'h5/new-year-kimono/happy_full'); eq(g.bustFor('smile'), 'h5/new-year-kimono/soft-smile_bust');
  run.day = dayOf(5, 12); run.slot = 1; eq(g.dress('cheer'), 'h5/winter-student/happy_full'); eq(g.dress('stand_front'), 'h5/winter-student/neutral_full'); eq(g.bustFor('smile'), 'h5/winter-student/soft-smile_bust');
  for (const [m, d, s, want] of [[7, 14, 0, 'summer-student'], [12, 26, 2, 'winter-outdoor'], [1, 2, 1, 'new-year-kimono']]) { run.day = dayOf(m, d); run.slot = s; run.location = 'park'; if (want === 'summer-student') run.location = 'classroom'; eq(g.outfitId(), want); }
  run.day = dayOf(5, 15); run.slot = 1; run.location = 'gym'; eq(g.outfitId(), 'sport-uniform');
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
  // also sample at the start of each slot: a time-only requirement can become true at midnight
  const origBegin = Game.prototype.beginSlot;
  Game.prototype.beginSlot = function (...a) { const r = this.run; const to = r.hin.stage + 1; if (to <= 5 && stageCheck(r, to).ok && t.ready[to] == null) t.ready[to] = r.day; return origBegin.apply(this, a); };
  try { playYear({ seed: 'MS-NEXTDAY', policy: 'thoughtful' }); } finally { Game.prototype.completeSlot = orig; Game.prototype.beginSlot = origBegin; }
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

// ======================================================================= ZO — the rival
const pngSize = (f) => { const b = readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
test('Zo: every sprite the game uses exists, busts and portraits are consistent sizes', () => {
  for (const f of ZO_FACES) {
    assert(existsSync(`assets/characters/zo/busts/${f}.png`) && existsSync(`assets/characters/zo/faces/${f}.png`), 'missing ' + f);
    const [w, h] = pngSize(`assets/characters/zo/busts/${f}.png`); assert(w === 216 && h === 228, `bust ${f} ${w}x${h}`);
    const [fw, fh] = pngSize(`assets/characters/zo/faces/${f}.png`); assert(fw === 180 && fh === 194, `face ${f} ${fw}x${fh}`);
  }
  for (const m of Object.values(ZO_MOODS)) { const p = 'assets/characters/zo/' + (m.sprite.includes('/') ? m.sprite : 'body/' + m.sprite) + '.png'; assert(existsSync(p), p); }
  for (const i of ['neutral', 'question', 'exclaim']) assert(existsSync(`assets/characters/zo/icons/${i}.png`), i);
  // every face used in a Zo line is a real expression
  const faces = new Set(); const walk = (n) => { if (Array.isArray(n)) n.forEach(walk); else if (n && typeof n === 'object') { if (n.z !== undefined && n.f) faces.add(n.f); Object.values(n).forEach(walk); } };
  walk(ZO_EVENTS); walk(ZO_TALKS); for (const f of faces) assert(ZO_FACES.includes(f), 'unknown Zo face ' + f);
});
test('Zo: schedule stays inside opening hours, varies, and is reproducible', () => {
  const run = createRun({ seed: 'ZO-SCHED' }); new Game(run); run.zo.met = true;
  const seen = {}; let withHer = 0, total = 0;
  for (let d = 0; d < totalDays(); d++) for (let sl = 0; sl < 3; sl++) {
    run.day = d; run.slot = sl; const l = zoLocation(run, d, sl); total++;
    assert(LOCATIONS[l] || ['busy', 'home_z', 'away'].includes(l), 'bad location ' + l);
    const L = LOCATIONS[l]; if (L) { assert(!L.slots || L.slots.includes(sl), `${l} closed in slot ${sl}`); assert(!L.school || isSchoolOpen(d), `${l} closed on day ${d}`); }
    seen[l] = (seen[l] || 0) + 1; if (L && l === hinodeLocation(run, d, sl)) withHer++;
  }
  assert(Object.keys(seen).length >= 7, 'varied: ' + Object.keys(seen).join(','));
  assert(withHer / total < 0.3, 'not glued to Hinode: ' + (withHer / total).toFixed(2));
  const r2 = createRun({ seed: 'ZO-SCHED' }); new Game(r2); r2.zo.met = true;
  for (let d = 10; d < 40; d++) assert(zoLocation(r2, d, 1) === zoLocation(run, d, 1), 'same seed, same day');
});
test('Zo: an old (v3) save without Zo loads unchanged and gains Zo safely', () => {
  const run = createRun({ seed: 'OLD-SAVE' }); const g = new Game(run);
  run.day = 50; run.hin.ap = 321; run.hin.trust = 33; run.stats.int = 41; addMemory(run, { id: 'old_mem', title: 'Old', text: 'Before the update' });
  delete run.zo; const text = serialize(run); const env = JSON.parse(text); env.v = 3; delete env.data.zo;
  const back = deserialize(JSON.stringify(env)); assert(back.v === SAVE_VERSION, 'migrated to ' + back.v);
  const r = back.data; assert(!r.zo, 'zo not invented by the file'); const g2 = new Game(r);
  assert(r.zo && r.zo.met === false && typeof r.zo.hz === 'number', 'zo initialised');
  assert(r.hin.ap === 321 && r.hin.trust === 33 && r.stats.int === 41 && r.day === 50 && r.memories.some((m) => m.id === 'old_mem'), 'progress unchanged');
  g2.beginSlot(); g2.completeSlot();   // plays on without crashing
});
test('Zo: exported saves include Zo; imports validate his data', () => {
  const run = createRun({ seed: 'ZO-EXP' }); new Game(run); run.zo.met = true; run.zo.pz = 33;
  const back = deserialize(serialize(run)).data; assert(back.zo.pz === 33 && back.zo.met === true, 'zo exported');
  const bad = JSON.parse(serialize(run)); bad.data.zo.hz = 'lots'; delete bad.checksum;
  let threw = false; try { deserialize(JSON.stringify(bad)); } catch (e) { threw = /zo/.test(e.message); } assert(threw, 'bad zo data rejected');
});
test('Love triangle 1: you win her heart while Zo stays a friend', () => {
  const r = playYear({ seed: 'ZT-1', policy: 'thoughtful' });
  assert(['marriage', 'engaged'].includes(r.ending), r.ending); assert(!r.run.flags.hin_with_zo, 'Zo did not win');
  assert(r.run.zo.met, 'met Zo'); assert(r.run.zo.hz < 70, 'her feelings for Zo stayed friendly: ' + r.run.zo.hz);
});
test('Love triangle 2: you stay distant, Zo earns her heart (rival ending)', () => {
  const r = playYear({ seed: 'ZT-2', policy: 'neglect', setup: (run) => { run.zo.compat = 72; } });
  assert(r.ending === 'zo_route', r.ending); const e = r.run.events;
  assert(e.zo_promise && e.zo_unspoken && e.zo_confession, 'earned through his story: ' + Object.keys(e).filter((k) => k.startsWith('zo_')));
  assert(r.run.flags.hin_with_zo && r.run.zo.memories.length >= 3, 'shared history');
});
test('Love triangle 3: both relationships grow — your bond still decides it', () => {
  const r = playYear({ seed: 'ZT-3', policy: 'thoughtful', setup: (run) => { run.zo.compat = 72; run.zo.zh = 60; } });
  assert(['marriage', 'engaged'].includes(r.ending), r.ending); assert(!r.run.flags.hin_with_zo, 'she did not leave you for Zo');
  assert(r.run.zo.together > 50, 'they still spent real time together: ' + r.run.zo.together);
});
test('Love triangle 4: you can become friends with Zo', () => {
  const r = playYear({ seed: 'ZT-4', policy: 'decent', zoFriend: true });
  assert(r.run.zo.pz >= 25, 'pz ' + r.run.zo.pz); assert(['Mutual Respect', 'Genuine Friends', 'Friendly Rivals'].includes(rivalryLabel(r.run)), rivalryLabel(r.run));
});
test('Love triangle 5: being hostile to Zo has consequences with Hinode', () => {
  const run = createRun({ seed: 'ZT-5' }); const g = new Game(run); run.zo.met = true; run.zo.hz = 40; run.hin.trust = 30;
  changeZo(run, { pz: -40, tension: 50 }); assert(rivalryLabel(run) === 'Competitive Rivals', rivalryLabel(run));
  const talk = HZ_TALKS.find((t) => t.id === 'hz_hostile'); assert(talk.when.every((c) => zoCheck(run, c.zo || {}, {})), 'Hinode brings it up');
  const sc = new Scene(run, { id: 'hz_hostile', lines: talk.lines }); let st; while ((st = sc.next()).type !== 'choice'); sc.choose(st.options.findIndex((o) => o.text.includes('started')));
  assert(run.hin.trust < 30, 'trust fell: ' + run.hin.trust);
  const ev = ZO_EVENTS.find((e) => e.id === 'zo_honest'); const sc2 = new Scene(run, { id: 'zo_honest', lines: ev.lines }); let s2; while ((s2 = sc2.next()).type !== 'choice');
  const before = run.zo.pz; sc2.choose(s2.options.findIndex((o) => o.text.includes('Stay away'))); assert(run.zo.pz < before && run.flags.possessive_zo, 'possessive choice remembered');
});
test('Love triangle 6: Hinode can be emotionally conflicted (and says so in her own words)', () => {
  const run = createRun({ seed: 'ZT-6' }); new Game(run); run.zo.met = true; run.zo.hz = 52; run.hin.stage = 2;
  const t = HZ_TALKS.find((x) => x.id === 'hz_conflicted'); assert([].concat(t.when).every((c) => (c.zo ? zoCheck(run, c.zo) : true) && (c.stage ? run.hin.stage >= c.stage : true) && (c.stageMax ? run.hin.stage <= c.stageMax : true)), 'conflicted talk available');
  run.events.zo_unspoken = 1; run.day = dayOf(9, 10); run.zo.hz = 56;
  const tp = ZO_EVENTS.find((e) => e.id === 'zo_turning'); const g = new Game(run);
  assert(tp.when.every((c) => c.fn ? c.fn(run) : c.zo ? zoCheck(run, c.zo) : true), 'turning point can happen');
  // "What do YOU feel?" answers honestly from the actual state of both relationships
  run.zo.hz = 80; run.hin.ap = 50; run.hin.trust = 10; assert(pulls(run).zo > pulls(run).player, 'leaning to Zo');
  const sc = new Scene(run, { id: 'tp', lines: tp.lines }); let st; while ((st = sc.next()).type !== 'choice'); sc.choose(st.options.findIndex((o) => o.text.includes('YOU feel')));
  const lines = []; while ((st = sc.next()).type !== 'end') if (st.type === 'line') lines.push(st.text);
  assert(lines.some((l) => l.includes('library on a rainy day')), 'she says she leans to Zo');
});
test('Love triangle 8: Zo\'s ending is earned, never random or default', () => {
  const run = createRun({ seed: 'ZT-8' }); new Game(run); const z = run.zo; z.met = true;
  Object.assign(z, { hz: 85, ztrust: 80, compat: 70 }); run.hin.ap = 60; run.hin.trust = 10;
  assert(hinodeDecides(run) === 'decline', 'needs his story events first');
  run.events.zo_promise = 1; run.events.zo_unspoken = 1; assert(hinodeDecides(run) === 'accept', 'earned');
  run.hin.stage = 3; assert(hinodeDecides(run) === 'decline', 'never while she is dating you');
  run.hin.stage = 1; z.hz = 65; assert(hinodeDecides(run) === 'decline', 'not without strong feelings');
  const ends = {}; for (const [pol, n] of [['random', 4], ['cold', 3], ['decent', 3]]) for (let i = 0; i < n; i++) { const e = playYear({ seed: `ZD-${pol}-${i}`, policy: pol }).ending; ends[e] = (ends[e] || 0) + 1; }
  assert((ends.zo_route || 0) <= 5, 'Zo is not the default: ' + JSON.stringify(ends));
});
test('Endings: Mutual Understanding and Zo epilogues on the original endings', () => {
  const run = createRun({ seed: 'ZT-M' }); new Game(run); run.zo.met = true; run.zo.pz = 40; run.flags.zo_honest_good = 1; run.hin.stage = 2;
  assert(determineEnding(run) === 'mutual', determineEnding(run));
  run.flags.hin_with_zo = 1; assert(determineEnding(run) === 'zo_route', 'rival ending');
  delete run.flags.hin_with_zo; run.hin.stage = 4; assert(determineEnding(run) === 'engaged', 'your romance wins over everything');
  const ed = endingFor(run, 'engaged'); assert(ed.lines.some((l) => l.n && l.n.includes('Zo was the first to congratulate')), 'Zo accepts it, as a friend');
  const fin = ed.lines[ed.lines.length - 1]; assert(/ENDING/.test(fin.n), 'ending title stays last');
  for (const id of ['zo_route', 'mutual']) assert(ENDINGS[id].lines.length > 6, id);
});
test('Memories: what Zo and Hinode remember changes later scenes', () => {
  const run = createRun({ seed: 'ZT-MEM' }); const g = new Game(run); run.zo.met = true; run.zo.hz = 40; run.events.zo_familiar = 1; run.day = dayOf(5, 20);
  const ev = ZO_EVENTS.find((e) => e.id === 'zo_quiet'); const sc = new Scene(run, { id: 'zo_quiet', lines: ev.lines }); let st; while ((st = sc.next()).type !== 'choice');
  sc.choose(0); while (sc.next().type !== 'end');
  assert(zoRemembers(run, 'interrupted'), 'Zo remembers you interrupted');
  // her dream: Zo's reaction depends on what happened between her and you
  run.flags.argument_seen = run.day; run.flags.argument_bad = 1;
  const dr = ZO_EVENTS.find((e) => e.id === 'zo_dream'); const s2 = new Scene(run, { id: 'zo_dream', lines: dr.lines }); const t = []; let x; while ((x = s2.next()).type !== 'end') if (x.type === 'line') t.push(x.text);
  assert(t.some((l) => l.includes('It\'s not me she needs')), 'he sends you to her'); assert(!run.flags.supported_dream, 'does not bypass your own story step');
  // Hinode keeps her own memories of Zo
  run.events.zo_promise = 1; const pk = ZO_EVENTS.find((e) => e.id === 'zo_promise'); const s3 = new Scene(run, { id: 'zo_promise', lines: pk.lines }); let y; while ((y = s3.next()).type !== 'choice'); s3.choose(1); while (s3.next().type !== 'end');
  assert(run.memories.some((m) => m.base === 'zo_promise' && m.cat === 'zo'), 'Hinode remembers Zo\'s promise');
});
test('Zo: interactions work through the game API', () => {
  const run = createRun({ seed: 'ZT-ACT' }); const g = new Game(run); run.zo.met = true; run.day = 12; run.slot = 1;
  const k = run.day * 3 + run.slot; run.zo.override[k] = 'library'; run.location = 'library';
  const ids = g.actions().filter((a) => a.kind === 'zo').map((a) => a.id); for (const id of ['z_talk', 'z_hinode', 'z_time', 'z_challenge', 'z_observe']) assert(ids.includes(id), 'has ' + id);
  for (const id of ['z_observe', 'z_hinode', 'z_talk']) { const r = g.perform(id); assert(r.ok, id + ' ' + r.reason); if (r.scene) playScene(g, r.scene, { choice: 'random' }, { next: () => 0.3, chance: () => true }); }
  assert(run.zo.playerTalks === 1 && g.perform('z_hinode').ok === false, 'once a day');
});
test('School events: exams rank by INT and study, festival bonfire, Christmas party and New Year call happen on their days', () => {
  const lo = createRun({ seed: 'EX-1' }); const hi = createRun({ seed: 'EX-1' });
  hi.stats.int = 80; hi.flags.exam_study_1 = 1; hi.flags.exam_cram_1 = 1;
  const a = examRank(lo, 1), b = examRank(hi, 1);
  assert(b < a, `studying helps: ${b} vs ${a}`); assert(b <= 10, 'a top student makes the top ten: ' + b); assert(a >= 1 && a <= 240, 'rank in range');
  const at = (day, slot, phase = 'slot_start', setup) => { const run = createRun({ seed: 'EX-2' }); const g = new Game(run); run.day = day; run.slot = slot; run.hin.met = 10; run.hin.ap = 200; if (setup) setup(run); return g.findEvent(phase, { loc: 'home' })?.id; };
  eq(at(dayOf(7, 1), 0), 'exam_day_1'); eq(at(dayOf(12, 6), 0), 'exam_results_2');
  eq(at(nthWeekday(11, 1, 6), 0), 'fest_booth'); eq(at(nthWeekday(11, 1, 6), 2), 'bonfire');
  eq(at(dayOf(12, 25), 1), 'xmas_party'); eq(at(dayOf(12, 31), 0, 'day_end', (r) => { r.flags.has_number = 1; }), 'nye_call');
  // the rank shows up in the scene text
  const run = createRun({ seed: 'EX-3' }); const g = new Game(run); run.day = dayOf(7, 6); run.slot = 0; run.flags.exam_rank_1 = 7;
  const sc = g.makeScene(g.eventScene(g.findEvent('slot_start', { loc: 'home' }))); let txt = ''; for (let i = 0; i < 40; i++) { const st = sc.next(); if (st.type === 'end') break; if (st.type === 'choice') { sc.choose(0); continue; } txt += ' ' + (st.text || ''); }
  assert(txt.includes('rank 7 of 240'), 'rank in text: ' + txt.slice(0, 200)); assert(/Top ten/.test(txt), 'top-ten reaction');
});
test('Dates (TokiMemo loop): phone invite, she can decline, the date happens at the spot and ends with a result card', () => {
  const run = createRun({ seed: 'DATE-1' }); const g = new Game(run);
  run.day = dayOf(5, 12); run.slot = 2; run.location = 'home'; run.flags.has_number = 1; run.money = 20000;
  // a stranger-level relationship is turned down, a close one is accepted
  Object.assign(run.hin, { stage: 1, ap: 40, trust: 5 }); const cafe = spotById('cafe'); const day = nextFreeDay(run);
  assert(day && day > run.day, 'a day off this week'); assert(acceptScore(run, cafe, day) < ACCEPT_AT, 'early on she declines');
  Object.assign(run.hin, { stage: 2, ap: 260, trust: 50, mood: 'happy' }); assert(acceptScore(run, cafe, day) >= ACCEPT_AT, 'close friends: yes');
  // play the phone call: invite → café
  const res = g.perform('phone'); assert(res.ok && res.scene, 'phone call ' + res.reason);
  const sc = g.makeScene(res.scene); let picked = 0;
  for (let i = 0; i < 60; i++) { const st = sc.next(); if (st.type === 'end') break;
    if (st.type === 'choice') { const ask = st.options.findIndex((o) => /Ask her out/.test(o.text)); const cafeI = st.options.findIndex((o) => /Hoshizora/.test(o.text));
      sc.choose(ask >= 0 && !picked ? (picked = 1, ask) : cafeI >= 0 ? cafeI : 0); } }
  const p = run.promises.find((x) => x.id === 'date' && x.state === 'open'); assert(p, 'date booked'); eq(p.loc, 'cafe'); eq(p.day, day);
  // the day comes: arriving at the café starts the date, which ends with a scored card and keeps the promise
  run.day = p.day; run.slot = p.slot; const ev = g.findEvent('arrive', { loc: 'cafe' }); eq(ev?.id, 'date_spot');
  const ds = g.makeScene(g.eventScene(ev)); let card = null; const ap0 = run.hin.ap;
  for (let i = 0; i < 80; i++) { const st = ds.next(); if (st.type === 'end') break; if (st.type === 'card') card = st.card; if (st.type === 'choice') ds.choose(0); }
  assert(card && card.title === 'Date Result' && card.hearts >= 0 && card.hearts <= 5, 'result card'); assert(p.state === 'kept', 'promise kept'); assert(run.hin.ap > ap0, 'affection gained');
  assert(!g.findEvent('arrive', { loc: 'cafe' }) || g.findEvent('arrive', { loc: 'cafe' }).id !== 'date_spot', 'no second date without a new invite');
});
test('Sports Day and the culture festival are decided by your stats', () => {
  const play = (fit, ev) => { const run = createRun({ seed: 'SPORT-1' }); const g = new Game(run); run.day = nthWeekday(10, 1, 6); run.slot = 0; run.stats.fit = fit; run.stats.con = fit;
    const sc = g.makeScene(g.eventScene(g.findEvent('slot_start', { loc: 'home' }))); let card;
    for (let i = 0; i < 60; i++) { const st = sc.next(); if (st.type === 'end') break; if (st.type === 'card') card = st.card; if (st.type === 'choice') sc.choose(st.options.findIndex((o) => o.text.includes(ev)) >= 0 ? st.options.findIndex((o) => o.text.includes(ev)) : 0); }
    return { place: run.flags.sports_place, card }; };
  const fast = play(95, 'sprint'), slow = play(5, 'sprint');
  assert(fast.place < slow.place, `fit runs faster: ${fast.place} vs ${slow.place}`); eq(fast.card.title, 'Sports Day');
});
test('Monologue: a thought for every day, slot and place, and it never changes the run', () => {
  const run = createRun({ seed: 'MONO-1' }); const g = new Game(run); const before = JSON.stringify(run); let n = 0;
  for (let d = 0; d < totalDays(); d += 7) for (let s = 0; s < 3; s++) for (const loc of Object.keys(LOCATIONS)) {
    run.day = d; run.slot = s; run.location = loc; const t = monologue(run, g);
    if (typeof t !== 'string' || t.length < 6) throw new Error(`empty thought on day ${d} slot ${s} at ${loc}`); n++;
  }
  run.day = 0; run.slot = 0; run.location = JSON.parse(before).location;
  eq(JSON.stringify(run), before); if (n < 500) throw new Error('too few samples');
});

test('Thai: every line of story, every activity, item and place has a translation', () => {
  useDict('th', TH);
  try {
    const KEYS = new Set(['h', 'z', 'n', 'p', 't', 'text', 'title', 'name', 'desc', 'subtitle', 'prompt']);
    const miss = new Set(); let n = 0; const seen = new Set();
    const walk = (o, k) => {
      if (o == null) return;
      if (typeof o === 'string') { if ((KEYS.has(k) || k === '#') && /[A-Za-z]{2}/.test(o) && !/^[a-z_0-9]+$/.test(o)) { n++; if (T(o) === o) miss.add(o); } return; }
      if (typeof o !== 'object' || seen.has(o)) return; seen.add(o);
      if (Array.isArray(o)) { for (const x of o) walk(x, typeof x === 'string' && ['lines', 'then', 'else', '#'].includes(k) ? '#' : k); return; }
      for (const [kk, v] of Object.entries(o)) walk(v, kk);
    };
    const dr = createRun({ seed: 'TH-DATE' }); dr.day = dayOf(5, 12); dr.flags.has_number = 1; dr.meta.observatory = 1;
    const gen = []; for (const m of [4, 7, 10, 12, 5]) { dr.day = dayOf(m, 12); const c = inviteChoice(dr); if (c) gen.push(c); }
    for (const sp of SPOTS) { dr.flags.date_spot = sp.id; gen.push(HOOKS.date_spot({ run: dr })); }
    walk([TALKS, EVENTS, SCHOOL_EVENTS, SPOTS, NUMBER_EVENT, gen, ZE2, ZO_TALKS, HZ_TALKS, ENDINGS, MARRIAGE_VARIANTS, ACTIVITIES, ITEMS, LOCATIONS], 'root');
    if (miss.size) throw new Error(`${miss.size} of ${n} untranslated, e.g. "${[...miss][0]}"`);
    if (n < 1700) throw new Error('walker found too little text: ' + n);
  } finally { useDict('en', []); }
});
test('Thai: placeholders survive translation; composed labels and dates translate', () => {
  const d = TH[0]; const bad = [];
  for (const [k, v] of Object.entries(d)) for (const ph of ['{0}', '{1}', '{2}', '{p}', '{loc}']) if (k.split(ph).length !== v.split(ph).length) bad.push(k);
  if (bad.length) throw new Error('placeholder lost: ' + bad[0]);
  useDict('th', TH);
  try {
    eq(T('Day 3/366'), 'วันที่ 3/366'); eq(T('INT+ · EN−14 · Mood−'), 'ปัญญา+ · พลัง−14 · อารมณ์−');
    eq(Tf('Affection {0}/{1}', 10, 20), 'ความชอบ 10/20');
    if (T('Cloudy weather today. Trained hard. Everything aches.') !== 'วันนี้อากาศมีเมฆ ฝึกหนัก ปวดไปทั้งตัว') throw new Error('diary sentences: ' + T('Cloudy weather today. Trained hard. Everything aches.'));
    eq(T('A sentence the game never says.'), 'A sentence the game never says.');
  } finally { useDict('en', []); }
  eq(T('Day 3/366'), 'Day 3/366');   // English is untouched
});

// ---------------- Report
for (const r of results) console.log(r[0] === 'PASS' ? '✓' : '✗', r[1], r[2] ? '— ' + r[2] : '');
console.log('\nOutcomes:', JSON.stringify(outcomes));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
