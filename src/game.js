// Game controller. Pure logic (no DOM). The UI and the automated tests both drive this API.
import { h5Expr } from './vn.js';
import { BAL, STATS, STAT_NAMES, PREFS, SLOT_LABELS, MOODS, STAGE_REQ } from './config.js';
import { streamFor } from './rng.js';
import { dateOf, season, isSchoolDay, isSchoolOpen, totalDays, fmtDate, holidays, breakName, dayOf } from './calendar.js';
import { weatherFor, isWet } from './weather.js';
import { hinodeLocation, scheduleKey, knownHint } from './schedule.js';
import { rollMood, overnight, setMood } from './mood.js';
import { gainAP, gainTrust, stageCheck, FLAG_HINTS } from './affection.js';
import { addMemory, checkPromises, learnPref, recallable, hasMemory } from './memory.js';
import { gainStat, repetitionMult, clampResources } from './stats.js';
import { Scene, check, HOOKS, applyFx } from './dialogue.js';
import { effStat } from './state.js';
import { ACTIVITIES, ACT_BY_ID } from './data/activities.js';
import { LOCATIONS } from './data/locations.js';
import { ITEMS, GIFT_AP, GIFT_TRUST } from './data/items.js';
import { TALKS, OPENERS } from './content/talks.js';
import { EVENTS, ENCOUNTERS } from './content/events.js';
import { ENDINGS, determineEnding, endingFor, topStat, MARRIAGE_VARIANTS } from './content/endings.js';
import { dailyOpportunities, OPPORTUNITIES } from './roguelite.js';
import { writeDiary } from './diary.js';
import { SCHOOL_EVENTS } from './content/school_events.js';
import { inviteChoice, DATE_EVENT, NUMBER_EVENT } from './content/dates.js';
import { ZO_EVENTS, ZO_TALKS, HZ_TALKS } from './content/zo_events.js';
import { ensureZo, zoLocation, zoAt, zoSlotTick, zoDayEnd, changeZo, zoMemory, ZO_MOODS, zoImpression, zoStatus, rivalryLabel } from './zo.js';

const ALL_EVENTS = [...EVENTS, ...SCHOOL_EVENTS, DATE_EVENT, NUMBER_EVENT, ...ZO_EVENTS];
const ALL_TALKS = [...TALKS, ...HZ_TALKS];

const SHORT_SLOT = ['Morning', 'Afternoon', 'After School'];
const SCHOOL_LOCS = new Set(['classroom', 'library', 'rooftop', 'schoolyard', 'clubroom', 'entrance', 'cafeteria', 'music', 'gym', 'infirmary']);
const H = (h, f, e) => ({ h, f, e });
const N = (n) => ({ n });

const N2 = (text) => ({ n: text });

export class Game {
  constructor(run) {
    this.run = run;
    ensureZo(run);                      // older saves get Zo's data on first load
    if (run.todayOpps === undefined) this.startDayInit();
  }
  get day() { return this.run.day; }
  get slot() { return this.run.slot; }
  weather(day = this.run.day) { return weatherFor(this.run, day); }
  hinodeAt(day = this.run.day, slot = this.run.slot) { return hinodeLocation(this.run, day, slot); }
  hinodeHere() { return this.hinodeAt() === this.run.location; }
  schoolDay(day = this.run.day) { return isSchoolDay(day) && !this.run.flags['noschool_' + day]; }
  // School buildings are open Mon–Sat (clubs, self-study); lessons only on term weekdays.
  schoolOpen(day = this.run.day) { return isSchoolOpen(day) && !this.run.flags['noschool_' + day]; }
  isFreeTime() { return !this.schoolDay() || this.run.slot === 2; }
  totalDays() { return totalDays(); }

  // ---------------------------------------------------------------- day/slot lifecycle
  startDayInit() {
    const run = this.run;
    run.todayOpps = dailyOpportunities(run, run.day);
    const hint = run.todayOpps.includes('hint');
    run.oppHintLoc = null;
    if (hint) {
      for (const s of [1, 2]) { const l = hinodeLocation(run, run.day, s); if (LOCATIONS[l]) { run.oppHintLoc = { loc: l, slot: s }; break; } }
      if (!run.oppHintLoc) run.todayOpps = run.todayOpps.filter((o) => o !== 'hint');
    }
    // hidden snow day
    if (run.day === run.world.hidden.snowDay) { run.weatherOverride[run.day] = 'snow'; run.flags['noschool_' + run.day] = true; }
    run.dayLog = [];
    this.scheduleMilestone();
    run.hin.metToday = 0; run.hin.giftsToday = 0; run.hin.interludeToday = false;
  }

  opportunities() {
    return (this.run.todayOpps || []).map((id) => {
      const o = OPPORTUNITIES.find((x) => x.id === id);
      let text = o.text;
      if (id === 'hint' && this.run.oppHintLoc) text = text.replace('{loc}', LOCATIONS[this.run.oppHintLoc.loc].name + (this.run.oppHintLoc.slot === 2 ? ' this evening' : ' this afternoon'));
      return { id, text, loc: id === 'hint' ? this.run.oppHintLoc?.loc : o.loc };
    });
  }
  hasOpp(id) { return (this.run.todayOpps || []).includes(id); }

  // Called at the start of every slot. Returns a scene descriptor or null.
  beginSlot() {
    const run = this.run;
    if (run.finished) return null;
    rollMood(run, run.day, run.slot);
    run._refund = false;
    // Morning: you always start at home
    if (run.slot === 0) run.location = 'home';
    const ev = this.findEvent('slot_start', {});
    if (ev) return this.eventScene(ev);
    const ms = this.dueMilestone();
    if (ms) return ms;
    return null;
  }

  // ---------------------------------------------------------------- relationship milestones
  // As soon as every requirement for the next stage is met, the stage's story scene is booked for the
  // very next day — the player never has to wait around or hunt for the right moment.
  milestoneSlot(day = this.run.day) { return isSchoolDay(day) && !this.run.flags['noschool_' + day] ? 2 : 1; }
  scheduleMilestone() {
    const run = this.run, h = run.hin; const to = h.stage + 1;
    const due = run.flags.ms_due;
    if (due && due.stage !== to) delete run.flags.ms_due;            // stage moved on some other way
    if (run.flags.ms_due || to > 5) return;
    const chk = stageCheck(run, to);
    if (!chk.ok) {
      // Only a story step is missing (e.g. "Stand by her when her dream is tested")? Book that scene for tomorrow.
      const step = this.storyStepFor(to, chk.missing);
      if (step) { run.flags.ms_due = { stage: to, day: run.day + 1, story: step }; run.dayLog.push({ k: 'ms_ready', stage: to, story: step }); }
      return;
    }
    if (to === 3 && run.day - h.confessFailDay < 1) return;           // turned down yesterday: one day to breathe
    run.flags.ms_due = { stage: to, day: run.day + 1 };
    run.dayLog.push({ k: 'ms_ready', stage: to });
    if (to === 2) run.weatherOverride[run.day + 1] = 'rain';           // the umbrella scene needs rain after school
  }
  /** Story scenes that grant a stage requirement, keyed by the requirement flag. */
  storyStepFor(to, missing) {
    const run = this.run;
    const STEPS = { supported_dream: 'arc_argument', met_family: 'meet_family' };
    const flags = (STAGE_REQ[to].flags || []).filter((f) => !run.flags[f]);
    if (!flags.length) return null;
    const hints = flags.map((f) => FLAG_HINTS[f] || f);
    if (missing.some((m) => !hints.includes(m) && !/ring\?\)$/.test(m))) return null;   // something else still to do (a ring is bought, not waited for)
    for (const f of flags) {
      const id = STEPS[f]; if (!id) continue;
      if (id === 'arc_argument' && (run.flags.argument_seen || run.events.arc_argument)) {
        // it went badly: book the make-up talk instead (retry every few days until it is mended)
        if (f === 'supported_dream' && run.flags.argument_bad && !run.flags.argument_mended && run.day - (run.flags.mend_try ?? -99) >= 3) return 'cb_argument';
        continue;
      }
      if (id === 'meet_family' && run.day - (run.flags.family_fail || -99) < 7) continue;
      return id;
    }
    return null;
  }
  milestoneDue() { const d = this.run.flags.ms_due; return d && d.stage === this.run.hin.stage + 1 && this.run.day >= d.day ? d : null; }
  dueMilestone() {
    const run = this.run; const d = this.milestoneDue();
    if (!d || (d.stage === 2 && !d.story)) return null;                // stage 2 runs through its own rainy-evening event
    if (run.slot < this.milestoneSlot()) return null;
    const id = d.story || { 3: 'ms_confession', 4: 'ms_promise', 5: 'ms_wedding_vow' }[d.stage];
    const talk = !EVENTS.some((e) => e.id === id) && TALKS.find((t) => t.id === id);
    const ev = talk ? { ...talk, phase: 'hangout' } : EVENTS.find((e) => e.id === id); if (!ev) return null;
    if (talk) run.flags.mend_try = run.day;
    if (!d.story && ['annoyed', 'sad', 'jealous'].includes(run.hin.mood)) setMood(run, 'romantic');   // she has been looking forward to this
    const place = ev.bg || [].concat(ev.loc || [])[0] || (LOCATIONS[hinodeLocation(run, run.day, run.slot)] ? hinodeLocation(run, run.day, run.slot) : 'riverside');
    if (!check(run, ev.when, { loc: place })) return null;
    run.location = LOCATIONS[place] ? place : run.location;
    const sc = this.eventScene(ev);
    const invite = id === 'arc_argument' ? null      // this scene opens with its own phone call
      : id === 'cb_argument' ? `Your phone buzzes. Hinode: "Can we talk? Not by text. I'm at ${LOCATIONS[place]?.name || 'the river'}."`
      : id === 'meet_family' ? `Your phone buzzes. Hinode: "Um. Dad wants to meet you. Today. At the shop. I'm so sorry. Please come?"`
      : `Your phone buzzes. Hinode: "Are you free right now? Meet me at ${LOCATIONS[place]?.name || 'the usual place'}... there's something I want to say. ♡"`;
    sc.script.lines.unshift({ show: null }, ...(invite ? [N2(invite)] : []));
    sc.meta.bg = sc.meta.bg || place;
    return sc;
  }

  // ---------------------------------------------------------------- events
  eventDay(ev) { return typeof ev.day === 'function' ? ev.day(this.run) : ev.day; }
  findEvent(phase, ctx) {
    const run = this.run;
    const list = ALL_EVENTS.filter((e) => e.phase === phase).sort((a, b) => (b.prio || 0) - (a.prio || 0));
    for (const ev of list) {
      if (ev.once !== false && run.events[ev.id]) continue;
      if (ev.day !== undefined) {
        const d = this.eventDay(ev);
        if (d == null) continue;
        if (ev.fallbackUntil) { if (run.day < d || run.day > ev.fallbackUntil) continue; } else if (run.day !== d) continue;
      }
      if (ev.slot !== undefined && phase !== 'day_end' && ![].concat(ev.slot).includes(run.slot)) continue;
      if (ev.loc && ![].concat(ev.loc).includes(ctx.loc ?? run.location)) continue;
      if (ev.act && ![].concat(ev.act).includes(ctx.act)) continue;
      if (!check(run, ev.when, { loc: ctx.loc ?? run.location })) continue;
      return ev;
    }
    return null;
  }
  eventScene(ev) {
    const lines = ev.lines.slice();
    return { script: { id: ev.id, lines }, meta: { type: 'event', id: ev.id, phase: ev.phase, consume: ev.interlude ? false : ev.phase !== 'after_action' && ev.phase !== 'day_end', bg: ev.bg, music: ev.music } };
  }
  makeScene(desc) { return new Scene(this.run, desc.script, { ctx: { loc: this.run.location } }); }

  // after the UI finishes a scene. Returns {consumed}
  sceneDone(meta) {
    const run = this.run;
    if (meta.type === 'event') run.events[meta.id] = run.day + 1;
    if (meta.type === 'event' && (/^ms_(umbrella|confession|promise|wedding_vow)$/.test(meta.id) || meta.id === run.flags.ms_due?.story)) delete run.flags.ms_due;
    let consumed = !!meta.consume;
    if (run._refund) { consumed = false; run._refund = false; }
    if (meta.phase === 'arrive' && consumed) run.dayLog.push({ k: 'act', tag: 'event' });
    return { consumed, ending: run.pendingEnding || null };
  }

  // ---------------------------------------------------------------- locations
  locationOpen(id) {
    const run = this.run; const L = LOCATIONS[id];
    if (!L) return { open: false, reason: 'Unknown' };
    const { dow } = dateOf(run.day);
    if (L.unlock === 'observatory' && !(run.meta.observatory || run.world.chains.includes('observatory'))) return { open: false, reason: 'Undiscovered', hidden: true };
    if (L.eventOnly) {
      if (id === 'festival') {
        const fest = run.day === run.world.festivalDay && run.slot === 2;
        const autumn = run.world.autumnFest && run.day === run.world.autumnFest && run.slot === 2;
        if (!fest && !autumn) return { open: false, reason: 'Only during festivals', hidden: true };
        return { open: true };
      }
      return { open: false, reason: 'Event only', hidden: true };
    }
    if (L.school && !this.schoolOpen()) return { open: false, reason: 'Closed (Sundays & holidays)' };
    if (L.slots && !L.slots.includes(run.slot)) return { open: false, reason: `Open: ${L.slots.map((s) => SHORT_SLOT[s]).join(', ')}` };
    if (L.closedDow && L.closedDow.includes(dow)) return { open: false, reason: 'Closed on Wednesdays' };
    if (run.day === dayOf(1, 1) && ['cafe', 'bookstore', 'arcade', 'wagashi', 'shotengai'].includes(id)) return { open: false, reason: 'Closed for New Year' };
    return { open: true };
  }
  locations() {
    const run = this.run;
    const hint = knownHint(run, run.day, run.slot);
    return Object.entries(LOCATIONS).map(([id, L]) => {
      const st = this.locationOpen(id);
      return { id, ...L, ...st, here: run.location === id, hinodeHint: (hint && hint.loc === id) ? (hint.sure ? 'sure' : 'maybe') : (run.oppHintLoc && run.oppHintLoc.loc === id && run.oppHintLoc.slot === run.slot ? 'hint' : null),
        zo: ensureZo(run).met && zoLocation(run) === id, opp: this.opportunities().some((o) => o.loc === id && o.id !== 'hint'), truancy: this.schoolDay() && run.slot < 2 && !SCHOOL_LOCS.has(id) && id !== 'home' };
    }).filter((l) => !l.hidden);
  }
  travel(id) {
    const run = this.run;
    const st = this.locationOpen(id); if (!st.open) return { ok: false, reason: st.reason };
    run.location = id;
    // a promised lunch meeting is kept by showing up
    const lunch = run.promises.find((p) => p.state === 'open' && p.loc && p.day === run.day && p.slot === run.slot && p.loc === id);
    if (lunch) { applyFx(run, { keep: lunch.id, ap: 6 }); run.dayLog.push({ k: 'met', mood: run.hin.mood }); }
    // arrival events
    const ev = this.findEvent('arrive', { loc: id });
    if (ev) return { ok: true, scene: this.eventScene(ev) };
    // Hinode sometimes takes the initiative: unprompted teasing (doesn't use your slot)
    if (this.hinodeHere() && !run.hin.interludeToday) {
      const r = streamFor(run.seed, 'interlude', run.day, run.slot);
      if (r.chance(0.35)) {
        run.hin.interludeToday = true;
        return { ok: true, scene: { script: { id: 'interlude', lines: this.interludeLines(r) }, meta: { type: 'interlude', consume: false } } };
      }
    }
    return { ok: true };
  }
  interludeLines(r) {
    const h = this.run.hin;
    const op = r.pick(OPENERS[Math.min(4, h.stage)]);
    const extra = {
      teasing: ['Did you dress yourself in the dark today? Ehehe~', 'You look like you\'re plotting something. Spill it.'],
      playful: ['Tag! You\'re it! — Just kidding. Or am I?', 'Bet you can\'t guess what I had for breakfast. ...Wrong! Cake!'],
      happy: ['Today\'s a good day. I can feel it.', 'Look, look! The sky\'s so blue!'],
      excited: ['I have SO much to tell you!', 'Guess what guess what guess what!'],
      tired: ['*yawn* ...Hi.', 'If I fall asleep standing up, catch me.'],
      sad: ['...Hey.', 'Oh. Hi, {jr}.'],
      annoyed: ['Not now, okay?', 'Hmph.'],
      shy: ['Oh! Um. Hi. I wasn\'t looking at you.', 'F-fancy meeting you here...'],
      embarrassed: ['D-don\'t look at me like that!', 'Forget whatever you just saw!'],
      curious: ['Ooh, what are you up to?', 'Hey, what\'s that you\'ve got?'],
      romantic: ['There you are. I was hoping I\'d run into you.', 'Come here a sec. ...Okay, that\'s all. I just wanted you closer.'],
      jealous: ['Oh, it\'s you. Done chatting with everyone else?', 'Hmph. Hi.'],
    }[h.mood] || ['Hey.'];
    return [{ show: 'stand_happy' }, H(op, 'neutral'), H(r.pick(extra)), { show: null }, { fx: { ap: 2 } }];
  }

  // ---------------------------------------------------------------- actions
  actions(locId = this.run.location) {
    const run = this.run;
    const out = [];
    const here = this.hinodeAt() === locId;
    if (here && LOCATIONS[locId]) {
      out.push({ id: 'h_talk', name: 'Spend Time with Hinode', desc: 'Talk, tease, listen. Get to know her.', kind: 'hinode', energy: 6, enabled: run.energy >= 6, reason: run.energy < 6 ? 'Too tired' : '' });
      const gifts = this.giftable();
      out.push({ id: 'h_gift', name: 'Give a Gift', desc: gifts.length ? `${gifts.length} giftable item(s)` : 'You have nothing to give.', kind: 'hinode', noSlot: true, enabled: gifts.length > 0 && run.hin.giftsToday < BAL.giftDailyLimit, reason: !gifts.length ? 'No gifts' : run.hin.giftsToday >= BAL.giftDailyLimit ? 'Already gave a gift today' : '' });
      if (run.hin.stage >= 3) out.push({ id: 'h_date', name: 'Ask Her on a Date', desc: 'Plan something special together.', kind: 'hinode', energy: 12, enabled: run.energy >= 12 && run.money >= 800, reason: run.energy < 12 ? 'Too tired' : run.money < 800 ? 'Need at least ¥800' : '' });
    }
    if (locId === run.location && zoAt(run, locId)) out.push(...this.zoActions(locId));
    for (const a of ACTIVITIES) {
      if (a.loc !== locId) continue;
      const st = this.activityAvailable(a);
      if (st.hidden) continue;
      out.push({ ...a, kind: a.special === 'shop' ? 'shop' : 'activity', enabled: st.ok, reason: st.reason, preview: this.preview(a) });
    }
    return out;
  }
  activityAvailable(a) {
    const run = this.run; const req = a.req || {};
    if (a.classDay && !this.schoolDay()) return { ok: false, hidden: true };
    if (a.noClass && this.schoolDay() && run.slot < 2) return { ok: false, hidden: true };
    if (req.stageMin && run.hin.stage < req.stageMin) return { ok: false, hidden: true };
    if (req.flag && !run.flags[req.flag]) return { ok: false, hidden: true };
    if (req.season && season(run.day) !== req.season) return { ok: false, hidden: true };
    if (a.slots && !a.slots.includes(run.slot)) return { ok: false, reason: `Only ${a.slots.map((s) => SHORT_SLOT[s]).join('/')}` };
    if (req.item && !run.inventory[req.item]) return { ok: false, reason: `Needs ${ITEMS[req.item].name}` };
    if (req.free && this.schoolDay() && run.slot < 2) return { ok: false, reason: 'Not on school hours' };
    if (req.stats) for (const [k, v] of Object.entries(req.stats)) if (effStat(run, k) < v) return { ok: false, reason: `Needs ${k.toUpperCase()} ${v}` };
    if (a.id === 'phone' && !run.flags.has_number) return { ok: false, reason: 'You don\'t have her number' };
    if (a.cooldown && run.cooldowns[a.id] && run.day - run.cooldowns[a.id] < a.cooldown) return { ok: false, reason: `Again in ${a.cooldown - (run.day - run.cooldowns[a.id])} day(s)` };
    const cost = this.energyCost(a);
    if (cost > 0 && run.energy < cost) return { ok: false, reason: 'Too tired' };
    const money = this.moneyDelta(a);
    if (money < 0 && run.money < -money) return { ok: false, reason: 'Not enough money' };
    return { ok: true };
  }
  energyCost(a) {
    let e = a.energy || 0;
    if (e > 0 && this.run.world.traits.includes('heatwave') && season(this.run.day) === 'summer' && ['exercise', 'job'].includes(a.tag)) e = Math.round(e * 1.2);
    return e;
  }
  moneyDelta(a) {
    let m = a.money || 0; const run = this.run;
    if (m > 0 && a.tag === 'job') { if (run.world.traits.includes('generous')) m = Math.round(m * 1.25); if (a.id === 'job_cafe' && this.hasOpp('double')) m *= 2; }
    if (m < 0 && run.world.traits.includes('bargain')) m = Math.round(m * 0.8);
    if (a.id === 'rhythm' && this.hasOpp('arcade') && run.slot === 2) m = 0;
    return m;
  }
  oppMult(a, k) {
    if (a.loc === 'library' && this.hasOpp('lecture') && (k === 'int')) return 1.5;
    if (a.loc === 'schoolyard' && this.hasOpp('gym') && k === 'fit') return 1.5;
    if (this.run.buffs.luck && this.run.buffs.luck >= this.run.day) return 1.2;
    return 1;
  }
  preview(a) {
    const parts = [];
    for (const [k, v] of Object.entries(a.stats || {})) parts.push(`${k.toUpperCase()}+`);
    const m = this.moneyDelta(a); if (m) parts.push((m > 0 ? '+¥' : '−¥') + Math.abs(m));
    const e = this.energyCost(a); if (e) parts.push(e > 0 ? `EN−${e}` : `EN+${-e}`);
    if (a.mood) parts.push(a.mood > 0 ? 'Mood+' : 'Mood−');
    if (a.rep) parts.push(a.rep > 0 ? 'Rep+' : 'Rep−');
    return parts.join(' · ');
  }

  // perform an action. Returns {ok, scene?, minigame?, summary, consumed}
  perform(id, opts = {}) {
    const run = this.run;
    if (id === 'h_talk') return this.doHangout();
    if (id === 'h_gift') return this.doGift(opts.item);
    if (id === 'h_date') return this.doDate();
    if (id.startsWith('z_')) return this.doZo(id);
    const a = ACT_BY_ID[id];
    if (!a || a.loc !== run.location) return { ok: false, reason: 'Not here' };
    const st = this.activityAvailable(a); if (!st.ok) return { ok: false, reason: st.reason };
    if (a.special === 'shop') return { ok: true, shop: true, consumed: false };
    if (a.minigame && !opts.minigameResult) return { ok: true, minigame: { game: a.minigame, act: id } };
    return this.resolveActivity(a, opts);
  }

  resolveActivity(a, opts = {}) {
    const run = this.run;
    const deltas = [];
    const r = streamFor(run.seed, 'act', run.day, run.slot, a.id);
    let mult = repetitionMult(run, a.id);
    const mg = opts.minigameResult;
    if (mg) { mult *= 0.6 + (mg.score / 100) * 0.8; run.lastMinigame = mg; }
    // truancy
    if (this.schoolDay() && run.slot < 2 && !SCHOOL_LOCS.has(a.loc)) {
      run.rep -= 3; deltas.push({ k: 'rep', v: -3 }); run.flags.truant = (run.flags.truant || 0) + 1;
    }
    for (const [k, v] of Object.entries(a.stats || {})) {
      const d = gainStat(run, k, v, mult * this.oppMult(a, k));
      if (d) deltas.push({ k, v: d });
      for (const t of [25, 50, 75]) if (run.stats[k] >= t && run.stats[k] - d < t) run.dayLog.push({ k: 'stat_milestone', name: STAT_NAMES[k] });
    }
    const e = this.energyCost(a); run.energy -= e; if (e) deltas.push({ k: 'energy', v: -e });
    let m = this.moneyDelta(a); if (mg && a.tag === 'job') m = Math.round(m * (0.8 + mg.score / 250));
    if (m) { run.money += m; deltas.push({ k: 'money', v: m }); }
    let mood = a.mood || 0;
    if (a.id === 'cats' && this.hasOpp('catday')) mood *= 2;
    if (a.id === 'sunset' && this.hasOpp('clear')) mood = Math.round(mood * 1.5);
    if (run.energy < BAL.lowEnergyThreshold) mood -= 4;
    run.pmood += mood; if (mood) deltas.push({ k: 'mood', v: mood });
    if (a.rep) { run.rep += a.rep; deltas.push({ k: 'rep', v: a.rep }); }
    if (a.family) run.flags.shop_helped = (run.flags.shop_helped || 0) + 1;
    if (a.cooldown) run.cooldowns[a.id] = run.day;
    const lines = [];
    // specials
    if (a.special === 'explore') lines.push(...this.explore(r, deltas));
    if (a.special === 'crane') lines.push(...this.crane(r, deltas));
    if (a.special === 'omikuji') lines.push(...this.omikuji(r, deltas));
    if (a.special === 'locker') { const res = this.locker(r, deltas); lines.push(...res.lines); if (res.scene) { clampResources(run); run.cooldowns[a.id] = run.day; return { ok: true, consumed: false, summary: { title: a.name, lines: [], deltas }, scene: res.scene }; } }
    if (a.special === 'phone') return this.doPhone(deltas);
    if (mg) lines.unshift(mg.win === undefined ? `Score: ${mg.score}` : `Score: ${mg.score}`);
    clampResources(run);
    run.actHist.push({ day: run.day, slot: run.slot, id: a.id }); if (run.actHist.length > 30) run.actHist.shift();
    run.actCount[a.id] = (run.actCount[a.id] || 0) + 1;
    run.dayLog.push({ k: 'act', id: a.id, tag: a.tag });
    // follow-up scenes: chain events, encounters
    let scene = null;
    const ev = this.findEvent('after_action', { act: a.id });
    if (ev) scene = this.eventScene(ev);
    else scene = this.rollEncounter(a, r);
    return { ok: true, consumed: !a.noSlot, summary: { title: a.name, text: a.desc, lines, deltas }, scene };
  }

  rollEncounter(a, r) {
    const run = this.run;
    if (this.hinodeAt() === run.location) return null; // she's here anyway
    if (['away'].includes(this.hinodeAt())) return null;
    for (const e of ENCOUNTERS) {
      if (run.events['enc_day_' + run.day]) break;
      if (![].concat(e.loc).includes(run.location)) continue;
      if (e.slot !== undefined && ![].concat(e.slot).includes(run.slot)) continue;
      if (e.act && !e.act.includes(a.id)) continue;
      if (e.when && !check(run, e.when)) continue;
      const p = e.p * (run.world.traits.includes('busy') ? 0.6 : 1);
      if (r.chance(p)) {
        run.events['enc_day_' + run.day] = true;
        run.dayLog.push({ k: 'met', mood: run.hin.mood });
        return { script: { id: e.id, lines: e.lines }, meta: { type: 'encounter', id: e.id, consume: false } };
      }
    }
    return null;
  }

  explore(r, deltas) {
    const run = this.run;
    const roll = r.next();
    if (roll < 0.25) { const v = r.pick([300, 500, 1000]); run.money += v; deltas.push({ k: 'money', v }); return [`You found a ¥${v} coin purse by a vending machine. The owner never turned up.`]; }
    if (roll < 0.45) { const id = r.pick(['ramune', 'melon_pan', 'chocolate']); run.inventory[id] = (run.inventory[id] || 0) + 1; return [`A shopkeeper gave you a free ${ITEMS[id].name} for helping carry boxes.`]; }
    if (roll < 0.55) { run.inventory.film_roll = (run.inventory.film_roll || 0) + 1; return ['In a dusty junk shop you find an unopened roll of film. Hinode would love this.']; }
    if (roll < 0.7) { run.pmood += 6; return ['You discover a tiny alley with a mural of the town in the 1980s.']; }
    if (roll < 0.8 && !run.knownPrefs.food) { learnPref(run, 'food'); return ['The lady at Kurosaki-do waves at you. "My daughter can\'t stop eating our strawberry daifuku," she sighs.']; }
    gainStat(run, 'cha', 1); deltas.push({ k: 'cha', v: 1 });
    return ['You chat with an old man feeding pigeons. He has opinions about everything.'];
  }
  // Shoe locker surprises. From the Crush stage, Hinode sometimes leaves a note that sets up a meeting.
  locker(r, deltas) {
    const run = this.run; const h = run.hin;
    const lunchFree = this.schoolDay() && run.slot === 0;
    if (h.stage >= 2 && lunchFree && r.chance(0.45)) {
      const spot = r.pick(['rooftop', 'cafeteria', 'library']);
      run.hinOverride[run.day * 3 + 1] = spot;
      return { lines: [], scene: { script: { id: 'locker_note', lines: [
        N('Tucked inside your indoor shoes: a folded note with a doodle of a camera on it.'),
        N(`"${h.stage >= 3 ? 'Lunch together? ♡' : 'Lunch? If you want. Not a big deal.'} — ${LOCATIONS[spot].name}. Don\'t be late, {jr}. — H"`),
        { fx: { promise: { id: 'lunch_' + run.day, text: `Meet Hinode for lunch (${LOCATIONS[spot].name}, afternoon).`, day: run.day, slot: 1, loc: spot } } },
      ] }, meta: { type: 'locker', consume: false } } };
    }
    const roll = r.next();
    if (roll < 0.15) { run.inventory.melon_pan = (run.inventory.melon_pan || 0) + 1; return { lines: ['A melon pan in your locker with a sticky note: "for the hamster ♪". You have a suspicion.'] }; }
    if (roll < 0.25 && h.stage >= 2) { h.jealousy += 2; run.pmood += 6; deltas.push({ k: 'mood', v: 6 }); return { lines: ['A pink envelope from a secret admirer! ...Hinode, passing by, sees it in your hand and walks off very fast.'] }; }
    if (roll < 0.35) { run.pmood += 5; deltas.push({ k: 'mood', v: 5 }); return { lines: ['A love letter! ...Addressed to the person whose locker this used to be. Still, it\'s nice to imagine.'] }; }
    return { lines: ['Just your shoes. Slightly damp ones.'] };
  }
  crane(r, deltas) {
    const run = this.run;
    const p = 0.18 + effStat(run, 'con') / 400 + effStat(run, 'cre') / 500;
    if (r.chance(p)) { run.inventory.cat_plush = (run.inventory.cat_plush || 0) + 1; run.pmood += 8; return ['The claw wobbles... and drops the smug cat plushie into the chute! You won!']; }
    return ['The claw grips the plushie, lifts it... and drops it. Of course.'];
  }
  omikuji(r, deltas) {
    const run = this.run;
    const f = r.weighted({ 'Great Blessing': 1, 'Blessing': 3, 'Small Blessing': 4, 'Uncertain': 2, 'Curse': 1 });
    if (f.includes('Blessing')) { run.buffs.luck = run.day + (f === 'Great Blessing' ? 3 : 1); run.pmood += f === 'Great Blessing' ? 10 : 4; }
    if (f === 'Curse') { run.pmood -= 4; }
    const txt = { 'Great Blessing': 'Great Blessing! "Love: the person you seek is closer than you think."', 'Blessing': 'Blessing. "Study: effort will bear fruit."', 'Small Blessing': 'Small Blessing. "Wait patiently, the season will turn."', 'Uncertain': 'Uncertain. "Be honest with your heart."', 'Curse': 'Curse. You tie it to the rack to leave the bad luck behind.' }[f];
    return [`Fortune: ${txt}`];
  }

  // ---------------------------------------------------------------- Hinode interactions
  giftable() { return Object.keys(this.run.inventory).filter((id) => ITEMS[id] && ITEMS[id].gift && this.run.inventory[id] > 0); }

  hangoutBase() {
    const run = this.run;
    run.hin.prevGap = run.day - (run.hin.lastMetDay ?? -99);
    run.hin.met++; run.hin.metToday++; run.hin.lastMetDay = run.day;
    for (const p of run.promises) if (p.state === 'open' && p.loc === run.location && p.day === run.day && p.slot === run.slot) applyFx(run, { keep: p.id, ap: 4 });
    run.knownSchedule[scheduleKey(run.day, run.slot)] = run.location;
    run.energy -= 6;
    const mult = Math.pow(BAL.dailyTalkDiminish, run.hin.metToday - 1);
    gainAP(run, 5 * mult);
    run.dayLog.push({ k: 'met', mood: run.hin.mood, loc: run.location });
    run.dayLog.push({ k: 'act', tag: 'hinode' });
  }

  doHangout() {
    const run = this.run;
    if (!this.hinodeHere()) return { ok: false, reason: 'She isn\'t here' };
    this.hangoutBase();
    // milestone / story events first
    const ev = this.findEvent('hangout', { loc: run.location });
    if (ev) { const sc = this.eventScene(ev); sc.meta.consume = true; return { ok: true, consumed: true, scene: sc }; }
    const talk = this.pickTalk();
    run.hin.talkSeen[talk.id] = run.day + 1;
    const op = streamFor(run.seed, 'op', run.day, run.slot).pick(OPENERS[Math.min(4, run.hin.stage)]);
    const lines = [{ show: this.spriteForMood() }, H(op, null), ...talk.lines, { show: null }];
    return { ok: true, consumed: true, scene: { script: { id: 'talk_' + talk.id, lines }, meta: { type: 'talk', id: talk.id, consume: true } } };
  }

  // ---------------------------------------------------------------- Zo interactions
  zoActions(locId) {
    const run = this.run, z = ensureZo(run); const out = []; const en = run.energy;
    const study = ['library', 'classroom', 'bookstore', 'cafe'].includes(locId);
    const CH = { library: ['Quiz Duel', 'int'], schoolyard: ['Race to the Fence', 'fit'], music: ['Piano Duel', 'cre'], arcade: ['Rhythm Game Rematch', 'cre'], gym: ['Free Throws', 'fit'], rooftop: ['Shogi on the Bench', 'int'] };
    out.push({ id: 'z_talk', name: 'Talk with Zo', desc: `Get to know him. (${rivalryLabel(run)})`, kind: 'zo', energy: 4, enabled: en >= 4, reason: en < 4 ? 'Too tired' : '' });
    out.push({ id: 'z_hinode', name: 'Ask Zo about Hinode', desc: 'He notices things. Whether he shares them is another matter.', kind: 'zo', noSlot: true, enabled: run.cooldowns.z_hinode !== run.day, reason: run.cooldowns.z_hinode === run.day ? 'Already asked today' : '' });
    out.push({ id: 'z_time', name: study ? 'Study with Zo' : 'Spend Time with Zo', desc: study ? 'Quiet company. INT+ · Zo+' : 'Walk, talk, or just sit. CRE+ · Zo+', kind: 'zo', energy: 8, enabled: en >= 8, reason: en < 8 ? 'Too tired' : '' });
    if (CH[locId]) out.push({ id: 'z_challenge', name: `Challenge Zo: ${CH[locId][0]}`, desc: `${CH[locId][1].toUpperCase()} vs Zo. A little rivalry never hurt. Probably.`, kind: 'zo', energy: 8, enabled: en >= 8 && run.cooldowns.z_challenge !== run.day, reason: run.cooldowns.z_challenge === run.day ? 'Once a day' : en < 8 ? 'Too tired' : '', challenge: CH[locId] });
    out.push({ id: 'z_observe', name: 'Observe Zo', desc: 'Watch quietly for a moment. Free.', kind: 'zo', noSlot: true, enabled: z.lastObserve !== run.day * 3 + run.slot, reason: 'Already watched' });
    return out;
  }
  doZo(id) {
    const run = this.run, z = ensureZo(run);
    if (!zoAt(run, run.location)) return { ok: false, reason: 'Zo isn\'t here' };
    const act = this.zoActions(run.location).find((a) => a.id === id);
    if (!act) return { ok: false, reason: 'Not here' };
    if (!act.enabled) return { ok: false, reason: act.reason };
    const Z = (t, f, e) => ({ z: t, f, e });
    const mood = ZO_MOODS[z.mood] || ZO_MOODS.calm;
    if (act.energy) run.energy -= act.energy;
    if (id === 'z_observe') {
      z.lastObserve = run.day * 3 + run.slot;
      const lines = [`Zo seems: ${mood.name.toLowerCase()}.`];
      const imp = zoImpression(run); if (imp && this.hinodeHere()) lines.push(imp);
      else if (z.tension >= 35) lines.push('When he notices you, his shoulders go a little stiff.');
      else if (z.pz >= 25) lines.push('He notices you and lifts a hand. Barely. For Zo, that\'s a wave.');
      else lines.push(streamFor(run.seed, 'zobs', run.day, run.slot).pick(['He reads with one finger marking his place, like he expects to be interrupted.', 'He keeps glancing at the door, then pretending he wasn\'t.', 'The curl on top of his head moves when he frowns. It\'s frowning now.']));
      return { ok: true, consumed: false, summary: { title: 'Observe Zo', lines, deltas: [] } };
    }
    if (id === 'z_hinode') {
      run.cooldowns.z_hinode = run.day;
      let lines;
      const unknown = ['food', 'flower', 'hobby', 'stars', 'drink', 'movies'].filter((k) => !run.knownPrefs[k]);
      if (z.tension >= 35 && z.pz < 10) lines = [Z('...Ask her yourself.', 'irritated'), { fx: { zo: { pz: -1 } } }];
      else if (unknown.length && z.pz >= 5) {
        const k = streamFor(run.seed, 'zpref', run.day).pick(unknown);
        lines = [Z('...She\'d kill me for telling you. But fine.', 'awkward'), Z({ food: 'Strawberry daifuku. From her own shop. She pretends she\'s sick of them.', flower: 'Cosmos. She photographs them every autumn by the river.', hobby: 'Film. Not digital. She says digital has no soul.', stars: 'She goes stargazing when she can\'t sleep. Don\'t tell her I know.', drink: 'Ramune. She keeps the marbles in a jar.', movies: 'Terrible horror films. The worse, the better.' }[k], 'calm'), { fx: { pref: k, zo: { pz: 1 } } }];
      } else {
        const next = run.slot < 2 ? hinodeLocation(run, run.day, run.slot + 1) : null;
        const where = next && LOCATIONS[next] ? `She said she\'d be at ${LOCATIONS[next].name} later.` : 'She didn\'t say where she\'d be later.';
        lines = [Z({ happy: '...She\'s in a good mood today. Humming.', sad: '...She\'s been quiet. Something\'s on her mind.', tired: '...She stayed up developing film again.', annoyed: '...I\'d tread carefully today.', jealous: '...She asked me if you\'d been talking to other girls. I said I don\'t monitor you.' }[run.hin.mood] || '...She seems like herself today.', 'neutral'), Z(where, 'calm'), { fx: { zo: { pz: 1 } } }];
      }
      return { ok: true, consumed: false, scene: { script: { id: 'z_hinode', lines }, meta: { type: 'zo', consume: false } } };
    }
    z.playerTalks++; z.lastTalk = run.day;
    run.dayLog.push({ k: 'zo_talk', label: rivalryLabel(run) });
    if (id === 'z_time') {
      const study = act.name.startsWith('Study');
      const d = gainStat(run, study ? 'int' : 'cre', 2.5);
      const lines = [study ? Z('...You\'re underlining the wrong part. Here.', 'calm') : Z('...This is nice. Don\'t tell anyone I said that.', 'content'),
        { fx: { zo: { pz: 2 } } }, N(study ? 'An hour passes in comfortable silence and the scratch of pencils.' : 'You walk without needing to fill the silence. It\'s easier than you expected.')];
      if (z.playerTalks >= 4 && !z.memories.some((m) => m.id === 'with_player')) lines.push({ fx: { zmem: { id: 'with_player', who: 'zo', title: 'Not so bad', text: 'Zo spent an afternoon with the junior and admitted, privately, that it wasn\'t terrible.' } } });
      return { ok: true, consumed: true, summary: { title: act.name, lines: [], deltas: [{ k: study ? 'int' : 'cre', v: d }, { k: 'energy', v: -act.energy }] }, scene: { script: { id: 'z_time', lines }, meta: { type: 'zo', consume: true } } };
    }
    if (id === 'z_challenge') {
      run.cooldowns.z_challenge = run.day;
      const [title, k] = act.challenge;
      const zoStat = { int: 74, fit: 46, cre: 62 }[k] + z.conf / 10;
      const r = streamFor(run.seed, 'zch', run.day, run.slot);
      const win = effStat(run, k) + r.int(-15, 15) >= zoStat;
      gainStat(run, k, 1.5); gainStat(run, 'con', win ? 2 : 1);
      const lines = win ? [N(`${title}: you win — barely.`), Z('...Again. Tomorrow. I demand a rematch.', 'irritated'), { fx: { zo: { conf: -3, tension: 2, pz: 2 } } }]
        : [N(`${title}: Zo wins. He doesn\'t gloat. He just adjusts his sleeve, very slowly.`), Z('...Good game. You\'re better than last time.', 'smile'), { fx: { zo: { conf: 3, pz: 2 } } }];
      if (this.hinodeHere()) lines.push(H(win ? 'WHOA! {JR} beat Zo! Somebody take a photo! ...Oh wait, that\'s me.' : 'Ehehe! Zo wins again! Sorry, {jr}, he\'s a monster.', win ? 'excited' : 'grin'), { fx: { ap: 2 } });
      run.dayLog.push({ k: 'zo_challenge', win });
      return { ok: true, consumed: true, scene: { script: { id: 'z_challenge', lines }, meta: { type: 'zo', consume: true } } };
    }
    // z_talk
    const pool = ZO_TALKS.filter((t) => { const seen = z.talkSeen?.[t.id]; if (t.once && seen) return false; if (t.cd && seen && run.day - (seen - 1) < t.cd) return false; return check(run, t.when, { loc: run.location }); });
    const talk = pool.find((t) => t.id === 'zt_intro') || (pool.length ? streamFor(run.seed, 'zt', run.day, run.slot).pick(pool) : null);
    const OP = { 'Acquaintances': ['...Oh. Hi.', 'neutral'], 'Mutual Respect': ['...Hey. Sit, if you want.', 'calm'], 'Genuine Friends': ['...You again. Good.', 'smile'], 'Competitive Rivals': ['...What.', 'stern'], 'Awkward Rivals': ['...Hi. ...This is awkward.', 'awkward'], 'Friendly Rivals': ['...Rival. Hello.', 'smile'] }[rivalryLabel(run)] || ['...Hi.', 'neutral'];
    const lines = [Z(OP[0], OP[1])];
    if (talk) { z.talkSeen = z.talkSeen || {}; z.talkSeen[talk.id] = run.day + 1; lines.push(...talk.lines); }
    else lines.push(Z(streamFor(run.seed, 'zsmall', run.day).pick(['...The bookshop cat bit me again. We have an understanding.', '...Did you know the library has a first edition of Kokoro? Nobody reads it. Criminal.', '...It\'s going to rain later. I can tell. My hair knows.']), mood.face), { fx: { zo: { pz: 1 } } });
    return { ok: true, consumed: true, scene: { script: { id: 'z_talk_' + (talk?.id || 'small'), lines }, meta: { type: 'zo', consume: true } } };
  }
  // ---- Zo on screen
  zoHere() { return zoAt(this.run, this.run.location); }
  zoSprite() { const z = ensureZo(this.run); return (ZO_MOODS[z.mood] || ZO_MOODS.calm).sprite; }

  // What Hinode is wearing: festivals → yukata, New Year (Jan 1–3) → kimono, Dec–early Mar → winter coat.
  outfit(day = this.run.day, slot = this.run.slot) {
    const run = this.run; const { m, d } = dateOf(day);
    if (m === 1 && d <= 3) return 'kimono';
    if ((day === run.world.festivalDay || day === run.world.autumnFest || day === dayOf(7, 7)) && slot === 2) return 'yukata';
    if (m === 12 || m === 1 || m === 2 || (m === 3 && d <= 10)) return 'winter';
    return 'uniform';
  }
  // Character sheet 5: which of her seven drawn outfits she wears right now.
  outfitId(day = this.run.day, slot = this.run.slot, loc = this.run.location) {
    const o = this.outfit(day, slot); const { m, d } = dateOf(day);
    if (o === 'kimono' || o === 'yukata') return 'new-year-kimono';
    const sporty = (loc === 'schoolyard' || loc === 'gym') && slot < 2 || this.run.flags?.sports_day_today === day;
    if (sporty) return 'sport-uniform';
    const summer = m >= 6 && m <= 9;
    const atSchool = LOCATIONS[loc]?.school || (isSchoolDay(day) && slot < 2);
    if (atSchool) return summer ? 'summer-student' : 'winter-student';
    if (o === 'winter') return 'winter-outdoor';
    // after school on a school day she throws her hoodie over the uniform; days off are photo walks
    if (isSchoolDay(day) && slot === 2) return 'casual-uniform';
    return 'casual-photo-outfit';
  }
  // Translate any pose name used in scripts into a full-body sprite in today's outfit, with a fitting expression.
  dress(pose) {
    if (!pose) return pose;
    if (pose.startsWith('h5/') || pose.startsWith('h4/') || pose.startsWith('v3/') || pose.startsWith('outfits/')) return pose;
    const EXPR = {
      stand_front: 'neutral', stand_front2: 'sad', stand_smile: 'soft-smile', stand_happy: 'happy', pose: 'teasing',
      back_side: 'annoyed', walk_1: 'neutral', walk_2: 'neutral', walk_3: 'neutral', cheer: 'happy', shy: 'soft-smile',
      laugh: 'happy', sit_tired: 'sad', sleep_pillow: 'sad', chibi_lie: 'sad', chibi_head_shock: 'surprised', back: 'neutral', love: 'soft-smile',
    };
    return 'h5/' + this.outfitId() + '/' + (EXPR[pose] || 'neutral') + '_full';
  }
  spriteForMood() {
    const pose = { happy: 'stand_happy', playful: 'stand_smile', teasing: 'pose', shy: 'shy', embarrassed: 'laugh', curious: 'chibi_head_shock', tired: 'sit_tired', sad: 'stand_front2', annoyed: 'back_side', romantic: 'love', jealous: 'back_side', excited: 'cheer' }[this.run.hin.mood] || 'stand_front';
    return this.dress(pose);
  }
  // Large bust shown behind the dialogue box while she speaks
  bustFor(faceKey) { return 'h5/' + this.outfitId() + '/' + h5Expr(faceKey) + '_bust'; }

  pickTalk() {
    const run = this.run; const ctx = { loc: run.location };
    const pool = [];
    for (const t of ALL_TALKS) {
      const seen = run.hin.talkSeen[t.id];
      if (t.once && seen) continue;
      if (t.cd && seen && run.day - (seen - 1) < t.cd) continue;
      if (!check(run, t.when, ctx)) continue;
      let w = t.w || 1;
      if (!seen) w *= 1.6;
      if (t.when && t.when.loc) w *= 1.4;
      if (t.when && t.when.mood) w *= 1.5;
      pool.push({ w, item: t });
    }
    if (!pool.length) return this.smallTalk();
    const r = streamFor(run.seed, 'talk', run.day, run.slot);
    const total = pool.reduce((s, x) => s + x.w, 0);
    let v = r.next() * total;
    for (const x of pool) if ((v -= x.w) <= 0) return x.item;
    return pool[pool.length - 1].item;
  }

  // procedural fallback: never a dead end
  smallTalk() {
    const run = this.run; const r = streamFor(run.seed, 'small', run.day, run.slot);
    const s = season(run.day);
    const topic = r.pick([
      `The ${s} air smells nice today, doesn't it?`,
      'Have you eaten? You look like a junior who skipped lunch.',
      'I finished another roll of film yesterday. Twenty good shots! A record!',
      'Mum is making me taste-test new sweets again. My life is so hard. Ehehe.',
      'Do you think cats know they\'re cute? I think they know.',
    ]);
    return { id: 'small_' + run.day, lines: [H(topic), { choice: [
      { t: 'Smile and agree.', tone: 'support', r: { default: [H('See? You get it.', 'neutral')] } },
      { t: 'Tease her a little.', tone: 'tease', r: { great: [H('Hey! Ehehe~', 'grin')], bad: [H('...Not today.', 'annoyed')] } },
      { t: 'Ask her how she\'s really doing.', tone: 'sincere', r: { great: [H('...Honestly? Better now.', 'blush')], default: [H('I\'m fine! Promise.', 'neutral')] } },
    ] }] };
  }

  doGift(itemId) {
    const run = this.run;
    if (!this.hinodeHere()) return { ok: false, reason: 'She isn\'t here' };
    const it = ITEMS[itemId]; if (!it || !it.gift || !run.inventory[itemId]) return { ok: false, reason: 'You don\'t have that' };
    if (run.hin.giftsToday >= BAL.giftDailyLimit) return { ok: false, reason: 'One gift a day is plenty' };
    run.inventory[itemId]--; if (!run.inventory[itemId]) delete run.inventory[itemId];
    run.hin.giftsToday++;
    let tier = it.gift; if (it.giftStage3 && run.hin.stage >= 3) tier = it.giftStage3;
    let base = GIFT_AP[tier];
    const repeat = run.hin.lastGiftId === itemId && run.day - run.hin.lastGiftDay < 7;
    if (repeat && base > 0) base *= BAL.giftSameRepeatPenalty;
    const lines = [{ show: this.spriteForMood() }];
    const knew = it.pref && run.knownPrefs[it.pref];
    const reacts = {
      love: [H(`Wait— ${it.name}?! For me?!`, 'surprised', 'exclaim'), H('...This is exactly what I wanted. How did you—', 'love', 'heart')],
      like: [H(`Ooh, ${it.name}! Thanks, {jr}!`, 'wink_heart', 'note')],
      neutral: [H(`${it.name}? Oh... thanks. That\'s sweet of you.`, 'neutral')],
      dislike: [H(`...${it.name}. Ah. Haha. You... really don\'t know me at all, huh.`, 'annoyed', 'drops')],
    }[tier];
    lines.push(...reacts);
    if (itemId === 'daifuku') lines.push(H('From OUR shop, though? Ehehe, Mum will be thrilled you\'re a customer.', 'grin'));
    if (itemId === 'roses') lines.push(H('Roses are kind of... cliché, {jr}. But the thought is nice.', 'neutral'));
    if (repeat) lines.push(H('...Again? I mean, I like it, but you could surprise me sometimes~', 'grin'));
    if (tier === 'love' && knew && !repeat) {
      lines.push(H('You remembered. I mentioned it once, didn\'t I? Just once.', 'blush', 'heart'));
      base += 10;
      lines.push({ fx: { mem: { id: 'gift_remembered', cat: 'gift', title: 'You remembered', text: `You gave her ${it.name}, remembering something she'd mentioned only once.`, weight: 4, album: true, face: 'love' }, trust: 4 } });
    } else if (tier === 'love' && it.pref && !knew) {
      lines.push(H('How did you know I love these?! Have you been spying on me?', 'surprised', 'question'));
      lines.push({ fx: { pref: it.pref } });
    }
    if (tier === 'dislike' && it.pref) lines.push({ fx: { pref: it.pref } });
    lines.push({ show: null });
    const ap = gainAP(run, base); gainTrust(run, GIFT_TRUST[tier]);
    if (tier === 'love' || tier === 'like') addMemory(run, { id: 'gift_' + itemId, cat: 'gift', title: `Gift: ${it.name}`, text: `You gave her ${it.name}. (${tier === 'love' ? 'She loved it' : 'She liked it'})`, weight: tier === 'love' ? 3 : 2 });
    if (tier === 'dislike') { run.hin.vibe -= 1.5; setMood(run, 'annoyed'); }
    if (tier === 'love') setMood(run, run.hin.stage >= 2 ? 'romantic' : 'happy');
    run.hin.lastGiftId = itemId; run.hin.lastGiftDay = run.day;
    run.dayLog.push({ k: 'gift', name: it.name, tier });
    return { ok: true, consumed: false, scene: { script: { id: 'gift', lines }, meta: { type: 'gift', consume: false } }, summary: { deltas: [{ k: 'ap', v: ap }] } };
  }

  doDate() {
    const run = this.run;
    if (run.hin.stage < 3 || !this.hinodeHere()) return { ok: false, reason: 'Not now' };
    this.hangoutBase();
    run.energy -= 6;
    const wet = isWet(this.weather());
    const evening = run.slot === 2;
    const plans = [
      { t: 'Movie in the city (¥3000)', need: { money: 3000 }, fixed: 'great', noAp: true, fx: { money: -3000, ap: 22, date: true }, then: [
        { if: { pref: 'movies' }, then: [N('You pick the cheesiest horror film showing. She screams at every jump scare and grips your arm the whole time.'), H('That was AMAZING. The tanuki ghost! Best date ever!', 'excited', 'exclaim'), { fx: { ap: 12 } }],
          else: [N('You pick a romance film. Halfway through, she\'s asleep on your shoulder.'), H('I was resting my eyes! ...What happened at the end?', 'sleepy')] },
        { fx: { mem: { id: 'date_movie', cat: 'place', title: 'Movie date', text: 'A movie date in the city.', weight: 3 } } }] },
      { t: 'Parfait at Café Hoshizora (¥1200)', need: { money: 1200 }, fixed: 'great', noAp: true, fx: { money: -1200, ap: 16, date: true }, then: [N('One giant parfait, two spoons. She steals the strawberry. You let her.'), H('This is our café now. I\'m claiming it.', 'wink_heart', 'heart'), { fx: { mem: { id: 'date_cafe', cat: 'place', title: 'Parfait date', text: 'Sharing a parfait at Café Hoshizora. "This is our café now."', weight: 3 } } }] },
      { t: 'Picnic at the riverside (¥800)', when: { fn: () => !wet }, need: { money: 800 }, fixed: 'great', noAp: true, fx: { money: -800, ap: 18, date: true }, then: [N('Onigiri, tamagoyaki, and a borrowed blanket on the embankment. Trains rattle overhead.'), H('Let\'s do this every week. Forever. Deal?', 'love', 'heart'), { fx: { mem: { id: 'date_picnic', cat: 'place', title: 'Riverside picnic', text: 'A picnic on the embankment. "Every week. Forever. Deal?"', weight: 3, album: true, face: 'love' } } }] },
      { t: 'Arcade duet (¥1000)', need: { money: 1000 }, fixed: 'great', noAp: true, fx: { money: -1000, ap: 16, date: true }, then: [N('Co-op mode on Beat Sakura DX. Your scores are terrible. Your teamwork is worse. You laugh until you cry.'), H('Purikura! We\'re taking purikura. Make a cute face. NOT THAT ONE.', 'grin'), { fx: { mem: { id: 'date_purikura', cat: 'place', title: 'Purikura', text: 'Sticker photos at the arcade. You made the wrong face.', weight: 3, album: true, face: 'grin' } } }] },
      { t: 'Stargazing on the shrine hill (free)', when: { fn: () => evening && !wet }, fixed: 'great', noAp: true, fx: { ap: 16, date: true }, then: [
        { if: { pref: 'stars' }, then: [H('You remembered I love stars...', 'love', 'heart'), { fx: { ap: 10 } }] },
        N('You lie on the cold grass and name constellations. Half of hers are made up.'), H('That one\'s the Startled Hamster. Named after you.', 'grin'), { fx: { mem: { id: 'date_stars', cat: 'place', title: 'Stargazing', text: 'Lying in the grass naming constellations. One is called the Startled Hamster.', weight: 3 } } }] },
      { t: 'Photo walk together (¥200)', need: { item: 'camera' }, fixed: 'great', noAp: true, fx: { money: -200, ap: 20, stat: { cre: 2 }, date: true }, then: [N('Two cameras, one afternoon, the whole town. She shows you how to meter light. You photograph her instead of the sunset.'), H('Hey! The sunset\'s over THERE! ...Show me the photo later, okay?', 'blush'), { fx: { mem: { id: 'date_photowalk', cat: 'place', title: 'Photo walk', text: 'A photo walk with two film cameras. You photographed her instead of the sunset.', weight: 4, album: true, face: 'blush' } } }] },
    ];
    const lines = [{ show: 'stand_happy' }, H('A date? Ehehe~ Where are you taking me, {jr}?', 'love', 'heart'), { choice: plans }, { show: null },
      { if: { notMem: 'first_date' }, then: [{ fx: { mem: { id: 'first_date', cat: 'first', title: 'Our first date', text: 'Your first real date as a couple.', weight: 5, album: true, face: 'love' } } }] }];
    return { ok: true, consumed: true, scene: { script: { id: 'date', lines }, meta: { type: 'date', consume: true } } };
  }

  doPhone(deltas) {
    const run = this.run;
    run.dayLog.push({ k: 'act', tag: 'hinode' });
    const r = streamFor(run.seed, 'phone', run.day);
    const busy = ['away'].includes(this.hinodeAt()) || run.hin.fatigue > 85;
    const lines = busy ? [N('It rings and rings. She must be asleep. A minute later: "sorry!! so tired. tomorrow? 💤"')] : [
      N('She picks up on the second ring.'),
      H(r.pick(['Hello~? Oh, it\'s you. Couldn\'t sleep without hearing my voice? Ehehe.', 'Hi. I was just thinking about calling you. Weird.', '{jr}! Perfect timing, I need to complain about my day for twenty minutes.']), null),
      { choice: [
        { t: 'Listen to her talk about her day.', tone: 'support', r: { default: [N('You listen for an hour. You couldn\'t repeat most of it. You loved every minute.')] } },
        { t: 'Tell her something that made you think of her.', tone: 'sincere', r: { default: [H('...You think about me when I\'m not around? ...Me too.', 'blush', 'heart')] } },
        { t: 'Whisper "good night, senpai" and hang up.', tone: 'tease', r: { great: [N('Thirty seconds later: "YOU CAN\'T JUST DO THAT 😤😳"')], bad: [N('A text: "rude."')] } },
        ...[inviteChoice(run)].filter(Boolean),
      ] },
    ];
    run.energy -= 3;
    run.actHist.push({ day: run.day, slot: run.slot, id: 'phone' });
    return { ok: true, consumed: true, scene: { script: { id: 'phone', lines }, meta: { type: 'phone', consume: true } } };
  }

  // ---------------------------------------------------------------- shop & items
  shopItems(loc = this.run.location) {
    const run = this.run; const s = season(run.day);
    const sale = loc === 'shotengai' && this.hasOpp('sale');
    return Object.entries(ITEMS).filter(([, it]) => it.shop.includes(loc) && (!it.seasons || it.seasons.includes(s)))
      .map(([id, it]) => {
        let price = it.price; if (run.world.traits.includes('bargain')) price = Math.round(price * 0.8); if (sale) price = Math.round(price * 0.7);
        const owned = ((it.key || it.outfit) && (run.inventory[id] || run.outfits.includes(id))) || (id === 'promise_ring' && run.hin.stage >= 4);
        const locked = it.minStage && run.hin.stage < it.minStage;
        return { id, ...it, price, owned, locked, canBuy: !owned && !locked && run.money >= price };
      });
  }
  buy(id) {
    const run = this.run; const it = this.shopItems().find((x) => x.id === id);
    if (!it || !it.canBuy) return { ok: false, reason: it?.locked ? 'Not yet...' : it?.owned ? 'Already owned' : 'Not enough money' };
    run.money -= it.price;
    if (ITEMS[id].outfit) run.outfits.push(id); else run.inventory[id] = (run.inventory[id] || 0) + 1;
    return { ok: true, item: it };
  }
  useItem(id) {
    const run = this.run; const it = ITEMS[id];
    if (!it || !it.use || !run.inventory[id]) return { ok: false };
    const deltas = [];
    for (const [k, v] of Object.entries(it.use)) {
      if (k === 'energy') { run.energy = Math.min(100, run.energy + v); deltas.push({ k, v }); run.pmood -= 2; }
      else { const d = gainStat(run, k, v); deltas.push({ k, v: d }); }
    }
    run.inventory[id]--; if (!run.inventory[id]) delete run.inventory[id];
    clampResources(run);
    return { ok: true, deltas };
  }

  // ---------------------------------------------------------------- slot end / day end
  // Returns {dayEnded, diary, scene (day_end event)}
  completeSlot() {
    const run = this.run;
    zoSlotTick(run);
    checkPromises(run);
    clampResources(run);
    if (run.pendingEnding) return { ending: true };
    if (run.slot < 2) { run.slot++; return { dayEnded: false }; }
    return this.endDay();
  }
  endDay() {
    const run = this.run;
    // day_end events (postcards, messages)
    const ev = this.findEvent('day_end', {});
    this.scheduleMilestone();                       // requirements met today → the scene happens tomorrow
    zoDayEnd(run);
    const diary = writeDiary(run, run.day, this.weather());
    run.diary.push(diary);
    overnight(run, run.day);
    // recovery
    let rest = BAL.sleepRestore + (run.meta.energyBonus || 0) + (run.pmood > 70 ? BAL.sleepMoodBonus : 0) - (run.pmood < 30 ? 8 : 0);
    run.energy = Math.min(BAL.energyMax, run.energy + rest);
    run.pmood += Math.round((55 - run.pmood) * 0.15);
    if (dateOf(run.day).dow === 0) { run.money += 2000; run.dayLog.push({ k: 'allowance' }); }
    clampResources(run);
    const res = { dayEnded: true, diary, scene: ev ? this.eventScene(ev) : null };
    if (ev) run.events[ev.id] = run.day + 1;
    if (run.day + 1 >= totalDays()) { run.pendingEnding = run.pendingEnding || 'auto'; res.ending = true; return res; }
    run.day++; run.slot = 0;
    this.startDayInit();
    return res;
  }

  // ---------------------------------------------------------------- ending
  finishRun() {
    const run = this.run;
    const id = determineEnding(run);
    if (id === 'marriage') run.endingVariant = run.endingVariant || topStat(run);
    run.ending = id; run.finished = true;
    return endingFor(run, id);
  }
  /** Married players may end the year early: the epilogue follows their strongest stat. */
  canSkipToEnding() { return this.run.hin.stage >= 5 && !this.run.finished && !this.run.pendingEnding; }
  endingPreview() { const k = topStat(this.run); return { ...MARRIAGE_VARIANTS[k], label: MARRIAGE_VARIANTS[k].stat, stat: k }; }
  skipToEnding() { if (!this.canSkipToEnding()) return false; this.run.pendingEnding = 'skip'; this.run.skippedEnding = this.run.day; return true; }

  // Status helpers for UI
  stageInfo() { return stageCheck(this.run); }
  dateInfo() {
    const run = this.run; const d = run.day;
    return { date: fmtDate(d), season: season(d), weather: this.weather(), holiday: holidays()[d] || null, breakName: breakName(d), school: this.schoolDay(), dayNo: d + 1, total: totalDays() };
  }
}

// ---- memory recall hook: she brings up a meaningful past moment
HOOKS.recall = (scene) => {
  const run = scene.run;
  const m = recallable(run, scene.rng());
  if (!m) return [H('Hey, {jr}. ...Never mind. I just like hanging out with you.', 'blush')];
  m.recalled = true;
  return [
    H(`Hey... do you remember "${m.title.toLowerCase()}"?`, 'neutral'),
    N(`(${m.text})`),
    { choice: [
      { t: 'Of course. I think about it all the time.', tone: 'sincere', r: { great: [H('...Me too. It\'s one of my favourite memories.', 'love', 'heart')], default: [H('Ehehe. Good.', 'blush')] } },
      { t: 'Remind me?', tone: 'tease', r: { great: [H('Hey! Don\'t pretend you forgot!', 'grin')], bad: [H('...Oh. You forgot.', 'sad')] } },
    ] },
  ];
};

export { ENDINGS, determineEnding, endingFor };
