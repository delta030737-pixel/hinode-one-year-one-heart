// Affection, trust, understanding and relationship stages.
import { BAL, STAGE_REQ, STAGES, MOODS, TONE_TABLE, FLIRT_STAGE_MOD, TALK_AP, TALK_TRUST } from './config.js';
import { effStat, statSum } from './state.js';

export function gainAP(run, base, { raw = false } = {}) {
  const h = run.hin;
  let d = base;
  if (!raw) {
    if (d > 0) {
      d *= MOODS[h.mood]?.mult ?? 1;
      if (run.world.traits.includes('busy')) d *= 1.2;
      // trust amplifies: she lets you closer when she trusts you
      d *= 0.85 + Math.min(0.35, h.trust / 200);
      // approaching the next stage's ceiling without the milestone slows gains (no skipping)
      const nextReq = STAGE_REQ[h.stage + 1];
      if (nextReq && h.ap > nextReq.ap + 60) d *= 0.35;
    } else if (h.mood === 'annoyed') d *= 1.2;
  }
  d = Math.round(d * 10) / 10;
  h.ap = Math.max(0, Math.min(BAL.apMax, Math.round((h.ap + d) * 10) / 10));
  return d;
}

export function gainTrust(run, base) {
  const h = run.hin; const before = h.trust;
  h.trust = Math.max(0, Math.min(BAL.trustMax, Math.round((h.trust + base) * 10) / 10));
  return Math.round((h.trust - before) * 10) / 10;
}

// Evaluate a dialogue choice tone against Hinode's current mood & stage
export function evaluateTone(run, tone, bias = 0) {
  const h = run.hin;
  let score = (TONE_TABLE[h.mood]?.[tone] ?? 0) + bias;
  if (tone === 'flirt') score += FLIRT_STAGE_MOD[h.stage] ?? 0;
  if (tone === 'tease' && h.stage >= 3 && score < 0) score += 0.5; // she forgives teasing from a partner more
  const q = score >= 2 ? 'great' : score >= 1 ? 'good' : score >= 0 ? 'ok' : score >= -1 ? 'bad' : 'awful';
  return { score, quality: q };
}

export function recordTone(run, tone, quality) {
  const log = run.hin.toneLog; log[tone] = log[tone] || { n: 0, good: 0 };
  log[tone].n++; if (quality === 'great' || quality === 'good') log[tone].good++;
  // understanding: how well your recent choices fit her mood (last 25 conversations, with a neutral prior)
  const hit = { great: 1, good: 0.8, ok: 0.3, bad: 0, awful: 0 }[quality] ?? 0;
  const h = run.hin; h.recentFit = h.recentFit || [];
  h.recentFit.push(hit); if (h.recentFit.length > 25) h.recentFit.shift();
  const sum = h.recentFit.reduce((a, b) => a + b, 0);
  h.understanding = Math.round(1000 * (sum + 0.3 * 4) / (h.recentFit.length + 4)) / 10;
}

export function applyTalkResult(run, quality) {
  return { ap: gainAP(run, TALK_AP[quality]), trust: gainTrust(run, TALK_TRUST[quality]) };
}

// Stage requirement check (milestone event itself is checked separately)
export function stageCheck(run, to = run.hin.stage + 1) {
  const req = STAGE_REQ[to]; const h = run.hin; const missing = [];
  if (!req) return { ok: false, missing: ['Final stage reached'] };
  if (run.flags.hin_with_zo) return { ok: false, missing: ['Hinode chose Zo. You are still her favourite junior.'], event: req.event };
  if (h.ap < req.ap) missing.push(`Affection ${Math.floor(h.ap)}/${req.ap}`);
  if (h.trust < req.trust) missing.push(`Trust ${Math.floor(h.trust)}/${req.trust}`);
  if (req.understanding && h.understanding < req.understanding) missing.push(`Understanding ${Math.floor(h.understanding)}/${req.understanding} (choose words that fit her mood)`);
  if (req.met && h.met < req.met) missing.push(`Spend time together ${h.met}/${req.met}`);
  if (req.daysInStage && run.day - h.stageDay < req.daysInStage) missing.push(`More time as "${STAGES[h.stage].name}" (${run.day - h.stageDay}/${req.daysInStage} days)`);
  if (req.dates && h.dates < req.dates) missing.push(`Dates ${h.dates}/${req.dates}`);
  if (req.statSum && statSum(run) < req.statSum) missing.push(`Total stats ${Math.floor(statSum(run))}/${req.statSum}`);
  if (req.stat) for (const [k, v] of Object.entries(req.stat)) if (effStat(run, k) < v) missing.push(`${k.toUpperCase()} ${Math.floor(effStat(run, k))}/${v}`);
  if (req.statAny && !Object.entries(req.statAny).some(([k, v]) => effStat(run, k) >= v)) missing.push(`${Object.entries(req.statAny).map(([k, v]) => k.toUpperCase() + ' ' + v).join(' or ')}`);
  if (req.flags) for (const f of req.flags) if (!run.flags[f]) missing.push(FLAG_HINTS[f] || f);
  if (req.item && !run.inventory[req.item]) missing.push('Something to make the promise real (a ring?)');
  return { ok: missing.length === 0, missing, event: req.event };
}

export const FLAG_HINTS = {
  knows_dream: 'Learn what Hinode dreams of',
  supported_dream: 'Stand by her when her dream is tested',
  met_family: 'Earn her family\'s blessing',
  sent_off: 'See her off on the day that matters',
};

export function advanceStage(run) {
  const h = run.hin;
  if (h.stage >= 5) return false;
  h.stage++; h.stageDay = run.day;
  return true;
}

export function compatibility(run) {
  // blend of understanding and tone fit, 0..100
  return Math.round(Math.min(100, run.hin.understanding));
}
