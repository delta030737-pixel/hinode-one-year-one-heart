// Original chiptune music, ambience and UI sounds synthesised with WebAudio (no external audio files).
// Respects browser autoplay rules: nothing plays until unlock() is called from a user gesture.
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
const P = (s) => s.split(' ').map((t) => (t === '.' ? null : t === '-' ? '-' : Number(t)));

// Each track: tempo, steps per beat, lead/bass/arp patterns (MIDI numbers, '.' rest, '-' hold)
const TRACKS = {
  title:   { bpm: 92,  lead: P('72 - 76 - 79 - 77 76 74 - 72 - 69 - 71 - 72 - - - 76 - 79 - 84 - 83 81 79 - 77 - 76 - 74 - - -'), bass: P('48 . 55 . 53 . 55 . 45 . 52 . 50 . 55 . 48 . 55 . 53 . 55 . 50 . 57 . 55 . 55 .'), wave: 'triangle' },
  spring:  { bpm: 112, lead: P('76 . 79 81 79 . 76 74 72 . 74 76 74 . . . 76 . 79 81 84 . 83 81 79 . 76 77 76 . . .'), bass: P('48 . 55 . 52 . 55 . 53 . 57 . 55 . 59 . 48 . 55 . 52 . 55 . 50 . 57 . 55 . 55 .'), wave: 'square' },
  summer:  { bpm: 126, lead: P('79 81 83 . 81 79 76 . 74 76 79 . 76 . . . 79 81 83 . 86 84 83 . 81 79 81 83 79 . . .'), bass: P('43 . 50 43 47 . 50 . 45 . 52 45 48 . 52 . 43 . 50 43 47 . 50 . 45 . 52 . 50 . 47 .'), wave: 'square' },
  autumn:  { bpm: 96,  lead: P('69 . 72 . 76 . 74 72 71 . 72 . 69 . . . 67 . 71 . 74 . 72 71 69 . 67 . 64 . . .'), bass: P('45 . 52 . 48 . 52 . 43 . 50 . 47 . 50 . 41 . 48 . 45 . 48 . 40 . 47 . 44 . 47 .'), wave: 'triangle' },
  winter:  { bpm: 84,  lead: P('84 . 79 . 76 . 79 . 81 . 77 . 74 . . . 83 . 79 . 76 . 74 . 72 . . . - . . .'), bass: P('48 . . . 55 . . . 53 . . . 50 . . . 52 . . . 55 . . . 48 . . . 48 . . .'), wave: 'sine' },
  evening: { bpm: 88,  lead: P('72 . 71 . 69 . 67 . 69 . 72 . 76 . . . 74 . 72 . 71 . 69 . 71 . . . - . . .'), bass: P('45 . 52 . 41 . 48 . 43 . 50 . 48 . 52 . 45 . 52 . 41 . 48 . 43 . 50 . 43 . 47 .'), wave: 'triangle' },
  romance: { bpm: 76,  lead: P('76 . . 77 79 . . 84 83 . 81 . 79 . . . 77 . . 76 74 . . 79 77 . 76 . 74 . . .'), bass: P('48 . 52 . 55 . 52 . 45 . 48 . 52 . 48 . 41 . 45 . 48 . 45 . 43 . 47 . 50 . 47 .'), wave: 'sine' },
  festival:{ bpm: 132, lead: P('74 74 76 . 79 . 76 74 72 . 74 . 69 . . . 74 74 76 . 79 81 79 76 74 . 72 74 74 . . .'), bass: P('50 . 57 . 50 . 57 . 48 . 55 . 48 . 55 . 50 . 57 . 50 . 57 . 45 . 52 . 50 . 50 .'), wave: 'square' },
  bittersweet:{ bpm: 70, lead: P('69 . . . 72 . 71 . 69 . 67 . 64 . . . 65 . . . 69 . 67 . 65 . 64 . 62 . . .'), bass: P('45 . . . 41 . . . 43 . . . 40 . . . 38 . . . 41 . . . 43 . . . 45 . . .'), wave: 'sine' },
  wedding: { bpm: 80,  lead: P('72 . 77 . 77 - 77 . 72 . 79 . 76 - 77 . 72 . 77 . 82 - 81 . 79 . 77 . 76 . 77 .'), bass: P('41 . 48 . 45 . 48 . 36 . 43 . 40 . 43 . 41 . 48 . 46 . 50 . 43 . 48 . 41 . 48 .'), wave: 'triangle' },
};

export class Audio {
  constructor(settings) {
    this.settings = settings; this.ctx = null; this.unlocked = false; this.current = null; this.timer = null; this.amb = {};
  }
  unlock() {
    if (this.unlocked) return;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    this.ctx = new AC(); this.unlocked = true;
    this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
    this.musicBus = this.ctx.createGain(); this.musicBus.connect(this.master);
    this.sfxBus = this.ctx.createGain(); this.sfxBus.connect(this.master);
    this.ambBus = this.ctx.createGain(); this.ambBus.connect(this.master);
    this.apply();
    if (this.pending) { const p = this.pending; this.pending = null; this.music(p); }
    if (this.pendingAmb) { this.ambience(this.pendingAmb); }
  }
  apply() {
    if (!this.ctx) return; const s = this.settings; const m = s.muted ? 0 : 1;
    this.musicBus.gain.value = 0.16 * s.music * m; this.sfxBus.gain.value = 0.35 * s.sfx * m; this.ambBus.gain.value = 0.25 * s.ambience * m;
  }
  music(name) {
    if (!this.unlocked) { this.pending = name; return; }
    if (this.current === name) return;
    this.current = name; clearInterval(this.timer);
    const t = TRACKS[name]; if (!t) return;
    const stepDur = 60 / t.bpm / 2; let i = 0;
    let next = this.ctx.currentTime + 0.1;
    const sched = () => {
      while (next < this.ctx.currentTime + 0.25) {
        const li = i % t.lead.length, bi = i % t.bass.length;
        const n = t.lead[li];
        if (typeof n === 'number') { let len = 1; while (t.lead[(li + len) % t.lead.length] === '-' && len < 8) len++; this.tone(NOTE(n), next, stepDur * len * 0.92, t.wave, 0.5, this.musicBus); }
        const b = t.bass[bi]; if (typeof b === 'number') this.tone(NOTE(b), next, stepDur * 0.9, 'triangle', 0.6, this.musicBus);
        if (i % 4 === 0 && t.bpm > 100) this.noise(next, 0.03, 0.15, this.musicBus, 6000);
        next += stepDur; i++;
      }
    };
    sched(); this.timer = setInterval(sched, 60);
  }
  stopMusic() { clearInterval(this.timer); this.current = null; }
  tone(freq, when, dur, type = 'square', vol = 0.5, bus = this.sfxBus) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol * (type === 'square' ? 0.35 : 1), when + 0.01); g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    o.connect(g); g.connect(bus); o.start(when); o.stop(when + dur + 0.05);
  }
  noise(when, dur, vol, bus, freq = 2000) {
    const len = Math.floor(this.ctx.sampleRate * dur); const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = this.ctx.createBufferSource(); s.buffer = buf; const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(when);
  }
  sfx(name) {
    if (!this.unlocked) return; const t = this.ctx.currentTime;
    const S = {
      click: () => this.tone(880, t, 0.05, 'square', 0.3),
      select: () => { this.tone(660, t, 0.06, 'square', 0.3); this.tone(990, t + 0.05, 0.08, 'square', 0.3); },
      back: () => this.tone(440, t, 0.07, 'square', 0.3),
      text: () => this.tone(1200 + Math.random() * 200, t, 0.02, 'square', 0.08),
      textlow: () => this.tone(640 + Math.random() * 90, t, 0.025, 'triangle', 0.1),
      heart: () => { [72, 76, 79, 84].forEach((n, i) => this.tone(NOTE(n), t + i * 0.06, 0.18, 'triangle', 0.5)); },
      down: () => { [67, 63, 60].forEach((n, i) => this.tone(NOTE(n), t + i * 0.08, 0.18, 'triangle', 0.5)); },
      cash: () => { this.tone(1318, t, 0.06, 'square', 0.3); this.tone(1760, t + 0.06, 0.12, 'square', 0.3); },
      chime: () => { [79, 84, 88].forEach((n, i) => this.tone(NOTE(n), t + i * 0.1, 0.5, 'sine', 0.5)); },
      error: () => { this.tone(180, t, 0.12, 'square', 0.3); this.tone(150, t + 0.1, 0.15, 'square', 0.3); },
      step: () => { this.noise(t, 0.05, 0.3, this.sfxBus, 800); this.noise(t + 0.18, 0.05, 0.3, this.sfxBus, 700); },
      page: () => this.noise(t, 0.12, 0.2, this.sfxBus, 3000),
      stage: () => { [72, 76, 79, 84, 88, 91].forEach((n, i) => this.tone(NOTE(n), t + i * 0.09, 0.4, 'triangle', 0.5)); },
      hit: () => this.tone(1046, t, 0.05, 'square', 0.25), miss: () => this.noise(t, 0.06, 0.2, this.sfxBus, 400),
      shutter: () => { this.noise(t, 0.03, 0.5, this.sfxBus, 5000); this.noise(t + 0.06, 0.04, 0.4, this.sfxBus, 3500); },
    };
    (S[name] || S.click)();
  }
  // Ambience: rain / birds / cicadas / school / crowd
  ambience(kind) {
    this.pendingAmb = kind;
    if (!this.unlocked) return;
    if (this.ambKind === kind) return;
    this.ambKind = kind;
    for (const k in this.amb) { try { this.amb[k].stop(); } catch {} } this.amb = {};
    clearInterval(this.ambTimer);
    if (!kind) return;
    if (kind === 'rain' || kind === 'storm') {
      const len = this.ctx.sampleRate * 2; const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.6;
      const s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = true; const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kind === 'storm' ? 1600 : 1100;
      const g = this.ctx.createGain(); g.gain.value = 0.5; s.connect(f); f.connect(g); g.connect(this.ambBus); s.start(); this.amb.rain = s;
    }
    const chirp = () => { const t = this.ctx.currentTime; const base = 2400 + Math.random() * 1200; for (let k = 0; k < 3; k++) this.tone(base + k * 200, t + k * 0.07, 0.05, 'sine', 0.25, this.ambBus); };
    const cicada = () => { const t = this.ctx.currentTime; this.noise(t, 1.2, 0.18, this.ambBus, 5200); };
    const school = () => { const t = this.ctx.currentTime; this.noise(t, 0.4, 0.05, this.ambBus, 600 + Math.random() * 400); };
    const crowd = () => { const t = this.ctx.currentTime; this.noise(t, 0.6, 0.12, this.ambBus, 500 + Math.random() * 600); };
    const fn = { birds: chirp, cicadas: cicada, school, crowd }[kind];
    if (fn) this.ambTimer = setInterval(() => { if (Math.random() < 0.5) fn(); }, kind === 'cicadas' ? 1300 : 900);
  }
}
