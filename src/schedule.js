// Hinode's believable daily schedule with seeded per-run variation.
import { streamFor } from './rng.js';
import { dateOf, isSchoolDay, isSchoolOpen, breakName, holidays, dayOf } from './calendar.js';
import { weatherFor, isWet } from './weather.js';

const OUTDOOR = new Set(['park', 'riverside', 'shrine', 'schoolyard', 'rooftop']);
export const AWAY = { home_h: 'at home', away: 'out of town', busy: 'busy' };

export function dayType(day) {
  if (isSchoolDay(day)) return 'school';
  const { dow } = dateOf(day);
  if (dow === 6) return 'sat';
  if (dow === 0) return 'sun';
  return 'free';
}

function examPeriod(day) {
  const { m, d } = dateOf(day);
  return (m === 7 && d <= 10) || (m === 12 && d <= 10) || (m === 2 && d <= 8) || (m === 1 && d >= 15);
}

export function baseLocation(run, day, slot) {
  const s = run.world.sched;
  const t = dayType(day);
  const { m, d, dow } = dateOf(day);
  const night = run.world.traits.includes('nightowl');
  // Exam trip to Tokyo
  if (m === 2 && d >= 9 && d <= 11) return 'away';
  // after graduation she is busy preparing, fewer school spots
  if (t === 'school') {
    if (slot === 0) return streamFor(run.seed, 'early', day).chance(0.4) ? 'entrance' : 'busy'; // sometimes she arrives early
    if (slot === 1) return s.lunchSpot;
    if (examPeriod(day)) return 'library';
    const e = s.weekdayEvening[(dow + 6) % 7] || 'clubroom';
    return e === 'wagashi_eve' ? 'shotengai' : e;
  }
  const r = streamFor(run.seed, 'brk', day);
  const open = isSchoolOpen(day);
  // Saturdays: family shop in the morning, Saturday photo club or an outing in the afternoon
  if (t === 'sat') {
    if (slot === 0) return 'wagashi';
    if (slot === 1) return open && r.chance(0.55) ? 'clubroom' : s.satAfternoon;
    return night ? 'arcade' : 'home_h';
  }
  if (t === 'sun') return [s.sunMorning, s.sunAfternoon, night ? 'riverside' : 'home_h'][slot];
  // weekday holidays / school breaks: club room is open, so she drops in often
  if (slot === 0) return dow === 3 ? 'home_h' : (r.chance(0.5) ? 'wagashi' : open && r.chance(0.5) ? 'clubroom' : 'home_h');
  if (slot === 1) return open && r.chance(0.45) ? r.pick(['clubroom', 'clubroom', 'library', 'music']) : r.pick(['park', 'riverside', 'bookstore', 'cafe', 'arcade', 'shotengai']);
  return r.pick(['cafe', 'arcade', 'riverside', open ? 'clubroom' : 'cafe', night ? 'arcade' : 'home_h']);
}

export function hinodeLocation(run, day, slot) {
  const key = day * 3 + slot;
  if (run.hinOverride && run.hinOverride[key] !== undefined) return run.hinOverride[key];
  let loc = baseLocation(run, day, slot);
  if (loc === 'away') return loc;
  const r = streamFor(run.seed, 'sched', day, slot);
  // controlled variation
  if (loc !== 'busy' && r.chance(run.world.sched.variance)) {
    const t = dayType(day);
    const pool = t === 'school' && slot > 0 ? ['library', 'rooftop', 'clubroom', 'cafeteria', 'gym', 'music', 'entrance', 'cafe'] : ['cafe', 'park', 'bookstore', 'konbini', 'shotengai', 'riverside', 'home_h'];
    loc = r.pick(pool);
  }
  // wagashi closed on Wednesdays & only open mornings/afternoons
  if (loc === 'wagashi' && (dateOf(day).dow === 3 || slot === 2)) loc = 'home_h';
  // rain pushes her indoors
  if (OUTDOOR.has(loc) && isWet(weatherFor(run, day))) loc = r.pick(['cafe', 'bookstore', 'library']);
  const SCHOOL = ['library', 'clubroom', 'rooftop', 'cafeteria', 'gym', 'music', 'entrance', 'infirmary'];
  if (SCHOOL.includes(loc) && !isSchoolOpen(day)) loc = loc === 'library' ? 'bookstore' : 'cafe';
  if (['cafeteria', 'infirmary'].includes(loc) && slot === 2) loc = 'clubroom';
  if (loc === 'entrance' && slot === 1) loc = 'cafeteria';
  if (loc === 'music' && slot === 0) loc = 'library';
  // a tired Hinode on a school day might be resting in the nurse's office at lunch
  if (slot === 1 && isSchoolDay(day) && run.hin.fatigue > 70 && r.chance(0.3)) loc = 'infirmary';
  // fatigue: tired Hinode goes home in the evening sometimes
  if (slot === 2 && run.hin.fatigue > 75 && r.chance(0.5)) loc = 'home_h';
  return loc;
}

export function scheduleKey(day, slot) { return dayType(day) + '|' + slot + (dayType(day) === 'school' ? '|' + dateOf(day).dow : ''); }

// Hint the UI may show: does the player know where she tends to be?
export function knownHint(run, day, slot) {
  if (run.hin.stage >= 3) { const l = hinodeLocation(run, day, slot); return { loc: l, sure: true }; }
  const k = scheduleKey(day, slot);
  const l = run.knownSchedule[k];
  return l ? { loc: l, sure: false } : null;
}

export function isAvailableAt(run, day, slot, loc) { return hinodeLocation(run, day, slot) === loc; }
export { holidays, breakName, dayOf };
