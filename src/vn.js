// Visual-novel presenter: typewriter, click/keys to advance, choices, log, skip, fast-forward, auto-play.
import { wordsOf, T, lang } from './i18n.js';
import { MOODS } from './config.js';
import { zoFaceUrl, zoFace } from './zo.js';
import { ZO_EVENT_TITLES } from './content/zo_events.js';
import { runMinigame } from './minigames.js';

const BASE = 'assets/characters/hinode/';
// Character sheet 5 (current): 7 outfits x 8 expressions of full-body pixel art, cut into a stage bust, a portrait
// and a full-body sprite, each with blink (b2) and talk (t) frames — see tools/sheet5 and assets/characters/hinode/h5.
export const H5_EXPR = ['neutral', 'soft-smile', 'teasing', 'happy', 'worried', 'sad', 'annoyed', 'surprised'];
export const H5_FRAMES = Object.fromEntries(H5_EXPR.map((e) => [e, e === 'happy' ? ['t'] : ['b2', 't']]));
// the 16 expression keys the story uses -> the 8 drawn expressions
const H5_OF = { neutral: 'neutral', smile: 'soft-smile', happy: 'happy', laugh: 'happy', wink: 'happy', open: 'surprised', curious: 'surprised', sad: 'sad', angry: 'annoyed',
  shy: 'soft-smile', blush: 'worried', love: 'soft-smile', sleepy: 'sad', gloom: 'worried', giggle: 'happy', tease: 'teasing' };
export const h5Expr = (faceKey) => H5_OF[faceKey] || (H5_EXPR.includes(faceKey) ? faceKey : 'neutral');
export const h5Url = (outfit, expr, kind, frame = '') => BASE + 'h5/' + outfit + '/' + expr + (frame ? '_' + frame : '') + '_' + kind + '.webp';
// Character sheet 4 (upscaled and cleaned): 16 expressions, each with blink and talk frames (h4/faces.json).
export const FACE_FILES = ['neutral', 'smile', 'happy', 'laugh', 'wink', 'open', 'curious', 'sad', 'angry', 'shy', 'blush', 'love', 'sleepy', 'gloom', 'giggle', 'tease'];
// which extra frames exist for each face: b2 = eyes closed (blink), t = mouth moved (talking)
export const FACE_FRAMES = { neutral: ['b2', 't'], smile: ['b2', 't'], happy: ['b2', 't'], laugh: ['t'], wink: ['t'], open: ['b2', 't'], curious: ['b2', 't'], sad: ['b2', 't'], angry: ['b2', 't'], shy: ['b2', 't'], blush: ['b2', 't'], love: ['t'], sleepy: ['t'], gloom: ['b2', 't'], giggle: ['t'], tease: ['b2', 't'] };
const FACE_ALIAS = {
  awkward: 'shy', nervous: 'blush', worried: 'sad', thinking: 'curious', shocked: 'open', hurt: 'sad', conflicted: 'gloom',
  playful: 'tease', teasing: 'tease', grin: 'laugh',
  wink_heart: 'wink', excited: 'happy',
  surprised: 'open',
  annoyed: 'angry', embarrassed: 'blush', flustered: 'blush', sulk: 'angry',
  calm: 'smile', tired: 'sleepy', doze: 'sleepy',
  teary: 'sad', cry: 'sad',
  jealous: 'gloom',
  heart: 'love', romantic: 'love',
  // the sheet-3 names still used by older content and saves
  v3_neutral: 'neutral', v3_wink: 'wink', v3_smile: 'smile', v3_open: 'open', v3_angry: 'angry', v3_calm: 'shy', v3_sleepy: 'sad', v3_gloom: 'gloom', v3_heart: 'love',
};
// Text animation follows how Hinode feels in this line (her face first, then her mood).
const FEEL = {
  happy: ['happy', 'smile', 'wink', 'wink_heart', 'grin', 'laugh', 'giggle', 'v3_smile', 'v3_wink'],
  playful: ['playful', 'tease', 'teasing'],
  excited: ['excited', 'open'],
  surprised: ['surprised'],
  curious: ['curious'],
  angry: ['angry', 'annoyed', 'sulk', 'v3_angry'],
  shy: ['shy', 'blush', 'embarrassed', 'flustered'],
  sad: ['sad', 'teary', 'cry', 'gloom', 'v3_sleepy', 'v3_gloom'],
  jealous: ['jealous'],
  tired: ['tired', 'sleepy', 'doze'],
  love: ['love', 'heart', 'romantic', 'v3_heart'],
};
// extra Hinode faces used in the rival scenes, and Zo's own faces
Object.assign(FEEL, {});
const FEEL_EXTRA = { awkward: 'shy', nervous: 'shy', worried: 'sad', thinking: 'curious', shocked: 'surprised', hurt: 'sad', conflicted: 'shy', tease: 'playful' };
const ZO_FEEL = { neutral: 'calm', serious: 'calm', surprised: 'surprised', worried: 'sad', shocked: 'surprised', smile: 'happy', irritated: 'angry', calm: 'calm', flustered: 'shy', annoyed: 'angry', stern: 'calm', nervous: 'shy', gentle: 'love', awkward: 'shy', glance: 'shy', sulk: 'jealous', lookaway: 'shy', turn: 'calm', thinking: 'curious', hurt: 'sad', content: 'happy' };
const FEEL_OF = {}; for (const [k, list] of Object.entries(FEEL)) for (const f of list) FEEL_OF[f] = k;
export function feelingOf(face, mood) { return FEEL_OF[face] || FEEL_EXTRA[face] || FEEL_OF[mood] || FEEL_OF[faceKey(face, mood)] || 'calm'; }
// typing speed multiplier and pauses per feeling
const FEEL_SPEED = { excited: 1.6, angry: 1.4, surprised: 1.5, playful: 1.2, happy: 1.1, curious: 1, calm: 1, love: 0.8, shy: 0.75, jealous: 0.85, sad: 0.6, tired: 0.5 };

export function faceKey(f, mood) {
  let key = f || mood || 'neutral';
  if (!FACE_FILES.includes(key)) { const m = MOODS[key]?.face; key = FACE_ALIAS[key] || (FACE_FILES.includes(m) ? m : FACE_ALIAS[m]) || 'neutral'; }
  return key;
}
export function faceUrl(f, mood, frame = '', outfit = 'summer-student') { return h5Url(outfit, h5Expr(faceKey(f, mood)), 'face', frame); }
export const faceFrameUrl = (key, frame = '') => BASE + 'h4/f_' + key + (frame ? '_' + frame : '') + '.webp';
// sprite names may be plain poses ('cheer') or paths into the sheet-2 folders ('outfits/yukata_front')
export const spriteUrl = (s) => BASE + (s.includes('/') ? s : 'sprites/' + s) + (s.startsWith('h4/') || s.startsWith('h5/') ? '.webp' : '.png');
const H4_EMOTE = { heart: 'heart', heart2: 'heart_pink', heart_small: 'heart_small', heart_broken: 'heart_broken', question: 'question', exclaim: 'exclaim', note: 'note', note2: 'notes', drops: 'drop', sparkle: 'sparkle', excite_marks: 'exclaim', cloud: 'gloom' };
const V3_EMOTE = { anger: 'anger' };
export const iconUrl = (i) => BASE + (H4_EMOTE[i] ? 'h4/e_' + H4_EMOTE[i] : V3_EMOTE[i] ? 'v3/emote_' + V3_EMOTE[i] : 'icons/' + i) + '.png';
export const cgUrl = (c) => BASE + 'cg/' + c + '.png';
export const uiIconUrl = (i) => BASE + i + '.png';
const EMOTE_OK = new Set(['sparkle', 'heart', 'heart2', 'heart_broken', 'question', 'exclaim', 'note', 'swirl', 'anger', 'note2', 'cloud', 'zz', 'drops', 'heart_small', 'flower', 'excite_marks']);

export class VN {
  constructor(ui) {
    this.ui = ui;
    this.el = document.getElementById('vn');
    this.box = this.el.querySelector('.vn-box');
    this.nameEl = document.getElementById('vn-name');
    this.textEl = document.getElementById('vn-text');
    this.portrait = document.querySelector('#vn-portrait img');
    this.choicesEl = document.getElementById('vn-choices');
    this.nextEl = document.getElementById('vn-next');
    this.mode = { auto: false, fast: false, skip: false };
    this.waiter = null;
    this.box.addEventListener('click', () => this.advance());
    this.el.querySelectorAll('[data-vn]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); this.control(b.dataset.vn, b); }));
    window.addEventListener('keydown', (e) => {
      if (this.el.hidden || this.ui.modalOpen()) return;
      if (e.key === ' ' || e.key === 'Enter') { if (!this.choicesEl.childElementCount) { e.preventDefault(); this.advance(); } }
      if (e.key === 'Control') { this.mode.fast = true; }
      if (/^[1-9]$/.test(e.key)) { const b = this.choicesEl.querySelectorAll('button')[+e.key - 1]; if (b && !b.disabled) b.click(); }
    });
    window.addEventListener('keyup', (e) => { if (e.key === 'Control') this.mode.fast = false; });
  }
  control(what, btn) {
    if (what === 'log') return this.ui.showLog();
    this.mode[what] = !this.mode[what];
    btn.classList.toggle('on', this.mode[what]);
    if (what === 'skip' && this.mode.skip) this.advance();
    if (what === 'auto' && this.mode.auto && this.typingDone) this.advance();
  }
  resetModes() { this.mode.skip = false; this.mode.auto = this.ui.meta.settings.autoDefault || false; this.el.querySelectorAll('[data-vn]').forEach((b) => b.classList.toggle('on', !!this.mode[b.dataset.vn])); }
  advance() {
    if (!this.typingDone) { this.finishTyping = true; return; }
    if (this.waiter) { const w = this.waiter; this.waiter = null; w(); }
  }

  async play(desc, game) {
    const run = game.run; const ui = this.ui;
    const scene = game.makeScene(desc);
    this.el.hidden = false; ui.setVNMode(true);
    this.resetModes();
    let effIdx = 0;
    this.zoIn = false; ui.hideZoBust();
    const rival = ZO_EVENT_TITLES[desc.meta?.id || desc.script?.id];
    if (rival) ui.rivalBanner(rival);
    if (desc.meta?.bg) await ui.changeBg(desc.meta.bg);
    if (desc.meta?.music) ui.audio.music(desc.meta.music);
    let guard = 0;
    while (guard++ < 600) {
      const st = scene.next();
      if (st.type === 'end') break;
      if (st.type === 'bg') { await ui.changeBg(st.bg); continue; }
      if (st.type === 'show') { ui.showSprite(st.sprite, true); continue; }
      if (st.type === 'cg') { await ui.showCG(st.cg); continue; }
      if (st.type === 'sfx') { ui.audio.sfx(st.sfx); continue; }
      if (st.type === 'music') { if (st.music) ui.audio.music(st.music); continue; }
      if (st.type === 'card') { await ui.showCard(st.card, this.mode.skip); continue; }
      if (st.type === 'minigame') {
        this.el.hidden = true;
        const res = await runMinigame(document.getElementById('minigame'), st.game, { ...st.opts, seed: run.seed + run.day + run.slot }, ui.audio);
        run.lastMinigame = res; this.el.hidden = false; continue;
      }
      if (st.type === 'line') {
        await this.say(st, run);
        effIdx = this.flushEffects(scene, effIdx);
        continue;
      }
      if (st.type === 'choice') {
        const i = await this.choose(st);
        const res = scene.choose(i);
        ui.audio.sfx('select');
        if (res?.quality) ui.reactionFeedback(res.quality);
        effIdx = this.flushEffects(scene, effIdx);
        continue;
      }
    }
    effIdx = this.flushEffects(scene, effIdx);
    this.zoIn = false;
    this.el.hidden = true; ui.setVNMode(false); ui.showCG(null);
    this.choicesEl.innerHTML = '';
    return game.sceneDone(desc.meta);
  }

  flushEffects(scene, from) {
    const list = scene.effects.slice(from);
    if (list.length) this.ui.floatEffects(list);
    return scene.effects.length;
  }

  say(st, run) {
    const ui = this.ui;
    const isH = st.speaker === 'hinode'; const isZ = st.speaker === 'zo';
    const name = isH ? 'Hinode' : isZ ? 'Zo' : st.speaker === 'player' ? run.playerName : st.speaker || '';
    this.nameEl.textContent = name;
    this.nameEl.classList.toggle('hinode', isH); this.nameEl.classList.toggle('zo', isZ);
    this.box.classList.toggle('has-portrait', isH || isZ); this.box.classList.toggle('zo-speaking', isZ);
    if (isZ) { this.zoIn = true; ui.showZoBust(zoFace(st.face)); }
    if (this.zoIn) document.getElementById('stage').dataset.speaker = isH ? 'hinode' : isZ ? 'zo' : 'none';
    // dialogue box style: night (evening/night scenes), romantic (tender lines from Hinode), normal
    const k = isH ? faceKey(st.face, run.hin.mood) : null;
    const night = run.slot === 2 || ['festival', 'observatory', 'station_night'].includes(ui.currentBg);
    const romantic = isH && (k === 'love' || (run.hin.mood === 'romantic' && run.hin.stage >= 2));
    this.box.dataset.skin = romantic ? 'romantic' : night ? 'night' : 'normal';
    this.textEl.classList.toggle('narr', !st.speaker);
    if (!isH) ui.faces.talk(false);
    if (isZ) { ui.faces.drop(this.portrait); this.portrait.src = zoFaceUrl(st.face); ui.setEmote(null); }
    else if (isH) {
      ui.faces.setHinode(this.portrait, faceKey(st.face, run.hin.mood), 'face');
      ui.showBust(faceKey(st.face, run.hin.mood));
      ui.setEmote(st.emote && EMOTE_OK.has(st.emote) ? st.emote : null);
    } else if (!isZ) { ui.setEmote(null); }
    run.history.push({ speaker: name || '—', text: st.text, day: run.day });
    if (run.history.length > 300) run.history.splice(0, run.history.length - 300);
    return new Promise((resolve) => {
      const text = st.text; let i = 0; this.typingDone = false; this.finishTyping = false; this.nextEl.hidden = true;
      const speed = ui.meta.settings.textSpeed || 35;
      if (isH) ui.faces.talk(true, FEEL_SPEED[isH ? feelingOf(st.face, run.hin.mood) : 'calm'] || 1);
      const feel = isH ? feelingOf(st.face, run.hin.mood) : isZ ? (ZO_FEEL[zoFace(st.face)] || 'calm') : st.speaker ? 'calm' : 'narr';
      const mult = FEEL_SPEED[feel] || 1;
      const el = this.textEl; el.textContent = ''; el.dataset.feel = feel;
      // Thai has no spaces: split into words and grapheme clusters so tone marks stay on their letters
      const segs = wordsOf(text);
      const chars = segs ? segs.flatMap((w) => (w.space ? [{ c: w.word, sp: true }] : w.g.map((g, gi) => ({ c: g, nw: gi === 0 }))))
        : [...text].map((c) => ({ c, sp: c === ' ' || c === '\n' }));
      let word = null;
      const addTo = (n) => {           // append characters as animated spans; words stay unbreakable, spaces wrap normally
        for (; i < n && i < chars.length; i++) {
          const u = chars[i], c = u.c;
          if (u.sp) { el.appendChild(document.createTextNode(c)); word = null; continue; }
          if (u.nw && word) { el.appendChild(document.createTextNode('\u200B')); word = null; }
          if (!word) { word = document.createElement('span'); word.className = 'w'; el.appendChild(word); }
          const sp = document.createElement('span'); sp.className = 'ch'; sp.textContent = c; sp.style.setProperty('--i', i % 12); word.appendChild(sp);
        }
      };
      const tick = () => {
        if (this.mode.skip || this.finishTyping) addTo(chars.length);
        else addTo(i + (this.mode.fast ? 6 : Math.max(1, Math.round(speed * mult / 30))));
        if ((isH || isZ) && i % 3 === 0) ui.audio.sfx(isZ ? 'textlow' : 'text');
        if (i < chars.length) {
          // shy / sad / tired voices hesitate at punctuation; angry and excited ones rush through
          const last = chars[i - 1]?.c || ''; const pause = /[.…,!?—]/.test(last) && ['shy', 'sad', 'tired', 'love', 'jealous'].includes(feel) ? 160 : 0;
          this.typeTimer = setTimeout(tick, this.mode.fast ? 8 : Math.max(8, (60 - speed) / mult) + pause); return;
        }
        this.typingDone = true; this.nextEl.hidden = false; ui.faces.talk(false);
        this.waiter = resolve;
        if (this.mode.skip) setTimeout(() => this.advance(), 30);
        else if (this.mode.auto) setTimeout(() => { if (this.waiter === resolve) this.advance(); }, ui.meta.settings.autoDelay + text.length * 25);
      };
      tick();
    });
  }

  choose(st) {
    this.mode.skip = false; this.el.querySelector('[data-vn=skip]').classList.remove('on');
    return new Promise((resolve) => {
      this.choicesEl.innerHTML = '';
      const head = document.createElement('img'); head.className = 'choice-head'; head.src = lang() === 'th' ? 'assets/ui/choices/choice_header_th.png' : 'assets/ui/choices/choice_header.png'; head.alt = T('Choice'); this.choicesEl.appendChild(head);
      if (st.prompt) { const p = document.createElement('div'); p.className = 'vn-prompt'; p.textContent = st.prompt; this.choicesEl.appendChild(p); }
      st.options.forEach((o, i) => {
        const b = document.createElement('button');
        b.innerHTML = `${escapeHtml(o.text)}${o.locked ? `<span class="lock">[${escapeHtml(o.reason)}]</span>` : ''}`;
        b.disabled = !!o.locked;
        b.onclick = () => { this.choicesEl.innerHTML = ''; resolve(i); };
        this.choicesEl.appendChild(b);
      });
      const first = this.choicesEl.querySelector('button:not(:disabled)'); if (first) first.focus({ preventScroll: true });
    });
  }
}
export function escapeHtml(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
