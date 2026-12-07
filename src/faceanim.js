// Hinode's living face: blinking and talking on every image that shows her face
// (the stage bust, the dialogue portrait and the status card). Frames come from h4/ (see FACE_FRAMES).
import { FACE_FRAMES, faceFrameUrl } from './vn.js';

const cache = new Map();
function preload(url) { if (!cache.has(url)) { const i = new Image(); i.decoding = 'async'; i.src = url; cache.set(url, i); } }

export class FaceAnim {
  constructor() {
    this.slots = new Map();      // element -> face key
    this.talking = false; this.blinking = false; this.mouth = false;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.scheduleBlink();
  }
  /** Show face `key` on element `el`, and keep it alive. */
  set(el, key) {
    if (!el) return;
    this.slots.set(el, key);
    for (const f of ['', ...(FACE_FRAMES[key] || [])]) preload(faceFrameUrl(key, f));
    this.paint(el);
  }
  drop(el) { this.slots.delete(el); }
  frameFor(key) {
    const has = FACE_FRAMES[key] || [];
    if (this.blinking && has.includes('b2')) return 'b2';
    if (this.talking && this.mouth && has.includes('t')) return 't';
    return '';
  }
  paint(el) {
    const key = this.slots.get(el); if (!key) return;
    const url = faceFrameUrl(key, this.frameFor(key));
    if (!el.src.endsWith(url)) el.src = url;
  }
  paintAll() { for (const el of this.slots.keys()) { if (!el.isConnected) { this.slots.delete(el); continue; } this.paint(el); } }
  scheduleBlink() {
    clearTimeout(this.bt);
    this.bt = setTimeout(() => this.blink(), 2200 + Math.random() * 3800);
  }
  blink(again = false) {
    if (this.reduced || document.hidden) return this.scheduleBlink();
    this.blinking = true; this.paintAll();
    setTimeout(() => {
      this.blinking = false; this.paintAll();
      if (!again && Math.random() < 0.18) setTimeout(() => this.blink(true), 180);   // the odd double blink
      else this.scheduleBlink();
    }, 120 + Math.random() * 40);
  }
  /** Lip flap while her line is typing out. `pace` > 1 talks faster (excited), < 1 slower (sad, tired). */
  talk(on, pace = 1) {
    clearTimeout(this.mt);
    this.talking = on; this.mouth = false;
    if (!on || this.reduced) { this.paintAll(); return; }
    const step = () => {
      this.mouth = !this.mouth; this.paintAll();
      this.mt = setTimeout(step, (this.mouth ? 110 : 90) / Math.max(0.5, pace) + Math.random() * 40);
    };
    step();
  }
}
