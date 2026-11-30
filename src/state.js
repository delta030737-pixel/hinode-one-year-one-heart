// Run state factory. The run object is plain JSON so it can be saved verbatim.
import { BAL, STATS, SAVE_VERSION } from './config.js';
import { generateWorld, BACKGROUNDS, startingBonuses } from './roguelite.js';
import { ITEMS } from './data/items.js';

export function createRun({ seed, background, playerName = 'Haru', meta = null, ngPlus = 0 }) {
  const world = generateWorld(seed, meta);
  const bonus = startingBonuses(meta);
  const bg = BACKGROUNDS.find((b) => b.id === background) || BACKGROUNDS[0];
  const stats = Object.fromEntries(STATS.map((k) => [k, 5 + (bg.stats?.[k] || 0) + (bonus.stats[k] || 0)]));
  const run = {
    v: SAVE_VERSION,
    seed, background: bg.id, playerName: playerName.slice(0, 12) || 'Haru', ngPlus,
    createdAt: Date.now(),
    day: 0, slot: 0, location: 'home',
    stats, energy: BAL.energyStart, money: BAL.moneyStart + (bg.money || 0) + bonus.money,
    pmood: BAL.moodStart, rep: BAL.repStart + (bg.rep || 0),
    inventory: {}, outfits: [],
    hin: {
      ap: 0, trust: 5, stage: 1, stageDay: 0, mood: 'playful', moodTurns: 0, vibe: 0, fatigue: 20,
      met: 0, dates: 0, lastMetDay: -99, metToday: 0, giftsToday: 0, lastGiftId: null, lastGiftDay: -99,
      toneLog: {}, understanding: 30, recentFit: [], talkSeen: {}, moodHist: [], jealousy: 0, confessFailDay: -99,
    },
    flags: {}, memories: [], promises: [], knownPrefs: { ...bonus.knownPrefs }, knownSchedule: {},
    events: {}, missed: [], history: [], diary: [], dayLog: [], actHist: [], actCount: {},
    cooldowns: {}, buffs: {}, hinOverride: {}, weatherOverride: {}, sceneQueue: [],
    world,
    meta: { energyBonus: bonus.energyBonus, dejaVu: bonus.dejaVu, lucky: bonus.lucky, observatory: bonus.observatory },
    ending: null, finished: false,
  };
  if (bg.item) run.inventory[bg.item] = 1;
  if (bonus.wardrobe) run.outfits.push('outfit_retro');
  if (bonus.lucky) run.inventory.lucky_charm = 1;
  return run;
}

export function outfitCharm(run) { return run.outfits.reduce((s, id) => s + (ITEMS[id]?.outfit || 0), 0); }
export function effStat(run, k) { return Math.min(100, run.stats[k] + (k === 'cha' ? outfitCharm(run) : 0)); }
export const statSum = (run) => STATS.reduce((s, k) => s + effStat(run, k), 0);
