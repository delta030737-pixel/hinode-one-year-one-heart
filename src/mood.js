// Hinode's mood: how she feels *right now*. Separate from affection, but interconnected.
import { MOODS, MOOD_IDS } from './config.js';
import { streamFor } from './rng.js';
import { dateOf, season, isSchoolDay } from './calendar.js';
import { weatherFor, isWet } from './weather.js';
import { TEMPERAMENTS } from './roguelite.js';

export function moodWeights(run, day, slot) {
  const h = run.hin;
  const w = Object.fromEntries(MOOD_IDS.map((m) => [m, 1]));
  w.playful = 4; w.teasing = 4; w.happy = 3; w.curious = 2; w.excited = 1.5;
  w.shy = 0.5; w.embarrassed = 0.3; w.romantic = 0.1; w.jealous = 0; w.sad = 0.6; w.annoyed = 0.5; w.tired = 1;
  // personality variation for this run
  const t = TEMPERAMENTS.find((x) => x.id === run.world.temperament);
  if (t) for (const [k, v] of Object.entries(t.weights)) w[k] += v * 0.6;
  // weather
  const wx = weatherFor(run, day);
  if (isWet(wx)) { w.tired += 1.2; w.sad += 0.6; w.curious += 0.5; w.romantic += h.stage >= 2 ? 0.6 : 0; }
  if (wx === 'sunny') { w.happy += 1.2; w.playful += 1; w.excited += 0.6; }
  if (wx === 'snow') { w.excited += 1.5; w.romantic += h.stage >= 2 ? 1 : 0; }
  // season
  const s = season(day);
  if (s === 'spring') w.happy += 0.6;
  if (s === 'summer') w.excited += 0.8;
  if (s === 'autumn') w.curious += 0.6;
  if (s === 'winter') { w.tired += 0.4; w.romantic += h.stage >= 2 ? 0.5 : 0; }
  // fatigue
  w.tired += h.fatigue / 18;
  if (slot === 2) w.tired += 0.8;
  if (slot === 0 && isSchoolDay(day)) w.tired += 0.6;
  // relationship stage
  if (h.stage >= 2) { w.shy += 1.6; w.romantic += 1.0; w.embarrassed += 0.8; }
  if (h.stage >= 3) { w.romantic += 1.6; w.shy -= 0.6; w.happy += 0.8; }
  if (h.stage >= 4) { w.romantic += 1.0; w.teasing += 0.5; }
  // recent interactions (vibe decays over time → no permanent punishment)
  if (h.vibe > 0) { w.happy += h.vibe * 0.25; w.playful += h.vibe * 0.15; w.romantic += h.stage >= 2 ? h.vibe * 0.15 : 0; }
  if (h.vibe < 0) { w.annoyed += -h.vibe * 0.3; w.sad += -h.vibe * 0.15; }
  if (h.jealousy > 0) w.jealous += h.jealousy;
  // story-driven pressure: entrance exams in winter
  const { m } = dateOf(day);
  if (m === 1 || (m === 2 && dateOf(day).d < 12)) { w.tired += 1.2; w.sad += 0.4; }
  if (run.flags.argument_active) { w.sad += 3; w.annoyed += 1; }
  if (run.world.traits.includes('gloomy')) { w.sad += 0.5; w.annoyed += 0.5; w.excited += 0.5; }
  for (const k of MOOD_IDS) w[k] = Math.max(0, w[k]);
  return w;
}

export function rollMood(run, day, slot, salt = '') {
  const h = run.hin;
  if (h.moodLock && h.moodLock > 0) { h.moodLock--; return h.mood; }
  const r = streamFor(run.seed, 'mood', day, slot, salt, h.moodHist.length);
  const persist = run.world.traits.includes('gloomy') ? 0.35 : 0.5;
  if (h.moodTurns < 2 && r.chance(persist)) { h.moodTurns++; return h.mood; }
  const next = r.weighted(moodWeights(run, day, slot)) || 'playful';
  setMood(run, next, day, 'natural');
  return next;
}

export function setMood(run, mood, day = run.day, why = '', lock = 0) {
  const h = run.hin;
  if (!MOODS[mood]) return;
  if (h.mood !== mood) { h.moodTurns = 0; h.moodHist.push({ day, slot: run.slot, mood, why }); if (h.moodHist.length > 60) h.moodHist.shift(); }
  h.mood = mood;
  if (lock) h.moodLock = lock;
}

// After a dialogue result: shift mood naturally
export function reactMood(run, quality, tone) {
  const h = run.hin; const r = streamFor(run.seed, 'react', run.day, run.slot, h.moodHist.length);
  if (quality === 'great' || quality === 'good') {
    h.vibe = Math.min(6, h.vibe + (quality === 'great' ? 1.5 : 0.8));
    if (tone === 'flirt') setMood(run, h.stage >= 3 ? 'romantic' : r.pick(['shy', 'embarrassed']));
    else if (tone === 'tease' || tone === 'joke') setMood(run, r.pick(['playful', 'teasing', 'happy']));
    else if (tone === 'sincere' || tone === 'support') {
      if (['sad', 'tired', 'annoyed', 'jealous'].includes(h.mood)) setMood(run, r.pick(['happy', 'shy']));
      else if (h.stage >= 2 && r.chance(0.4)) setMood(run, h.stage >= 3 ? 'romantic' : 'shy');
    }
  } else if (quality === 'bad' || quality === 'awful') {
    h.vibe = Math.max(-6, h.vibe - (quality === 'awful' ? 2 : 1));
    if (['tired', 'sad'].includes(h.mood) && quality === 'awful') setMood(run, 'annoyed');
    else if (tone === 'tease' || tone === 'flirt') setMood(run, h.mood === 'sad' ? 'sad' : 'annoyed');
    else if (h.mood !== 'tired') setMood(run, r.pick(['annoyed', 'sad', 'tired']));
  }
}

// Overnight: vibe and jealousy fade, fatigue updates
export function overnight(run, day) {
  const h = run.hin;
  h.vibe *= 0.7; if (Math.abs(h.vibe) < 0.2) h.vibe = 0;
  h.jealousy = Math.max(0, h.jealousy - 0.6);
  const tomorrowSchool = isSchoolDay(day + 1);
  h.fatigue += tomorrowSchool ? 4 : -14;
  const { m } = dateOf(day);
  if (m === 1 || m === 12 || m === 7) h.fatigue += 2;
  if (run.world.traits.includes('heatwave') && season(day) === 'summer') h.fatigue += 2;
  h.fatigue = Math.max(0, Math.min(100, h.fatigue));
  h.moodLock = 0;
}

export const moodInfo = (m) => MOODS[m] || MOODS.playful;
