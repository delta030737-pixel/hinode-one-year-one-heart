// DOM user interface. Rendering only; all rules live in game.js and friends.
import { STATS, STAT_NAMES, STAT_SHORT, STAGES, MOODS, PREFS, SLOT_LABELS, NGPLUS_UNLOCKS, GAME_VERSION, ENDING_ORDER, STAGE_REQ } from './config.js';
import { Game } from './game.js';
import { createRun, effStat } from './state.js';
import { dateOf, season, SEASON_NAMES, dayOf, nthWeekday, holidays, breakName, MONTHS, DOW, fmtDate, fmtDateLong, totalDays } from './calendar.js';
import { WEATHER, isWet } from './weather.js';
import { LOCATIONS, AREAS } from './data/locations.js';
import { ITEMS } from './data/items.js';
import { BACKGROUNDS, TRAITS, CHAINS, generateWorld, recordRun, buyUnlock, unlockCost, TEMPERAMENTS } from './roguelite.js';
import { makeSeed, normaliseSeed } from './rng.js';
import { drawBackground, preloadBackground, preloadAll, Particles, pickBgFile, bgUrl } from './backgrounds.js';
import { VN, faceUrl, faceKey as faceKeyOf, spriteUrl, iconUrl, cgUrl, uiIconUrl, escapeHtml as E } from './vn.js';
import { Audio } from './audio.js';
import { MEM_CATS, memorySummary } from './memory.js';
import { compatibility } from './affection.js';
import { ENDINGS, MARRIAGE_VARIANTS, endingFor } from './content/endings.js';
import { ensureZo, zoSpriteUrl, zoBustUrl, zoFaceUrl, ZO_MOODS, zoStatus, rivalryLabel, zoImpression, zoLocation, ZO_STATUS } from './zo.js';
import { ZO_EVENT_TITLES } from './content/zo_events.js';
import * as Save from './save.js';
import { monologue } from './monologue.js';
import { FaceAnim } from './faceanim.js';
import { T, Tf, lang, loadLang, retranslate, LANGS } from './i18n.js';
import { ACT_BY_ID } from './data/activities.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const INDOOR = new Set(['home', 'classroom', 'library', 'clubroom', 'cafe', 'konbini', 'bookstore', 'arcade', 'wagashi', 'shotengai', 'entrance', 'cafeteria', 'music', 'gym', 'infirmary']);
const SCHOOL = new Set(['classroom', 'library', 'rooftop', 'schoolyard', 'clubroom', 'entrance', 'cafeteria', 'music', 'gym', 'infirmary']);
const DOW_FULL_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DELTA_LABEL = { zo: 'Zo', int: 'INT', cha: 'CHA', fit: 'FIT', cre: 'CRE', con: 'CON', money: '¥', energy: 'Energy', mood: 'Mood', rep: 'Rep', ap: '♥ Affection', trust: 'Trust' };

export class UI {
  constructor() {
    this.meta = Save.loadMeta();
    this.faces = new FaceAnim();
    this.audio = new Audio(this.meta.settings);
    this.vn = new VN(this);
    this.particles = new Particles($('#fx'));
    this.bgCtx = $('#bg').getContext('2d');
    this.tab = 'actions'; this.statusTab = 'hinode'; this.calOffset = 0;
    this.busy = false;
    this.bind();
    this.decorate();
  }

  // ======================================================== wiring
  bind() {
    const unlock = () => { this.audio.unlock(); };
    window.addEventListener('pointerdown', unlock, { once: false }); window.addEventListener('keydown', unlock, { once: false });
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const act = b.dataset.act;
      const fn = this['act_' + act.replace(/-/g, '_')]; if (fn) { this.audio.sfx('click'); fn.call(this, b, e); }
    });
    $('#bottombar').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; this.audio.sfx('click'); this.tab = b.dataset.tab; this.calOffset = 0; this.renderPanel(); $$('#bottombar button').forEach((x) => x.classList.toggle('on', x === b)); });
    this.bindBottomBarFeel();
    this.bindDeskFrame();
    $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') this.closeModal(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.modalOpen()) this.closeModal(); });
    window.addEventListener('beforeunload', () => { if (this.game && !this.game.run.finished) Save.autosave(this.game.run); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.game && !this.game.run.finished) Save.autosave(this.game.run); });
  }
  decorate() {
    const map = { actions: 'star', map: 'house', calendar: 'calendar', status: 'heart', bag: 'gift', system: 'book' };
    for (const [tab, ic] of Object.entries(map)) { const sp = document.querySelector(`#bottombar [data-tab=${tab}] span`); if (sp) sp.innerHTML = `<img src="assets/ui/icons/${ic}.png" alt="">`; }
  }
  show(id) { $$('.screen').forEach((s) => (s.hidden = s.id !== id)); }
  modalOpen() { return !$('#modal').hidden; }

  // ======================================================== title
  showTitle() {
    this.show('screen-title');
    const c = $('#title-bg').getContext('2d'); setTimeout(preloadAll, 300); drawBackground(c, 'title', { time: 2, season: 'spring', seed: 3, noTint: true });
    $('[data-act=continue]').hidden = !Save.hasAuto();
    $('#title-version').textContent = 'v' + GAME_VERSION;
    $('#title-offline').textContent = navigator.onLine ? 'Online' : 'Offline mode';
    $$('.lang-btn').forEach((b) => { b.classList.toggle('on', b.dataset.lang === lang()); b.onclick = () => this.setLanguage(b.dataset.lang); });
    this.audio.music('title'); this.audio.ambience(null);
  }
  act_continue() {
    const r = Save.loadAuto();
    if (!r) { this.toast('No autosave found.'); return; }
    if (r.recovered) this.toast('Main autosave was damaged — recovered from backup.', 'gold');
    this.startRun(r.env.data, false);
  }
  act_new() { this.showNewGame(); }
  /** Bottom menu feel: a hint pops up when the pointer rests on a button, and a press bursts with sparkles. */
  // ================================================ 90s dating-sim frame
  // On PC the dialogue lives in a text window under the scene (like Tokimeki Memorial); phones keep the overlay box.
  /** Switch language at any time; everything on screen is re-drawn in the new language. */
  async setLanguage(l) {
    if (l === lang()) return;
    await loadLang(l);
    this.audio.sfx('chime');
    retranslate();
    $$('.lang-btn').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang()));
    $$('[data-set=lang]').forEach((sel) => { sel.value = lang(); });
    if (this.game && !$('#screen-game').hidden) { this.monoKey = null; this.prevCells = null; this.render(true); }
  }
  bindDeskFrame() {
    const mq = matchMedia('(min-width: 1024px) and (min-height: 521px)');
    const apply = () => {
      const desk = mq.matches, vn = $('#vn'), sg = $('#screen-game');
      sg.classList.toggle('tm-desk', desk);
      if (desk && vn.parentElement.id !== 'tbox') $('#tbox').appendChild(vn);
      else if (!desk && vn.parentElement.id !== 'stage') $('#stage').appendChild(vn);
    };
    mq.addEventListener?.('change', apply); apply();
    $('#mono').addEventListener('click', () => { if (this.monoTimer) this.finishMono(); });
    $('#datetile').addEventListener('click', () => { this.audio.sfx('click'); this.tab = 'calendar'; this.syncTabs(); this.renderPanel(); });
  }
  renderStatbar() {
    const run = this.game.run, prev = this.prevCells || {}, next = {};
    const cell = (k, label, v, icon, cls = '') => { next[k] = v; return `<div class="sb-cell ${cls}" data-k="${k}">${icon ? `<img src="assets/ui/icons/${icon}.png" alt="">` : ''}<span class="sb-l">${label}</span><span class="sb-v">${k === 'money' ? '¥' + Math.round(prev[k] ?? v).toLocaleString() : String(Math.floor(prev[k] ?? v)).padStart(3, '0')}</span></div>`; };
    const host = $('#sb-cells');
    host.innerHTML = STATS.map((k) => cell(k, STAT_SHORT[k], effStat(run, k), 'stat_' + k)).join('') +
      cell('energy', 'Energy', run.energy, null, 'res') + cell('pmood', 'Mood', run.pmood, null, 'res') + cell('rep', 'Rep.', run.rep, null, 'res') + cell('money', 'Money', run.money, null, 'res wide');
    // count up / down to the new values, flash the cell and float the change
    for (const [k, v] of Object.entries(next)) {
      const was = prev[k]; if (was == null || Math.floor(was) === Math.floor(v)) continue;
      const el = host.querySelector(`[data-k="${k}"]`), out = el.querySelector('.sb-v'), d = Math.floor(v) - Math.floor(was);
      el.classList.add(d > 0 ? 'up' : 'down');
      const f = document.createElement('i'); f.className = 'sb-delta'; f.textContent = (d > 0 ? '+' : '') + (k === 'money' ? '¥' + d.toLocaleString() : d); el.appendChild(f);
      const t0 = performance.now(), dur = Math.min(900, 250 + Math.abs(d) * 40);
      const step = (t) => { const p = Math.min(1, (t - t0) / dur), cur = was + (v - was) * (1 - Math.pow(1 - p, 3));
        out.textContent = k === 'money' ? '¥' + Math.round(cur).toLocaleString() : String(Math.floor(cur)).padStart(3, '0'); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step); setTimeout(() => f.remove(), 1600);
    }
    this.prevCells = next;
  }
  renderDateTile() {
    const run = this.game.run, di = this.game.dateInfo(), { y, m, d, dow } = dateOf(run.day);
    const JDOW = ['日', '月', '火', '水', '木', '金', '土'];
    const wx = di.weather === 'sunny' ? '<img src="assets/ui/icons/weather_sun.png" alt="Sunny">' : `<span title="${WEATHER[di.weather].name}">${WEATHER[di.weather].icon}</span>`;
    $('#datetile').className = 'tm-frame se-' + di.season + (dow === 0 ? ' sun' : dow === 6 ? ' sat' : '');
    $('#datetile').innerHTML = `<div class="dt-y">${y ?? 2027}</div><div class="dt-m">${m}<small>月</small></div><div class="dt-d">${d}</div><div class="dt-w">${DOW[dow]}<small>(${JDOW[dow]})</small></div>
      <div class="dt-wx">${wx}</div><div class="dt-slots">${[0, 1, 2].map((i) => `<i class="${i === run.slot ? 'now' : i < run.slot ? 'past' : ''}" title="${this.slotName(i)}">${['☀', '◐', '☾'][i]}</i>`).join('')}</div>
      ${di.holiday ? `<div class="dt-h">${E(di.holiday)}</div>` : ''}`;
  }
  // the player's own voice in the text window: 「Haru」 What should I do today?
  renderMono(force = false) {
    if (!this.game || this.inVN) return;
    if (!force && this.monoHold > Date.now()) return;
    const run = this.game.run, key = [run.day, run.slot, run.location, run.hin.stage].join('|');
    if (!force && key === this.monoKey) return;
    this.monoKey = key; this.setMono(T(monologue(run, this.game)));
  }
  setMono(text, kind = '') {
    const nameEl = $('#mono-name'), out = $('#mono-text'); if (!out) return;
    nameEl.textContent = `「${this.game?.run.playerName || 'Haru'}」`;
    $('#mono').dataset.kind = kind; clearInterval(this.monoTimer); this.monoTimer = null;
    const chars = [...text]; out.textContent = ''; out.dataset.full = text;
    if (this.meta.settings.textSpeed === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) { out.textContent = text; return; }
    let i = 0; this.monoTimer = setInterval(() => { out.textContent += chars[i++] || ''; if (i % 3 === 0) this.audio.sfx('text'); if (i >= chars.length) this.finishMono(); }, 28);
  }
  finishMono() { clearInterval(this.monoTimer); this.monoTimer = null; const out = $('#mono-text'); if (out?.dataset.full) out.textContent = out.dataset.full; }
  // what just happened, in the player's words, shown for a moment before their thoughts move on
  monoResult(lines) {
    if (!lines?.length || !$('#screen-game').classList.contains('tm-desk')) return;
    this.setMono(lines.slice(0, 2).join('  '), 'result'); this.monoHold = Date.now() + 3200; this.monoKey = null;
    clearTimeout(this.monoBack); this.monoBack = setTimeout(() => { this.monoHold = 0; this.renderMono(); }, 3300);
  }
  monoAfter(id, s) {
    const a = ACT_BY_ID[id]; const parts = [];
    for (const d of s.deltas || []) {
      if (typeof d.v !== 'number' || !DELTA_LABEL[d.k] || d.k === 'ap' || d.k === 'trust') continue;
      const n = Math.round(d.v * 10) / 10; if (!n) continue;
      parts.push(d.k === 'money' ? `¥${n > 0 ? '+' : ''}${n.toLocaleString()}` : `${T(DELTA_LABEL[d.k])} ${n > 0 ? '+' : ''}${n}`);
    }
    const lead = s.lines?.[0] || (a ? Tf('{0} — done.', T(a.name)) : '');
    if (lead || parts.length) this.monoResult([T(lead), parts.length ? '(' + parts.slice(0, 4).join(' · ') + ')' : ''].filter(Boolean));
  }
  // a page torn off the wall calendar at the start of each day
  dayCard(day) {
    return new Promise((resolve) => {
      const { m, d, dow } = dateOf(day), di = this.game.dateInfo(), JDOW = ['日', '月', '火', '水', '木', '金', '土'];
      const prev = dateOf(Math.max(0, day - 1));
      const el = document.createElement('div'); el.className = 'day-card se-' + di.season;
      el.innerHTML = `<div class="dc-cal"><div class="dc-ring"></div>
        <div class="dc-page dc-old"><div class="dc-m">${MONTHS[prev.m - 1]}</div><div class="dc-d">${prev.d}</div><div class="dc-w">${DOW[prev.dow]}</div></div>
        <div class="dc-page dc-new ${dow === 0 ? 'sun' : dow === 6 ? 'sat' : ''}"><div class="dc-m">${MONTHS[m - 1]} <small>${m}月</small></div><div class="dc-d">${d}</div><div class="dc-w">${DOW_FULL_EN[dow]} <small>(${JDOW[dow]})</small></div>
        <div class="dc-x">${di.holiday ? '✿ ' + E(di.holiday) : di.breakName ? E(di.breakName) : di.school ? 'School day' : 'Day off'} · Day ${day + 1}</div></div></div>`;
      document.body.appendChild(el); this.audio.sfx('page');
      let done = false; const end = () => { if (done) return; done = true; el.classList.add('out'); setTimeout(() => { el.remove(); resolve(); }, 260); };
      el.addEventListener('click', end); setTimeout(end, matchMedia('(prefers-reduced-motion: reduce)').matches ? 900 : 1500);
    });
  }
  bindBottomBarFeel() {
    const HINT = {
      actions: ['Actions', 'Things you can do right here, right now. Each one uses up this time slot.'],
      map: ['Map', 'Travel around town. ♥ shows where Hinode might be.'],
      calendar: ['Calendar', 'The whole year: holidays, festivals and Hinode\'s birthday.'],
      status: ['Status', 'Hinode\'s feelings, memories, the photo album, your diary and promises.'],
      bag: ['Bag', 'Gifts, items and outfits you own. Gifts are given from here.'],
      system: ['System', 'Save, load, export your save, settings and how to play.'],
    };
    let tip = null, timer = null;
    const hide = () => { clearTimeout(timer); timer = null; tip?.remove(); tip = null; };
    const show = (b) => {
      hide(); const h = HINT[b.dataset.tab]; if (!h) return;
      tip = document.createElement('div'); tip.className = 'bb-tip'; tip.innerHTML = `<b>${h[0]}</b>${h[1]}`;
      const r = b.getBoundingClientRect();
      if (document.getElementById('screen-game').classList.contains('tm-desk')) { tip.classList.add('side'); tip.style.left = (r.right + 14) + 'px'; tip.style.top = (r.top + r.height / 2) + 'px'; }
      else { tip.style.left = Math.min(innerWidth - 120, Math.max(120, r.left + r.width / 2)) + 'px'; tip.style.top = (r.top - 10) + 'px'; }
      document.body.appendChild(tip); this.audio.sfx('text');
    };
    const bar = $('#bottombar');
    bar.querySelectorAll('button').forEach((b) => {
      b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; clearTimeout(timer); timer = setTimeout(() => show(b), 380); });
      b.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || tip) return; clearTimeout(timer); timer = setTimeout(() => show(b), 380); });   // resting still = hint
      b.addEventListener('pointerleave', hide);
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(b); }); b.addEventListener('blur', hide);
      b.addEventListener('click', () => {
        hide(); b.classList.remove('pressed'); void b.offsetWidth; b.classList.add('pressed');
        const ring = document.createElement('span'); ring.className = 'bb-ring'; b.appendChild(ring);
        for (let k = 0; k < 7; k++) { const sp = document.createElement('span'); sp.className = 'bb-spark' + (k % 2 ? ' pink' : ''); const a = (k / 7) * Math.PI * 2 - Math.PI / 2; sp.style.setProperty('--dx', Math.cos(a) * 26 + 'px'); sp.style.setProperty('--dy', Math.sin(a) * 20 - 6 + 'px'); b.appendChild(sp); }
        setTimeout(() => { b.querySelectorAll('.bb-ring, .bb-spark').forEach((x) => x.remove()); b.classList.remove('pressed'); }, 600);
      });
    });
    window.addEventListener('scroll', hide, true);
  }
  act_skip_ending() {
    const g = this.game; if (!g?.canSkipToEnding()) return; const pv = g.endingPreview();
    const seen = this.meta.marriageSeen || {};
    this.openModal(`<h2>Skip to the ending?</h2><p>You and Hinode are married. You can jump straight to March 31 and see your ending now.</p>
      <p>Your epilogue follows your <b>highest stat</b>:</p><div class="list">${Object.entries(MARRIAGE_VARIANTS).map(([k, v]) => `<div class="card ${k === pv.stat ? 'pick' : ''}">${k === pv.stat ? '▶ ' : ''}<b>${E(v.stat)}</b> — ${seen[k] ? `"${E(v.title)}" ✓` : (k === pv.stat ? `"${E(v.title)}"` : '???')}</div>`).join('')}</div>
      <p class="muted">Want a different ending? Keep playing and raise another stat above the rest first. Progress is saved either way.</p>
      <div class="row-end"><button class="btn" data-x="no">Keep playing</button><button class="btn primary" data-x="yes">See my ending ▶</button></div>`, (b) => {
      b.querySelector('[data-x=no]').onclick = () => this.closeModal();
      b.querySelector('[data-x=yes]').onclick = () => { this.closeModal(); if (g.skipToEnding()) { Save.autosave(g.run); this.ending(); } };
    });
  }
  act_load() { this.openSlots('load'); }
  act_meta() { this.openMeta(); }
  act_settings() { this.openSettings(); }
  act_close_modal() { this.closeModal(); }

  // ======================================================== new game
  showNewGame(seed) {
    this.show('screen-new');
    this.ngSeed = seed || makeSeed();
    $('#ng-seed').value = this.ngSeed;
    $('#ng-seed').oninput = () => { this.ngSeed = normaliseSeed($('#ng-seed').value) || 'SAKURA-0001'; this.renderNG(); };
    this.renderNG();
  }
  act_reroll() { this.ngSeed = makeSeed(); $('#ng-seed').value = this.ngSeed; this.renderNG(); }
  renderNG() {
    const w = generateWorld(this.ngSeed, this.meta);
    const traits = w.traits.map((t) => TRAITS.find((x) => x.id === t));
    $('#ng-traits').innerHTML = `<b style="color:var(--gold)">This year:</b> ${traits.map((t) => `<b>${E(t.name)}</b> — ${E(t.desc)}`).join('<br>')}<br><span class="muted">Special stories hidden in this seed: ${w.chains.length}. Summer festival: ${fmtDate(w.festivalDay)}.</span>`;
    if (!this.ngBg || !w.offered.includes(this.ngBg)) this.ngBg = w.offered[0];
    $('#ng-backgrounds').innerHTML = w.offered.map((id) => { const b = BACKGROUNDS.find((x) => x.id === id); return `<button class="ng-bg ${id === this.ngBg ? 'on' : ''}" data-bg="${id}"><b>${E(b.name)}</b>${E(b.desc)}</button>`; }).join('');
    $$('#ng-backgrounds [data-bg]').forEach((b) => b.onclick = () => { this.ngBg = b.dataset.bg; this.audio.sfx('select'); this.renderNG(); });
    const u = this.meta.unlocks; const list = NGPLUS_UNLOCKS.filter((x) => u[x.id]).map((x) => `${x.name}${x.max > 1 ? ' ×' + u[x.id] : ''}`);
    $('#ng-ngplus').innerHTML = this.meta.totalRuns ? `New Game+ #${this.meta.totalRuns} — active unlocks: ${list.length ? E(list.join(', ')) : 'none (spend Memory Stars in "Memories & Unlocks")'}` : '';
  }
  act_back() { this.showTitle(); }
  act_start() {
    const name = ($('#ng-name').value || 'Haru').trim().slice(0, 12);
    const run = createRun({ seed: this.ngSeed, background: this.ngBg, playerName: name, meta: this.meta, ngPlus: this.meta.totalRuns || 0 });
    this.startRun(run, true);
  }

  // ======================================================== run flow
  async startRun(run, fresh) {
    this.game = new Game(run);
    this.show('screen-game');
    this.tab = 'actions'; $$('#bottombar button').forEach((x) => x.classList.toggle('on', x.dataset.tab === 'actions'));
    this.render(true);
    await this.fade(false);
    if (fresh || !run._slotBegun) await this.guard(() => this.beginSlot());
    else await this.guard(() => this.resumeSlot());
  }
  async beginSlot() {
    const g = this.game, run = g.run;
    if (run.pendingEnding) return this.ending();
    run._slotBegun = true;
    const ev = g.beginSlot();
    this.render(true);
    Save.autosave(run);
    if (ev) {
      const res = await this.vn.play(ev, g);
      if (res.ending || run.pendingEnding) return this.ending();
      if (res.consumed) return this.completeSlot();
      this.render(true);
    }
  }
  // Loading a save made mid-slot: replay a slot-start scene that hadn't finished yet.
  async resumeSlot() {
    const g = this.game, run = g.run;
    if (run.pendingEnding) return this.ending();
    const ev = g.findEvent('slot_start', {});
    const sc = ev ? g.eventScene(ev) : g.dueMilestone();
    this.render(true);
    if (sc) {
      const res = await this.vn.play(sc, g);
      if (res.ending || run.pendingEnding) return this.ending();
      if (res.consumed) return this.completeSlot();
    }
  }
  async completeSlot() {
    const g = this.game, run = g.run;
    const res = g.completeSlot();
    run._slotBegun = false;
    if (res.ending || run.pendingEnding) { Save.autosave(run); return this.ending(); }
    if (res.dayEnded) {
      await this.fade(true);
      this.render(true);
      if (res.diary && this.meta.settings.diaryPopup !== false) { await this.fade(false); await this.showDiary(res.diary); }
      if (res.scene) { await this.fade(false); await this.vn.play(res.scene, g); }
      if (run.pendingEnding) return this.ending();
      await this.fade(false);
      if (this.meta.settings.dayCard !== false) await this.dayCard(run.day); else this.toast(`${fmtDateLong(run.day)}`, 'gold');
    }
    this.tab = 'actions'; $$('#bottombar button').forEach((x) => x.classList.toggle('on', x.dataset.tab === 'actions'));
    return this.beginSlot();
  }
  async guard(fn) { if (this.busy) return; this.busy = true; try { await fn(); } catch (e) { console.error(e); this.toast('Something went wrong: ' + e.message); } finally { this.busy = false; this.render(); } }

  async travel(id) {
    return this.guard(async () => {
      const g = this.game; if (g.run.location === id) { this.tab = 'actions'; this.syncTabs(); return; }
      const r = g.travel(id);
      if (!r.ok) { this.audio.sfx('error'); this.toast(r.reason); return; }
      this.audio.sfx('step');
      this.tab = 'actions'; this.syncTabs();
      await this.changeBg(this.bgFor(id));
      this.render(true);
      if (r.scene) {
        const res = await this.vn.play(r.scene, g);
        if (res.ending) return this.ending();
        if (res.consumed) return this.completeSlot();
        await this.changeBg(this.bgFor(g.run.location));
      }
    });
  }
  async action(id, opts = {}) {
    return this.guard(async () => {
      const g = this.game; const run = g.run;
      let r = g.perform(id, opts);
      if (!r.ok) { this.audio.sfx('error'); this.toast(r.reason || 'Can\'t do that now.'); return; }
      if (r.shop) { this.openShop(run.location); return; }
      if (r.minigame) {
        const res = await import('./minigames.js').then((m) => m.runMinigame($('#minigame'), r.minigame.game, { seed: run.seed + run.day + run.slot }, this.audio));
        r = g.perform(id, { minigameResult: res });
      }
      if (r.summary) { this.showSummary(r.summary); this.monoAfter(id, r.summary); }
      this.render();
      if (r.scene) {
        const res = await this.vn.play(r.scene, g);
        if (res.ending) return this.ending();
        await this.changeBg(this.bgFor(run.location));
      }
      if (r.consumed) return this.completeSlot();
    });
  }
  syncTabs() { $$('#bottombar button').forEach((x) => x.classList.toggle('on', x.dataset.tab === this.tab)); }

  /** Third slot reads "After School" on school days, "Evening" on weekends and holidays. */
  slotName(i) { return i === 2 ? (this.game?.schoolDay() ? 'After School' : 'Evening') : ['Morning', 'Afternoon'][i]; }
  // ======================================================== stage
  bgFor(loc) {
    const L = LOCATIONS[loc]; let id = L?.bg || 'park';
    return id;
  }
  bgOpts(id) {
    const run = this.game.run; const d = run.day; const { m, d: dd } = dateOf(d);
    return { time: ['festival', 'observatory', 'station_night'].includes(id) ? 3 : run.slot, season: season(d), weather: this.game.weather(), seed: d + 1, decor: (m === 12 && dd >= 20 && dd <= 25) ? 'christmas' : null, snowGround: season(d) === 'winter' && run.world.traits.includes('snowy') };
  }
  drawBg(id) {
    this.currentBg = id;
    drawBackground(this.bgCtx, id, this.bgOpts(id));
    const run = this.game.run; const wx = this.game.weather(); const s = season(run.day); const { m } = dateOf(run.day);
    const indoor = INDOOR.has(this.game.run.location) && !['festival', 'beach', 'riverside', 'park', 'shrine', 'station', 'rooftop', 'schoolyard', 'observatory', 'shrine_dawn'].includes(id) || ['home', 'cafe', 'classroom', 'konbini', 'bookstore', 'library', 'arcade', 'clubroom', 'wagashi', 'entrance', 'cafeteria', 'music', 'gym', 'infirmary'].includes(id);
    let mode = null;
    if (wx === 'rain') mode = 'rain'; else if (wx === 'storm') mode = 'storm'; else if (wx === 'snow') mode = 'snow';
    else if (s === 'spring' && (m === 3 || m === 4)) mode = 'sakura'; else if (m === 10 || m === 11) mode = 'leaves'; else if ((m === 6 || m === 7) && run.slot === 2) mode = 'fireflies';
    this.particles.set(mode, indoor);
    // ambience
    let amb = null;
    if (isWet(wx)) amb = wx; else if (id === 'festival') amb = 'crowd'; else if (SCHOOL.has(run.location) && run.slot < 2 && !indoor) amb = 'school'; else if (!indoor && s === 'summer' && run.slot < 2) amb = 'cicadas'; else if (!indoor && run.slot === 0) amb = 'birds';
    this.audio.ambience(amb);
  }
  async changeBg(id) {
    const named = Object.values(LOCATIONS).find((l) => l.bg === id) || { name: { shrine_dawn: 'Hikari Shrine', station_night: 'Asahigaoka Station' }[id] };
    if (named?.name) $('#loc-tag').textContent = named.name;
    if (id === this.currentBg) { this.drawBg(id); return; }
    const st = $('#stage'); st.style.transition = 'filter .2s'; st.style.filter = 'brightness(0)';
    await Promise.all([wait(180), preloadBackground(id, this.bgOpts(id))]); this.drawBg(id); st.style.filter = ''; await wait(120);
  }
  showSprite(name, vn = false) {
    const s = $('#sprite');
    if (!name) { s.hidden = true; this.setEmote(null); if (vn) this.hideBust(); return; }
    if (this.game) name = this.game.dress(name);
    if (vn && !$('#bust').hidden) { return; }
    s.classList.toggle('outfit', name.startsWith('outfits/'));
    s.classList.toggle('chibi', name.startsWith('v3/chibi_')); s.classList.toggle('h4', name.startsWith('h4/')); s.classList.toggle('h5', name.startsWith('h5/'));
    const url = spriteUrl(name);
    if (!s.src.endsWith(url)) { s.src = url; s.classList.remove('enter'); void s.offsetWidth; s.classList.add('enter'); }
    s.hidden = false; s.classList.toggle('vn-up', vn);
  }
  showBust(faceKey) {
    const b = $('#bust'); if (!this.game || !this.inVN) return;
    const prev = this.faces.slots.get(b);
    this.faces.outfit = this.game.outfitId();
    this.faces.setHinode(b, faceKey, 'bust');
    if (prev == null || b.hidden) { b.classList.remove('enter'); void b.offsetWidth; b.classList.add('enter'); }
    b.hidden = false; $('#sprite').hidden = true;
  }
  hideBust() { $('#bust').hidden = true; }
  showZoBust(face) {
    const b = $('#zo-bust'); if (!this.inVN) return;
    const url = zoBustUrl(face);
    if (!b.src.endsWith(url)) { b.src = url; if (b.hidden) { b.classList.remove('enter'); void b.offsetWidth; b.classList.add('enter'); } }
    b.hidden = false; $('#zo-sprite').hidden = true; $('#stage').classList.add('duo');
  }
  hideZoBust() { $('#zo-bust').hidden = true; $('#stage').classList.remove('duo'); $('#stage').removeAttribute('data-speaker'); }
  async showCG(name) {
    const el = $('#cg');
    if (!name) { if (!el.hidden) { el.classList.remove('on'); await wait(200); el.hidden = true; } return; }
    el.querySelector('img').src = cgUrl(name); el.hidden = false; void el.offsetWidth; el.classList.add('on');
    this.audio.sfx('shutter'); await wait(250);
  }
  setEmote(e) { const el = $('#emote'); if (!e) { el.hidden = true; return; } el.src = iconUrl(e); el.hidden = false; const sp = $('#sprite'); el.classList.toggle('vn-up', sp.classList.contains('vn-up') || !$('#bust').hidden); el.classList.toggle('chibi', sp.classList.contains('chibi')); el.classList.toggle('outfit', sp.classList.contains('outfit')); }
  setVNMode(on) {
    this.inVN = on;
    if (on) $('#hinode-here').hidden = true;
    if (!on) { this.monoKey = null; setTimeout(() => this.renderMono(), 0); }
    $('#screen-game').classList.toggle('in-vn', on);
    if (!on) { this.hideBust(); this.hideZoBust(); this.renderStageSprite(); $('#sprite').classList.remove('vn-up'); if (this.game) $('#loc-tag').textContent = LOCATIONS[this.game.run.location]?.name || ''; }
    $('#panel').style.pointerEvents = on ? 'none' : ''; $('#panel').style.opacity = on ? '.5' : '';
    $('#bottombar').style.pointerEvents = on ? 'none' : '';
  }
  renderStageSprite() {
    const g = this.game; const here = g.hinodeHere();
    if (here && !this.inVN) { this.showSprite(g.spriteForMood()); this.setEmote(MOODS[g.run.hin.mood]?.emote); }
    else if (!this.inVN) { this.showSprite(null); }
    const tag = $('#hinode-here'); tag.hidden = !here || this.inVN; tag.innerHTML = `<img src="assets/characters/hinode/v3/mini_1.png" alt=""> Hinode is here`;
    // Zo, when he's at the same place (after you've met him)
    const zh = g.zoHere(); const zs = $('#zo-sprite');
    if (zh && !this.inVN) { const url = zoSpriteUrl(g.zoSprite()); if (!zs.src.endsWith(url)) { zs.src = url; zs.classList.remove('enter'); void zs.offsetWidth; zs.classList.add('enter'); } zs.classList.toggle('chibi', g.zoSprite().startsWith('chibi/')); zs.hidden = false; }
    else if (!this.inVN) zs.hidden = true;
    $('#stage').classList.toggle('both-here', !!(zh && here && !this.inVN));
    const zt = $('#zo-here'); zt.hidden = !zh || this.inVN;
    zt.innerHTML = here && zh ? `<img src="assets/characters/zo/icons/question.png" alt=""> Hinode &amp; Zo are both here` : `<img src="assets/characters/zo/icons/neutral.png" alt=""> Zo is here`;
    zt.classList.toggle('both', !!(here && zh)); tag.classList.toggle('with-zo', !!(here && zh));
  }
  floatEffects(list) {
    const host = $('#floaters'); let i = 0;
    for (const e of list) {
      if (!e || e.v === 0 || e.v === undefined) continue;
      const el = document.createElement('div'); el.className = 'floater';
      let txt = ''; let color = 'var(--cream)';
      if (e.k === 'memory') { txt = '✿ Memory: ' + e.v; color = 'var(--gold)'; this.audio.sfx('chime'); }
      else if (e.k === 'promise') { txt = '✎ Promise made'; color = 'var(--mint)'; }
      else if (e.k === 'pref') { txt = '♪ Learned: ' + e.v; color = 'var(--sky)'; this.audio.sfx('chime'); }
      else if (e.k === 'item') { txt = e.v; color = 'var(--gold)'; }
      else if (e.k === 'stage') { this.stageUp(e.v); continue; }
      else if (typeof e.v === 'number') { const n = Math.round(e.v * 10) / 10; if (!n) continue; txt = `${n > 0 ? '+' : ''}${e.k === 'money' ? '¥' + n : n} ${e.k === 'money' ? '' : DELTA_LABEL[e.k] || e.k}`; color = e.k === 'ap' ? (n > 0 ? 'var(--pink2)' : '#ff8080') : n > 0 ? 'var(--mint)' : '#ff9a9a'; if (e.k === 'ap') this.audio.sfx(n > 0 ? 'heart' : 'down'); }
      else continue;
      el.textContent = txt; el.style.color = color; el.style.left = (38 + (i % 3) * 4) + '%'; el.style.top = (30 + i * 7) + '%'; el.style.animationDelay = (i * 0.15) + 's';
      host.appendChild(el); setTimeout(() => el.remove(), 2400); i++;
    }
    this.renderSide();
  }
  reactionFeedback(q) { /* subtle: no explicit grade shown, she reacts in dialogue */ }
  stageUp(stage) {
    this.audio.sfx('stage');
    this.toast(`♥ Relationship: ${STAGES[stage].name}!`, 'pink');
    this.renderSide();
  }
  showSummary(s) {
    if (!s) return;
    if (s.lines?.length) for (const l of s.lines) this.toast(l);
    if (s.deltas?.length) this.floatEffects(s.deltas);
    if (s.deltas?.some((d) => d.k === 'money' && d.v > 0)) this.audio.sfx('cash');
  }

  // ======================================================== render
  render(full = false) {
    if (!this.game) return;
    this.renderTop(); this.renderSide(); this.renderStatbar(); this.renderDateTile(); this.renderMono();
    const loc = this.game.run.location;
    $('#loc-tag').textContent = LOCATIONS[loc]?.name || loc;
    if (full || this.currentBg !== this.bgFor(loc)) { if (!this.inVN) this.drawBg(this.bgFor(loc)); }
    this.renderStageSprite();
    this.renderPanel();
    const run = this.game.run; const { m, d } = dateOf(run.day);
    if (!this.inVN) this.audio.music(run.slot === 2 ? 'evening' : season(run.day));
  }
  renderTop() {
    const g = this.game, run = g.run, di = g.dateInfo();
    $('#tb-date').textContent = di.date;
    $('#tb-season').textContent = SEASON_NAMES[di.season];
    $('#tb-weather').innerHTML = di.weather === 'sunny' ? `<img src="assets/ui/icons/weather_sun.png" alt="" class="wx"> Sunny` : `${WEATHER[di.weather].icon} ${WEATHER[di.weather].name}`;
    $('#tb-slots').innerHTML = SLOT_LABELS.map((l, i) => `<span class="slot-pip ${i === run.slot ? 'now' : i < run.slot ? 'past' : ''}">${['☀', '◐', '☾'][i]}<span> ${this.slotName(i)}</span></span>`).join('');
    $('#tb-money').textContent = run.money.toLocaleString();
    $('#tb-energy').textContent = Math.round(run.energy);
    $('#tb-energy-bar').style.width = run.energy + '%';
  }
  meter(label, v, max, color, ticks = [], icon = null) {
    return `<div class="meter${icon ? ' has-icon' : ''}">${icon ? `<img class="micon" src="assets/ui/icons/${icon}.png" alt="">` : ''}<span>${label}</span><span class="mbar" style="--c:${color}"><b style="width:${Math.max(0, Math.min(100, v / max * 100))}%"></b>${ticks.map((t) => `<i class="tick" style="left:${t / max * 100}%"></i>`).join('')}</span><span>${Math.floor(v)}</span></div>`;
  }
  renderSide() {
    if (!this.game) return;
    const run = this.game.run, h = run.hin, mood = MOODS[h.mood];
    this.faces.outfit = this.game.outfitId(); this.faces.setHinode($('#side-face'), faceKeyOf(null, h.mood), 'face');
    $('.hin-face').style.setProperty('--beat', (1.5 - h.stage * 0.16).toFixed(2) + 's'); $('.hin-face').dataset.stage = h.stage;
    $('#side-mood').innerHTML = `<i style="background:${mood.color}"></i>${mood.name}`;
    $('#side-stage').textContent = STAGES[h.stage].name;
    $('#side-hearts').innerHTML = [1, 2, 3, 4, 5].map((st) => `<img src="assets/ui/icons/heart.png" class="${st <= h.stage ? '' : 'off'}" alt="${st <= h.stage ? '♥' : '♡'}" title="${STAGES[st].name}">`).join('');
    const req = STAGE_REQ[h.stage + 1];
    $('#side-hin').innerHTML = this.meter('Affection', h.ap, 1000, 'var(--pink2)', req ? [req.ap] : []) + this.meter('Trust', h.trust, 100, 'var(--sky)', req ? [req.trust] : []) + this.meter('Understand', h.understanding, 100, 'var(--gold)', req?.understanding ? [req.understanding] : []);
    const chk = this.game.stageInfo();
    { const g = this.game, due = g.run.flags.ms_due; const when = due ? ((g.milestoneDue() ? 'today' : 'tomorrow') + (g.milestoneSlot(due.day) === 2 ? ' after school' : ' in the afternoon')) : 'tomorrow';
      const items = chk.missing.map((m) => `<li>${E(m)}</li>`).join('');
      const note = due?.story ? `<li class="ok">Hinode will reach out ${when}.</li>` : !chk.missing.length ? `<li class="ok">Ready! It happens ${when}.</li>` : '';
      $('#side-next div').innerHTML = h.stage >= 5 ? '<p>Together, always.</p>' : `<ul>${items}${note}</ul><small>When everything else is done, the story moment comes the next day.</small>`; }
    $('#side-stats').innerHTML = STATS.map((k) => this.meter(lang() === 'en' ? STAT_NAMES[k].slice(0, 10) : T(STAT_NAMES[k]), effStat(run, k), 100, 'var(--bar)', [], 'stat_' + k)).join('');
    $('#side-res').innerHTML = this.meter('Energy', run.energy, 100, 'var(--mint)') + this.meter('Mood', run.pmood, 100, '#ffb84d') + this.meter('Reputation', run.rep, 100, '#c0a0ff');
    $('#side-seed').textContent = `Seed ${run.seed} · Day ${run.day + 1}/${totalDays()}${run.ngPlus ? ' · NG+' + run.ngPlus : ''}`;
  }
  act_drawer() { $('#side').classList.toggle('open'); }

  renderPanel() {
    if (!this.game) return;
    const p = $('#panel');
    const f = { actions: this.panelActions, map: this.panelMap, calendar: this.panelCalendar, status: this.panelStatus, bag: this.panelBag, system: this.panelSystem }[this.tab];
    p.innerHTML = f.call(this);
    this.bindPanel(p);
  }
  bindPanel(p) {
    $$('[data-do]', p).forEach((b) => b.onclick = () => { this.audio.sfx('click'); this.action(b.dataset.do); });
    $$('[data-go]', p).forEach((b) => b.onclick = () => this.travel(b.dataset.go));
    $$('[data-gift]', p).forEach((b) => b.onclick = () => this.action('h_gift', { item: b.dataset.gift }));
    $$('[data-use]', p).forEach((b) => b.onclick = () => { const r = this.game.useItem(b.dataset.use); if (r.ok) { this.floatEffects(r.deltas); this.audio.sfx('select'); } this.render(); });
    $$('[data-stab]', p).forEach((b) => b.onclick = () => { this.statusTab = b.dataset.stab; this.audio.sfx('click'); this.renderPanel(); });
    $$('[data-photo]', p).forEach((b) => b.onclick = () => { this.audio.sfx('click'); this.openPhoto(b.dataset.photo); });
    $$('[data-cal]', p).forEach((b) => b.onclick = () => { this.calOffset += +b.dataset.cal; this.renderPanel(); });
    $$('[data-sys]', p).forEach((b) => b.onclick = () => { this.audio.sfx('click'); this['sys_' + b.dataset.sys](b); });
  }

  panelActions() {
    const g = this.game, run = g.run;
    const acts = g.actions();
    const opps = g.opportunities();
    const truant = g.schoolDay() && run.slot < 2 && !SCHOOL.has(run.location) && run.location !== 'home';
    const homeSchool = g.schoolDay() && run.slot < 2 && run.location === 'home';
    let html = `<h3><span>${E(LOCATIONS[run.location].name)} <small>— ${this.slotName(run.slot)}</small></span><button class="btn small" data-act="tab-map">Go somewhere ▸</button></h3>`;
    if (g.canSkipToEnding()) { const pv = g.endingPreview();
      html += `<button class="skip-ending" data-act="skip-ending"><span class="se-ring">💍</span><span><b>Skip to the Ending ▶</b><small>Highest stat: ${E(pv.label)} → "${E(pv.title)}"</small></span></button>`; }
    if (opps.length) html += `<div class="opps">${opps.map((o) => `<div class="opp">★ ${E(o.text)}</div>`).join('')}</div>`;
    if (truant) html += `<div class="warn">It's school hours. Doing things here counts as skipping class (−Reputation).</div>`;
    if (homeSchool) html += `<div class="warn">It's a school day — head to school (Map ▸ Asahigaoka High), or stay home and skip.</div>`;
    if (!g.schoolDay() && g.schoolOpen() && run.slot < 2 && SCHOOL.has(run.location)) html += `<div class="opp">No lessons today — the school is open for clubs, self-study and supplementary classes.</div>`;
    const hk = g.hinodeAt();
    if (!g.hinodeHere() && run.hin.stage >= 3 && LOCATIONS[hk]) html += `<div class="opp">♥ Hinode texted: "I'm at ${E(LOCATIONS[hk].name)} right now~"</div>`;
    if (g.zoHere()) { const z = ensureZo(run); html += `<div class="opp zo-note"><img src="assets/characters/zo/icons/${g.hinodeHere() ? 'question' : 'neutral'}.png" alt=""> ${g.hinodeHere() ? 'Zo is here with Hinode.' : 'Zo is here.'} He seems ${E((ZO_MOODS[z.mood] || ZO_MOODS.calm).name.toLowerCase())}.</div>`; }
    html += `<div class="act-grid">${acts.map((a) => this.actButton(a)).join('')}</div>`;
    if (!acts.some((a) => a.enabled && !a.noSlot)) html += `<p class="muted">Nothing to do here right now. Try the Map.</p>`;
    return html;
  }
  act_tab_map() { this.tab = 'map'; this.syncTabs(); this.renderPanel(); }
  actButton(a) {
    if (a.id === 'h_gift') {
      const gifts = this.game.giftable();
      if (!a.enabled) return `<button class="act hinode" disabled><b>${E(a.name)}</b><small class="why">${E(a.reason)}</small></button>`;
      return `<div class="act hinode"><b>${E(a.name)}</b><small>Doesn't use a time slot. One per day.</small><div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">${gifts.map((id) => `<button class="btn small" data-gift="${id}">${E(ITEMS[id].name)}${this.game.run.inventory[id] > 1 ? ' ×' + this.game.run.inventory[id] : ''}</button>`).join('')}</div></div>`;
    }
    const cls = a.kind === 'hinode' ? 'hinode' : a.kind === 'shop' ? 'shop' : a.kind === 'zo' ? 'zo' : '';
    return `<button class="act ${cls}" data-do="${a.id}" ${a.enabled ? '' : 'disabled'}><b>${E(a.name)}</b><small>${E(a.desc || '')}</small>${a.preview ? `<small class="pv">${E(a.preview)}${a.noSlot ? ' · free' : ''}</small>` : a.noSlot ? '<small class="pv">Doesn\'t use time</small>' : ''}${a.enabled ? '' : `<small class="why">${E(a.reason || '')}</small>`}</button>`;
  }

  /** One album photo: the place it happened (painted background) with Hinode in it, or the event CG. */
  photoScene(m) {
    if (m.cg) return `<div class="shot cg"><img src="${cgUrl(m.cg)}" alt=""></div>`;
    const ids = ['riverside', 'park', 'shrine', 'shotengai', 'station', 'library', 'rooftop', 'schoolyard', 'beach', 'classroom'];
    let h = 0; for (const ch of String(m.id || m.title || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const loc = m.bg && LOCATIONS[m.bg] ? LOCATIONS[m.bg].bg : m.bg || ids[h % ids.length];
    const day = m.day ?? 0; const e = pickBgFile(loc, { time: Math.min(m.slot ?? 1, 2), season: season(day), weather: 'sunny', seed: h });
    const faces = ['smile', 'heart', 'wink', 'open', 'calm'];
    const face = m.face || faces[h % faces.length];
    return `<div class="shot"${e ? ` style="background-image:url('${bgUrl(e.file)}')"` : ''}><img class="who" src="${faceUrl(face, 'happy')}" alt=""></div>`;
  }
  photoCard(m, i, when) {
    this._photos ||= new Map(); const key = 'p' + i + '_' + (m.id || '');
    this._photos.set(key, { m, when });
    return `<button class="ph" data-photo="${E(key)}" style="--r:${(i % 3 - 1) * 1.2}deg" title="${E(m.title)}">${this.photoScene(m)}<span class="t">${E(m.title)}</span><span class="d">${E(when)}</span></button>`;
  }
  openPhoto(key) {
    const p = this._photos?.get(key); if (!p) return; const { m, when } = p;
    this.openModal(`<div class="photo-view"><div class="ph big">${this.photoScene(m)}</div><h2>${E(m.title)}</h2><p class="muted">${E(when)}</p><p>${E(m.text)}</p></div>`);
  }

  panelMap() {
    const g = this.game; const locs = g.locations();
    const sch = g.schoolDay() ? 'Lessons today (Mon–Fri)' : g.schoolOpen() ? 'Open today for clubs & self-study' : 'Closed today (Sundays & holidays)';
    let html = `<h3><span>Where to? <small>Travelling is free — actions use time.</small></span></h3><p class="muted" style="margin:-4px 0 8px;font-size:12px">Asahigaoka High: ${sch}. School is open Monday–Saturday.</p><div class="map-areas">`;
    for (const area of AREAS) {
      const ls = locs.filter((l) => l.area === area.id); if (!ls.length) continue;
      html += `<div class="area"><h4>${E(area.name)}</h4><div class="map-grid">${ls.map((l) => `<button class="loc ${l.here ? 'here' : ''} ${l.truancy ? 'truant' : ''}" data-go="${l.id}" ${l.open ? '' : 'disabled'} title="${E(l.desc)}">${E(l.name)}${l.hinodeHint ? `<span class="heart ${l.hinodeHint === 'maybe' ? 'maybe' : ''}" title="${l.hinodeHint === 'sure' ? 'Hinode is here' : l.hinodeHint === 'hint' ? 'You heard she might be here' : 'Hinode is often here around now'}">♥${l.hinodeHint === 'maybe' ? '?' : ''}</span>` : ''}${l.zo ? '<span class="zo-pin" title="Zo is here">Z</span>' : ''}${l.opp ? '<span class="star">★</span>' : ''}<small>${l.open ? (l.here ? 'You are here' : '') : E(l.reason)}</small></button>`).join('')}</div></div>`;
    }
    html += `</div><p class="legend">♥ Hinode (♥? = where you've seen her at this time before) · ★ today's opportunity · dashed = skipping class</p>`;
    return html;
  }

  calendarMarks() {
    const run = this.game.run; const marks = {};
    const add = (d, label, cls = '') => { (marks[d] = marks[d] || []).push({ label, cls }); };
    const pub = [[dayOf(4, 4), 'Hanami'], [dayOf(4, 8), 'School starts'], [dayOf(6, 21), 'Study week'], [dayOf(7, 1), 'Exams'], [dayOf(7, 6), 'Exam results'], [dayOf(7, 7), 'Tanabata'], [dayOf(7, 20), 'Summer break'], [run.world.festivalDay, 'Summer Festival'], [dayOf(8, 28), 'Homework panic'], [dayOf(9, 1), 'Term 2'], [nthWeekday(10, 1, 6), 'Sports Day'], [nthWeekday(11, 1, 6) - 7, 'Festival prep'], [nthWeekday(11, 1, 6), 'Culture Fest'], [dayOf(11, 21), 'Study week'], [dayOf(12, 1), 'Exams'], [dayOf(12, 6), 'Exam results'], [dayOf(12, 24), 'Christmas Eve'], [dayOf(12, 25), 'Christmas party'], [dayOf(12, 31), "New Year's Eve"], [dayOf(2, 14), "Valentine's"], [dayOf(3, 1), 'Graduation'], [dayOf(3, 14), 'White Day'], [dayOf(3, 31), 'The last day']];
    if (run.world.autumnFest) pub.push([run.world.autumnFest, 'Autumn Festival']);
    if (run.flags.knows_dream) { pub.push([dayOf(2, 9), "Hinode's exam"]); }
    for (const [d, l] of pub) add(d, l);
    if (run.flags.knows_birthday) add(dayOf(1, 1), "♥ Hinode's birthday", 'bd');
    for (const p of run.promises) if (p.state === 'open') add(p.day, '✎ Promise', 'pr');
    return marks;
  }
  panelCalendar() {
    const run = this.game.run; const cur = dateOf(run.day);
    let m = cur.m + this.calOffset, y = cur.y;
    while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; }
    const firstDay = dayOf(m, 1); const marks = this.calendarMarks(); const hol = holidays();
    const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); const len = new Date(Date.UTC(y, m, 0)).getUTCDate();
    let cells = DOW.map((d) => `<div class="dow">${d}</div>`).join('');
    for (let i = 0; i < first; i++) cells += '<div class="d empty"></div>';
    for (let d = 1; d <= len; d++) {
      const di = firstDay + d - 1; const valid = di >= 0 && di < totalDays();
      const cls = [di < run.day ? 'past' : '', di === run.day ? 'today' : '', hol[di] ? 'hol' : '', breakName(di) ? 'brk' : ''].join(' ');
      cells += `<div class="d ${cls}" ${valid ? '' : 'style="opacity:.2"'}>${d}${hol[di] ? `<span class="ev" style="color:#ff9ab0">${E(hol[di])}</span>` : ''}${(marks[di] || []).map((x) => `<span class="ev ${x.cls}">${E(x.label)}</span>`).join('')}</div>`;
    }
    const upcoming = Object.entries(marks).map(([d, l]) => [+d, l]).filter(([d]) => d >= run.day).sort((a, b) => a[0] - b[0]).slice(0, 6);
    return `<div class="cal-head"><button class="btn small" data-cal="-1" ${this.calOffset <= -12 ? 'disabled' : ''}>◀</button><h3 style="margin:0">${MONTHS[m - 1]} ${y}</h3><button class="btn small" data-cal="1">▶</button></div>
      <div class="cal">${cells}</div>
      <p class="legend">Today: ${fmtDateLong(run.day)} · Blue = school break · Pink = holiday · ${run.flags.knows_birthday ? '' : "Hinode's birthday: <i>unknown — get to know her</i> · "}Day ${run.day + 1} of ${totalDays()}</p>
      <h3>Coming up</h3><div class="list">${upcoming.map(([d, l]) => `<div class="card"><span class="d">${fmtDate(d)}${d === run.day ? ' (today)' : ` (in ${d - run.day} days)`}</span>${l.map((x) => E(x.label)).join(', ')}</div>`).join('') || '<p class="muted">Nothing scheduled.</p>'}</div>`;
  }

  /** Zo's profile: what the player can actually observe — words, not hidden numbers. */
  zoProfile() {
    const run = this.game.run, z = ensureZo(run); const st = zoStatus(run);
    const known = z.memories.filter((m) => m.seen);
    const feel = (v, words) => words[Math.min(words.length - 1, Math.max(0, Math.floor(v / (100 / words.length))))];
    const where = zoLocation(run); const whereTxt = LOCATIONS[where] ? (where === run.location ? 'Here, right now.' : 'Somewhere around town.') : where === 'busy' ? 'In class.' : where === 'away' ? 'Out of town.' : 'At home.';
    return `<div class="end-grid zo-profile"><div><h3>Zo</h3><img class="zo-portrait" src="${zoBustUrl((ZO_MOODS[z.mood] || ZO_MOODS.calm).face)}" alt="Zo">
      <div class="card">Third-year · Same class as Hinode since first year · Library committee · His family runs Hondana Books. Quiet, observant, terrible at saying what he means.</div>
      <div class="card"><span class="t">You and Zo:</span> <b>${E(rivalryLabel(run))}</b><br><span class="t">He seems:</span> ${E((ZO_MOODS[z.mood] || ZO_MOODS.calm).name)}<br><span class="t">Where:</span> ${E(whereTxt)}</div>
      <h3>Hinode &amp; Zo</h3><div class="card"><span class="t">${E(ZO_STATUS[st])}</span><br>${E(zoImpression(run))}</div>
      <div class="card"><span class="t">How Zo seems around you:</span> ${E(feel(z.pz + 50, ['Cold', 'Guarded', 'Polite', 'Warm', 'Like a friend']))}<br><span class="t">Rivalry:</span> ${E(feel(z.tension, ['Calm', 'A little tense', 'Tense', 'Very tense']))}<br><span class="t">His confidence:</span> ${E(feel(z.conf, ['Shaky', 'Quiet', 'Steady', 'Sure of himself']))}</div></div>
      <div><h3>Moments you know about</h3><div class="list">${known.slice().reverse().map((m) => `<div class="card"><span class="d">${fmtDate(m.day)}</span><span class="t">${E(m.title)}</span><br>${E(m.text)}</div>`).join('') || '<p class="muted">You don\'t know much about him yet.</p>'}</div>
      ${z.news.length ? `<h3>Things you heard</h3><div class="list">${z.news.slice().reverse().map((n) => `<div class="card"><span class="d">${fmtDate(n.day)}</span>${E(n.text)}</div>`).join('')}</div>` : ''}</div></div>`;
  }
  panelStatus() {
    const run = this.game.run; const t = this.statusTab;
    const tabs = [['hinode', 'Hinode'], ...(ensureZo(run).met ? [['zo', 'Zo']] : []), ['memories', 'Memories'], ['album', 'Album'], ['diary', 'Diary'], ['promises', 'Promises'], ['log', 'Dialogue Log'], ['runs', 'Past Runs']];
    let html = `<div class="tabs">${tabs.map(([id, n]) => `<button data-stab="${id}" class="${t === id ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (t === 'hinode') {
      const h = run.hin; const hist = h.moodHist.slice(-8).reverse();
      const prefs = Object.entries(PREFS).map(([k, p]) => `<div class="card"><span class="t">${E(p.label)}:</span> ${run.knownPrefs[k] ? E(p.value) : '<span class="muted">???</span>'}</div>`).join('');
      const sched = Object.entries(run.knownSchedule).slice(-8).map(([k, l]) => { const [type, slot, dow] = k.split('|'); return `<div class="card">${type === 'school' ? DOW[+dow] + ' (school)' : type === 'sat' ? 'Saturday' : type === 'sun' ? 'Sunday' : 'Days off'} ${SLOT_LABELS[+slot]} → ${E(LOCATIONS[l]?.name || l)}</div>`; }).join('');
      html += `<div class="end-grid"><div><h3>Hinode Kurosaki</h3><img src="assets/characters/hinode/reference_original.png" alt="Hinode Kurosaki" style="width:132px;float:right;margin:0 0 6px 8px;border:2px solid var(--pink);background:var(--cream);image-rendering:auto"><div class="card">Third-year · Photo Club president · Daughter of the Kurosaki-do sweets shop.<br>Stage: <b>${STAGES[h.stage].name}</b> · Times together: ${h.met} · Dates: ${h.dates}<br>Understanding: ${Math.round(h.understanding)} (how well your words fit her mood lately)</div>
        <h3>Recent moods</h3><div class="list">${hist.map((x) => `<div class="card"><span class="d">${fmtDate(x.day)} ${SLOT_LABELS[x.slot] || ''}</span><i style="display:inline-block;width:8px;height:8px;background:${MOODS[x.mood].color};margin-right:6px"></i>${MOODS[x.mood].name}</div>`).join('') || '<p class="muted">—</p>'}</div></div>
        <div><h3>What you know about her</h3><div class="list">${prefs}</div><h3>Where you've seen her</h3><div class="list">${sched || '<p class="muted">You haven\'t learned her routine yet.</p>'}</div></div></div>`;
    }
    if (t === 'zo') html += this.zoProfile();
    if (t === 'memories') {
      const s = memorySummary(run);
      html += `<p class="muted">She remembers ${s.total} things about your year together.</p>`;
      for (const [cat, name] of Object.entries(MEM_CATS)) {
        const ms = run.memories.filter((m) => m.cat === cat); if (!ms.length) continue;
        html += `<h3>${E(name)} <small>${ms.length}</small></h3><div class="list">${ms.slice().reverse().map((m) => `<div class="card"><span class="d">${fmtDate(m.day)}</span><span class="t">${E(m.title)}</span><br>${E(m.text)}</div>`).join('')}</div>`;
      }
      if (!run.memories.length) html += '<p class="muted">No memories yet. Go find her.</p>';
    }
    if (t === 'album') {
      const ms = run.memories.filter((m) => m.album);
      html += `<p class="muted">${ms.length} photos this year — click a photo to look at it. (${Object.keys(this.meta.album).length} collected across all runs — see Memories &amp; Unlocks.)</p><div class="album">${ms.map((m, i) => this.photoCard(m, i, fmtDate(m.day))).join('') || '<p class="muted">No photos yet. Special moments with Hinode end up here.</p>'}</div>`;
    }
    if (t === 'diary') html += `<div class="list">${run.diary.slice().reverse().slice(0, 120).map((d) => `<div class="diary-entry"><span class="dd">${E(d.date)}</span>${E(d.text)}</div>`).join('') || '<p class="muted">Your diary is empty. It fills in at the end of each day.</p>'}</div>`;
    if (t === 'promises') html += `<div class="list">${run.promises.slice().reverse().map((p) => `<div class="card"><span class="d">${fmtDate(p.day)} · ${p.state === 'open' ? '<b style="color:var(--mint)">Open</b>' : p.state === 'kept' ? 'Kept ♥' : '<b style="color:var(--red)">Broken</b>'}</span>${E(p.text)}</div>`).join('') || '<p class="muted">No promises yet.</p>'}</div>`;
    if (t === 'log') html += `<div class="list">${run.history.slice(-80).reverse().map((l) => `<div class="card"><span class="t">${E(l.speaker)}</span> ${E(l.text)}</div>`).join('') || '<p class="muted">—</p>'}</div>`;
    if (t === 'runs') html += this.runsTable();
    return html;
  }
  runsTable() {
    const runs = this.meta.runs;
    if (!runs.length) return '<p class="muted">No completed runs yet. Finish a year to compare runs here.</p>';
    return `<table class="cmp"><tr><th>#</th><th>Seed</th><th>Ending</th><th>Stage</th><th>♥</th><th>Trust</th><th>Dates</th><th>Memories</th><th>Stats</th><th>★</th></tr>${runs.map((r) => `<tr><td>${r.n}</td><td>${E(r.seed)}</td><td>${E(ENDINGS[r.ending]?.subtitle || r.ending)}</td><td>${r.stage}</td><td>${r.ap}</td><td>${r.trust}</td><td>${r.dates}</td><td>${r.memories}</td><td>${STATS.map((k) => Math.round(r.stats[k])).join('/')}</td><td>${r.starsEarned}</td></tr>`).join('')}</table>`;
  }

  panelBag() {
    const run = this.game.run; const inv = Object.entries(run.inventory).filter(([, n]) => n > 0);
    const tierTxt = (id) => { const it = ITEMS[id]; if (!it.gift) return ''; if (it.pref && run.knownPrefs[it.pref]) return `<span class="tier-${it.gift}">${{ love: 'She loves this ♥', like: 'She likes this', neutral: 'She\'s indifferent', dislike: 'She hates this!' }[it.gift]}</span>`; return '<span class="muted">Gift — her reaction unknown</span>'; };
    let html = `<h3>Bag <small>¥${run.money.toLocaleString()}</small></h3><div class="items">${inv.map(([id, n]) => `<div class="item"><b>${E(ITEMS[id].name)} ×${n}</b><small>${E(ITEMS[id].desc)}</small>${tierTxt(id)}<div class="row">${ITEMS[id].use ? `<button class="btn small" data-use="${id}">Use</button>` : ''}${ITEMS[id].gift && this.game.hinodeHere() ? `<button class="btn small" data-gift="${id}" ${run.hin.giftsToday ? 'disabled' : ''}>Give to Hinode</button>` : ''}</div></div>`).join('') || '<p class="muted">Empty. Shops are on the Map.</p>'}</div>`;
    if (run.outfits.length) html += `<h3>Wardrobe</h3><div class="items">${run.outfits.map((id) => `<div class="item"><b>${E(ITEMS[id].name)}</b><small>${E(ITEMS[id].desc)}</small></div>`).join('')}</div>`;
    return html;
  }

  panelSystem() {
    const run = this.game.run; const s = this.meta.settings;
    return `<h3 class="sys-head">System Menu</h3>
      <div class="act-grid">
        <button class="act sys" data-sys="save" style="--ico:url(../assets/ui/icons/menu_save.png)"><b>Save Game</b><small>5 manual slots + automatic saving</small></button>
        <button class="act sys" data-sys="load" style="--ico:url(../assets/ui/icons/menu_load.png)"><b>Load Game</b><small>Restore a save slot</small></button>
        <button class="act sys" data-sys="export" style="--ico:url(../assets/ui/icons/letter.png)"><b>Export JSON</b><small>Download run + unlocks as a file</small></button>
        <button class="act sys" data-sys="import" style="--ico:url(../assets/ui/icons/gift.png)"><b>Import JSON</b><small>Load an exported file</small></button>
        <button class="act sys" data-sys="settings" style="--ico:url(../assets/ui/icons/menu_settings.png)"><b>Settings</b><small>Volume, text speed, auto-play</small></button>
        <button class="act sys" data-sys="help" style="--ico:url(../assets/ui/icons/book.png)"><b>How to Play</b><small>Rules & tips</small></button>
        <button class="act sys" data-sys="title" style="--ico:url(../assets/ui/icons/menu_quit.png)"><b>Return to Title</b><small>Progress is autosaved</small></button>
      </div>
      <p class="muted" style="margin-top:12px">Seed <b>${E(run.seed)}</b> — share it to replay the same year. Background: ${E(BACKGROUNDS.find((b) => b.id === run.background)?.name || '')}. Year traits: ${run.world.traits.map((t) => E(TRAITS.find((x) => x.id === t).name)).join(', ')}.<br>Autosaves at the start of every time slot. ${navigator.serviceWorker?.controller ? 'Offline play is ready.' : ''}</p>`;
  }
  sys_save() { this.openSlots('save'); }
  sys_load() { this.openSlots('load'); }
  sys_settings() { this.openSettings(); }
  sys_title() { Save.autosave(this.game.run); this.game = null; this.particles.set(null); this.showTitle(); }
  sys_export() { this.doExport(); }
  sys_import() { this.openImport(); }
  sys_help() { this.openHelp(); }

  // ======================================================== modals
  openModal(html, onBind) {
    $('#modal .modal-body').innerHTML = html; $('#modal').hidden = false;
    if (onBind) onBind($('#modal .modal-body'));
    return new Promise((res) => { this._modalResolve = res; });
  }
  closeModal() { $('#modal').hidden = true; const r = this._modalResolve; this._modalResolve = null; if (r) r(); }
  showDiary(entry) {
    this.audio.sfx('page');
    return this.openModal(`<h2>Diary — ${E(entry.date)}</h2><div class="diary-entry">${E(entry.text)}</div><div class="row-end"><label class="muted" style="font-size:12px"><input type="checkbox" id="dia-off"> Don't show nightly</label><button class="btn primary" data-act="close-modal">Sleep ▶</button></div>`, (b) => {
      b.querySelector('#dia-off').onchange = (e) => { this.meta.settings.diaryPopup = !e.target.checked; Save.saveMeta(this.meta); };
    });
  }
  showLog() {
    const run = this.game.run;
    this.openModal(`<h2>Dialogue Log</h2><div class="list">${run.history.slice(-60).map((l) => `<div class="card"><span class="t">${E(l.speaker)}</span> ${E(l.text)}</div>`).join('')}</div>`, (b) => { b.parentElement.scrollTop = b.parentElement.scrollHeight; });
  }
  openShop(loc) {
    const render = (b) => {
      const items = this.game.shopItems(loc);
      b.innerHTML = `<h2>${E(LOCATIONS[loc].name)} — Shop</h2><p class="muted">Wallet: ¥${this.game.run.money.toLocaleString()} · Shopping doesn't use time.${this.game.hasOpp('sale') && loc === 'shotengai' ? ' <b style="color:var(--gold)">SALE today!</b>' : ''}</p>
      <div class="items">${items.map((it) => `<div class="item"><b>${E(it.name)}</b><small>${E(it.desc)}</small>${it.gift && it.pref && this.game.run.knownPrefs[it.pref] ? `<small class="tier-${it.gift}">${it.gift === 'love' ? 'Hinode loves this ♥' : it.gift === 'dislike' ? 'Hinode hates this!' : 'Hinode likes this'}</small>` : ''}<div class="row"><span class="price">¥${it.price.toLocaleString()}</span><button class="btn small" data-buy="${it.id}" ${it.canBuy ? '' : 'disabled'}>${it.owned ? 'Owned' : it.locked ? 'Not yet…' : 'Buy'}</button></div></div>`).join('') || '<p class="muted">Nothing for sale this season.</p>'}</div>`;
      $$('[data-buy]', b).forEach((x) => x.onclick = () => { const r = this.game.buy(x.dataset.buy); if (r.ok) { this.audio.sfx('cash'); this.toast(`Bought ${r.item.name}.`); } else { this.audio.sfx('error'); this.toast(r.reason); } render(b); this.render(); });
    };
    this.openModal('', render);
  }
  openSlots(mode) {
    const render = (b) => {
      let html = `<h2>${mode === 'save' ? 'Save Game' : 'Load Game'}</h2><div class="slots">`;
      if (mode === 'load') { const a = Save.hasAuto(); html += `<div class="slotrow"><div class="info"><b>Autosave</b><br><small>${a ? 'Latest automatic save' : 'Empty'}</small></div><button class="btn small" data-load="auto" ${a ? '' : 'disabled'}>Load</button></div>`; }
      for (let i = 1; i <= Save.SLOT_COUNT; i++) {
        const info = Save.slotInfo(i);
        const desc = !info ? 'Empty' : info.corrupted || !info.ok ? '<span style="color:var(--red)">Corrupted save</span>' : `${fmtDate(info.day)} · ${STAGES[info.stage]?.name} · Seed ${E(info.seed)}<br><small>${new Date(info.savedAt).toLocaleString()}</small>`;
        html += `<div class="slotrow"><div class="info"><b>Slot ${i}</b><br><small>${desc}</small></div>${mode === 'save' ? `<button class="btn small" data-save="${i}">Save</button>` : `<button class="btn small" data-load="${i}" ${info && info.ok ? '' : 'disabled'}>Load</button>`}${info ? `<button class="btn small" data-del="${i}">✕</button>` : ''}</div>`;
      }
      b.innerHTML = html + '</div>';
      $$('[data-save]', b).forEach((x) => x.onclick = () => { Save.saveSlot(+x.dataset.save, this.game.run, fmtDate(this.game.run.day)); this.audio.sfx('select'); this.toast('Saved to slot ' + x.dataset.save); render(b); });
      $$('[data-del]', b).forEach((x) => x.onclick = () => { if (x.dataset.armed) { Save.deleteSlot(+x.dataset.del); this.toast('Slot deleted.'); render(b); } else { x.dataset.armed = '1'; x.textContent = 'Delete? Click again'; setTimeout(() => { if (x.isConnected) { delete x.dataset.armed; x.textContent = '✕'; } }, 3000); } });
      $$('[data-load]', b).forEach((x) => x.onclick = () => {
        try { const env = x.dataset.load === 'auto' ? Save.loadAuto()?.env : Save.loadSlot(+x.dataset.load); if (!env) throw new Error('Empty'); this.closeModal(); this.startRun(env.data, false); this.toast('Loaded.'); }
        catch (e) { this.audio.sfx('error'); this.toast('Could not load this save — it appears to be damaged.'); console.warn(e.message); }
      });
    };
    this.openModal('', render);
  }
  doExport() {
    const text = Save.exportAll(this.game?.run || null, this.meta);
    try { const blob = new Blob([text], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `hinode-save-${this.game?.run.seed || 'meta'}-day${(this.game?.run.day ?? 0) + 1}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); } catch {}
    this.openModal(`<h2>Export</h2><p class="muted">A file download has started. You can also copy this text:</p><textarea class="io" readonly>${E(text)}</textarea>`);
  }
  openImport() {
    this.openModal(`<h2>Import Save</h2><p class="muted">Choose an exported .json file, or paste its contents.</p><input type="file" id="imp-file" accept=".json,application/json"><textarea class="io" id="imp-text" placeholder="Paste save JSON here"></textarea><div class="row-end"><button class="btn primary" id="imp-go">Import</button></div>`, (b) => {
      b.querySelector('#imp-file').onchange = async (e) => { const f = e.target.files[0]; if (f) b.querySelector('#imp-text').value = await f.text(); };
      b.querySelector('#imp-go').onclick = () => {
        try {
          const r = Save.importAll(b.querySelector('#imp-text').value);
          if (r.meta) { this.meta = { ...r.meta, settings: this.meta.settings }; Save.saveMeta(this.meta); }
          this.closeModal();
          if (r.run) { this.startRun(r.run, false); this.toast('Save imported.'); } else { this.toast('Unlocks imported.'); this.showTitle(); }
        } catch (e) { this.audio.sfx('error'); this.toast('Import failed — this file is damaged, incomplete or not a Hinode save.'); console.warn('Import failed:', e.message); }
      };
    });
  }
  openSettings() {
    const s = this.meta.settings;
    this.openModal(`<h2>Settings</h2><div class="settings-grid">
      <span>Music</span><input type="range" min="0" max="1" step="0.05" data-set="music" value="${s.music}">
      <span>Sound effects</span><input type="range" min="0" max="1" step="0.05" data-set="sfx" value="${s.sfx}">
      <span>Ambience</span><input type="range" min="0" max="1" step="0.05" data-set="ambience" value="${s.ambience}">
      <span>Mute all</span><input type="checkbox" data-set="muted" ${s.muted ? 'checked' : ''}>
      <span>Text speed</span><input type="range" min="10" max="58" step="1" data-set="textSpeed" value="${s.textSpeed}">
      <span>Auto-play delay</span><input type="range" min="600" max="4000" step="100" data-set="autoDelay" value="${s.autoDelay}">
      <span>Nightly diary popup</span><input type="checkbox" data-set="diaryPopup" ${s.diaryPopup !== false ? 'checked' : ''}>
      <span>Language / ภาษา</span><select data-set="lang" data-noi18n>${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${k === lang() ? 'selected' : ''}>${v.native}</option>`).join('')}</select>
      <span>New-day calendar page</span><input type="checkbox" data-set="dayCard" ${s.dayCard !== false ? 'checked' : ''}>
    </div><p class="muted">Keyboard: Space/Enter advance · 1–9 choose · hold Ctrl to fast-forward · Esc closes windows.</p>`, (b) => {
      $$('[data-set]', b).forEach((i) => i.oninput = () => { const k = i.dataset.set; if (k === 'lang') return this.setLanguage(i.value); s[k] = i.type === 'checkbox' ? i.checked : +i.value; this.audio.apply(); Save.saveMeta(this.meta); });
    });
  }
  openHelp() {
    this.openModal(`<h2>How to Play</h2><div class="list">
      <div class="card"><span class="t">One year, three moments a day.</span> From April 1st to March 31st, each day has a Morning, an Afternoon and an After School slot (called Evening on days off). Pick a place on the Map (free), then an action (uses the time slot).</div>
      <div class="card"><span class="t">School.</span> Asahigaoka High is open Monday–Saturday. On term weekdays, mornings and afternoons are lessons (skipping costs Reputation). Saturdays and school breaks are free: clubs, self-study and extra lessons — and Hinode often drops by the photo club room.</div>
      <div class="card"><span class="t">Find Hinode.</span> She has her own routine — her club, her family's shop, her favourite haunts. The Map marks places you've seen her before. She is never everywhere.</div>
      <div class="card"><span class="t">Read her mood.</span> Affection is how close she feels; Mood is how she feels <i>right now</i>. Teasing works when she's playful and backfires when she's tired. <b>Understanding</b> measures how well your recent words fit her mood — every relationship stage needs it.</div>
      <div class="card"><span class="t">Remember what matters.</span> Learn her favourites, keep your promises, remember her birthday. She remembers too.</div>
      <div class="card"><span class="t">Five stages.</span> Acquaintances → Crush → Dating → Engaged → Married. Each stage needs Affection, Trust, Understanding, sometimes stats or items, and a story moment you can't skip.</div>
      <div class="card"><span class="t">Zo, the rival.</span> Hinode's quiet classmate has his own routine, his own feelings and his own story with her. Talk with him, study together, challenge him, or keep your distance — he can become a friend, a rival, or both. If you drift away from Hinode, he may be there when you aren't. She makes her own choice in the end, based on everything that happened. Zo's places show as <b>Z</b> on the Map; his profile is under Status ▸ Zo.</div>
      <div class="card"><span class="t">Roguelite.</span> Every year has a seed: different traits, schedules, weather, hidden stories. Finish a year to earn Memory Stars and buy New Game+ unlocks.</div>
    </div>`);
  }
  openMeta() {
    const render = (b) => {
      const m = this.meta;
      b.innerHTML = `<h2>Memories &amp; Unlocks</h2><p>Memory Stars: <b style="color:var(--gold)">★ ${m.stars}</b> · Years completed: ${m.totalRuns || 0}</p>
      <h3>New Game+ Unlocks</h3><div class="items">${NGPLUS_UNLOCKS.map((u) => { const lvl = m.unlocks[u.id] || 0; const c = unlockCost(u.id, m); return `<div class="item"><b>${E(u.name)} ${u.max > 1 ? `(${lvl}/${u.max})` : lvl ? '✓' : ''}</b><small>${E(u.desc)}</small><div class="row"><span class="price">${c == null ? 'Maxed' : '★ ' + c}</span><button class="btn small" data-unlock="${u.id}" ${c != null && m.stars >= c ? '' : 'disabled'}>Unlock</button></div></div>`; }).join('')}</div>
      <h3>Endings (${ENDING_ORDER.filter((id) => m.endingsSeen[id]).length - (m.endingsSeen.marriage ? 1 : 0) + Object.keys(m.marriageSeen || {}).length}/12)</h3><div class="list">${ENDING_ORDER.map((id) => id === 'marriage'
        ? Object.entries(MARRIAGE_VARIANTS).map(([k, v]) => `<div class="card">${m.marriageSeen?.[k] ? `<span class="t">Marriage Ending · ${E(v.stat)}</span> — "${E(v.title)}" ×${m.marriageSeen[k]}` : `<span class="muted">??? — Marriage Ending · ${E(v.stat)} highest</span>`}</div>`).join('')
        : `<div class="card">${m.endingsSeen[id] ? `<span class="t">${E(ENDINGS[id].subtitle)}</span> — "${E(ENDINGS[id].title)}" ×${m.endingsSeen[id]}` : '<span class="muted">??? — not yet seen</span>'}</div>`).join('')}</div>
      <h3>Album across all years</h3><div class="album">${Object.entries(m.album).map(([id, a], i) => this.photoCard({ ...a, id }, i, 'Year ' + a.firstRun)).join('') || '<p class="muted">Complete a year to fill the album.</p>'}</div>
      <h3>Past runs</h3>${this.runsTable()}
      <div class="row-end"><button class="btn" data-sys2="exportmeta">Export unlocks</button></div>`;
      $$('[data-unlock]', b).forEach((x) => x.onclick = () => { if (buyUnlock(m, x.dataset.unlock)) { this.audio.sfx('chime'); Save.saveMeta(m); render(b); } });
      const ex = b.querySelector('[data-sys2=exportmeta]'); if (ex) ex.onclick = () => this.doExport();
      $$('[data-photo]', b).forEach((x) => x.onclick = () => { this.audio.sfx('click'); this.openPhoto(x.dataset.photo); });
    };
    this.openModal('', render);
  }

  // ======================================================== ending
  async ending() {
    const g = this.game, run = g.run;
    if (run.finished && run.ending) { return this.showEndingScreen(endingFor(run, run.ending), run.ending, null); }
    const ed = g.finishRun();
    const id = run.ending;
    this.audio.music(ed.music || 'bittersweet');
    await this.vn.play({ script: { id: 'ending_' + id, lines: ed.lines }, meta: { type: 'ending', consume: false, bg: ed.lines[0]?.bg } }, g);
    const rec = recordRun(this.meta, run, id);
    Save.saveMeta(this.meta); Save.clearAuto();
    this.showEndingScreen(ed, id, rec);
  }
  showEndingScreen(ed, id, rec) {
    const run = this.game.run; const s = memorySummary(run);
    this.show('screen-ending');
    const kept = run.promises.filter((p) => p.state === 'kept').length, broken = run.promises.filter((p) => p.state === 'broken').length;
    const gifts = run.memories.filter((m) => m.cat === 'gift').length;
    $('#screen-ending').innerHTML = `<div class="end-wrap">
      <div class="end-hero pixel-frame"><canvas id="end-bg" width="320" height="180"></canvas>${ed.cg ? `<img class="end-cg" src="${cgUrl(ed.cg)}" alt="">` : `<img src="${spriteUrl(id === 'missed' ? 'outfits/uniform_back' : ({ marriage: 'h5/new-year-kimono/soft-smile_full', engaged: 'h5/winter-outdoor/happy_full', dating: 'h5/casual-photo-outfit/happy_full', first_love: 'h5/summer-student/soft-smile_full', good_friends: 'h5/casual-uniform/happy_full', zo_route: 'h5/winter-student/soft-smile_full', mutual: 'h5/casual-photo-outfit/teasing_full' }[id] || 'h5/summer-student/neutral_full'))}" alt="">`}${['zo_route', 'mutual'].includes(id) ? `<img class="end-zo" src="assets/characters/zo/body/${id === 'zo_route' ? 'front' : 'front2'}.png" alt="Zo">` : ''}</div>
      <div class="end-title"><div class="sub">${E(lang() === 'en' ? ed.subtitle.toUpperCase() : T(ed.subtitle))}</div><div class="main">${E(ed.title)}</div><div class="muted">${E(run.playerName)} & Hinode · Seed ${E(run.seed)}${run.ngPlus ? ' · NG+' + run.ngPlus : ''}</div></div>
      <div class="end-grid">
        <div class="pixel-frame" style="padding:12px"><h3>Final statistics</h3>${STATS.map((k) => this.meter(STAT_NAMES[k], effStat(run, k), 100, 'var(--pink2)')).join('')}${this.meter('Affection', run.hin.ap, 1000, 'var(--pink2)')}${this.meter('Trust', run.hin.trust, 100, 'var(--sky)')}${this.meter('Understanding', run.hin.understanding, 100, 'var(--gold)')}
          <div class="card" style="margin-top:8px">Stage: ${STAGES[run.hin.stage].name}<br>Times together: ${run.hin.met} · Dates: ${run.hin.dates}<br>Gifts she treasured: ${gifts}<br>Promises kept: ${kept} · broken: ${broken}<br>Money left: ¥${run.money.toLocaleString()}<br>Preferences learned: ${Object.keys(run.knownPrefs).length}/${Object.keys(PREFS).length}</div></div>
        <div class="pixel-frame" style="padding:12px"><h3>Run summary</h3><div class="list">${s.top.map((m) => `<div class="card"><span class="d">${m.date}</span><span class="t">${E(m.title)}</span><br>${E(m.text)}</div>`).join('')}</div>
          ${rec ? `<p style="color:var(--gold)">${E(Tf('★ +{0} Memory Stars (total {1})', rec.stars, this.meta.stars))}</p>` : ''}</div>
      </div>
      <div class="row-end" style="justify-content:center"><button class="btn" data-act="end-meta">Spend Memory Stars</button><button class="btn primary" data-act="end-ngplus">New Game+ ▶</button><button class="btn" data-act="end-title">Title</button></div>
    </div>`;
    drawBackground($('#end-bg').getContext('2d'), ed.bg, { time: ed.bg === 'station_night' ? 3 : 2, season: 'spring', seed: 5 });
  }
  act_end_meta() { this.openMeta(); }
  act_end_ngplus() { this.game = null; this.showNewGame(); }
  act_end_title() { this.game = null; this.showTitle(); }

  // ======================================================== misc
  /** "Rival event" banner that slides across the scene when a Zo story event begins. */
  rivalBanner(title) {
    const el = document.createElement('div'); el.className = 'rival-banner';
    el.innerHTML = `<img src="assets/characters/zo/icons/exclaim.png" alt=""><span><small>Rival Event</small><b></b></span>`;
    el.querySelector('b').textContent = title; $('#stage').appendChild(el); this.audio.sfx('select');
    setTimeout(() => el.remove(), 2600);
  }
  // TokiMemo-style result panel (exam scores, race results, date impressions). Click / Enter / Space to continue.
  showCard(card, fast = false) {
    const tx = (x) => (Array.isArray(x) ? Tf(...x) : T(String(x ?? '')));
    const el = document.createElement('div'); el.className = 'result-card' + (card.kind ? ' rc-' + card.kind : '');
    const rows = (card.rows || []).map((r) => {
      const v = Number(r.value) || 0; const pct = Math.max(0, Math.min(100, (Math.abs(v) / (r.max || 100)) * 100));
      const shown = r.show != null ? tx(r.show) : (v > 0 && card.signed ? '+' : '') + v;
      return `<div class="rc-row${v < 0 ? ' neg' : ''}"><span class="rc-l">${E(tx(r.label))}</span><span class="rc-bar"><i style="--w:${pct}%"></i></span><b class="rc-v">${E(shown)}</b></div>`;
    }).join('');
    const hearts = card.hearts != null ? `<div class="rc-hearts">${[0, 1, 2, 3, 4].map((i) => `<span class="${i < card.hearts ? 'on' : ''}" style="--d:${0.5 + i * 0.12}s">♥</span>`).join('')}</div>` : '';
    const total = card.total ? `<div class="rc-total"><span>${E(tx(card.total.label))}</span><b>${E(card.total.show != null ? tx(card.total.show) : String(card.total.value) + (card.total.max ? ' / ' + card.total.max : ''))}</b></div>` : '';
    el.innerHTML = `<div class="rc-box"><div class="rc-title">${E(tx(card.title))}</div>${card.sub ? `<div class="rc-sub">${E(tx(card.sub))}</div>` : ''}
      <div class="rc-rows">${rows}</div>${total}${hearts}${card.verdict ? `<div class="rc-verdict">${E(tx(card.verdict))}</div>` : ''}<div class="rc-next">▶ ${E(T('Continue'))}</div></div>`;
    $('#stage').appendChild(el); this.audio.sfx('select');
    requestAnimationFrame(() => el.classList.add('in'));
    return new Promise((resolve) => {
      let ready = false; setTimeout(() => { ready = true; }, fast ? 150 : 900);
      const done = (e) => { if (!ready) return; if (e.type === 'keydown' && !['Enter', ' ', 'z', 'Z'].includes(e.key)) return; e.preventDefault?.(); window.removeEventListener('keydown', done); el.remove(); this.audio.sfx('select'); resolve(); };
      el.addEventListener('click', done); window.addEventListener('keydown', done);
      if (fast) setTimeout(() => { ready = true; done({ type: 'click' }); }, 500);
    });
  }
  toast(text, cls = '') { const el = document.createElement('div'); el.className = 'toast ' + cls; el.innerHTML = `<span class="toast-title">Notification</span><span class="toast-text"></span>`; el.querySelector('.toast-text').textContent = text; $('#toasts').appendChild(el); setTimeout(() => el.remove(), 3200); }
  async fade(on) { $('#fade').classList.toggle('on', on); await wait(on ? 380 : 250); }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
