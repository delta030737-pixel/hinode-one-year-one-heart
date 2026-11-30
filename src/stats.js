// Stat growth with soft caps, repetition fatigue and mood scaling.
import { BAL, STATS } from './config.js';

export function moodMultiplier(pmood) {
  if (pmood < 35) return BAL.playerMoodGain.low;
  if (pmood > 70) return BAL.playerMoodGain.high;
  return BAL.playerMoodGain.mid;
}

export function repetitionMult(run, actId) {
  const recent = run.actHist.slice(-BAL.repeatWindow).filter((h) => h.id === actId).length;
  return Math.max(BAL.repeatFloor, 1 - recent * BAL.repeatPenalty);
}

export function softCapMult(value) { return Math.max(BAL.minGainMult, Math.pow(Math.max(0, 1 - value / BAL.softCapDivisor), BAL.softCapPower)); }

export function gainStat(run, k, base, extraMult = 1) {
  if (!STATS.includes(k)) return 0;
  const cur = run.stats[k];
  let delta = base;
  if (base > 0) delta = base * BAL.gainScale * softCapMult(cur) * moodMultiplier(run.pmood) * extraMult;
  const next = Math.max(0, Math.min(BAL.statCap, Math.round((cur + delta) * 10) / 10));
  const real = Math.round((next - cur) * 10) / 10;
  run.stats[k] = next;
  return real;
}

export function clampResources(run) {
  run.energy = Math.max(0, Math.min(BAL.energyMax, Math.round(run.energy)));
  run.pmood = Math.max(0, Math.min(100, Math.round(run.pmood)));
  run.rep = Math.max(0, Math.min(100, Math.round(run.rep)));
  run.money = Math.max(0, Math.round(run.money));
}
