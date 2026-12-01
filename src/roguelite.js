// Run generation, procedural variation, New Game+ & meta progression.
import { RNG, streamFor } from './rng.js';
import { dayOf, nthWeekday, dateOf, totalDays } from './calendar.js';
import { NGPLUS_UNLOCKS, ENDING_STARS, STATS } from './config.js';

export const BACKGROUNDS = [
  { id: 'bookworm',  name: 'Bookworm',         desc: '+10 INT, +3 CRE. You read the whole library over spring break.', stats: { int: 10, cre: 3 } },
  { id: 'athlete',   name: 'Ex-Athlete',       desc: '+10 FIT, +3 CON. Former middle-school relay anchor.', stats: { fit: 10, con: 3 } },
  { id: 'artist',    name: 'Sketchbook Kid',   desc: '+10 CRE, +3 INT. Margins full of doodles.', stats: { cre: 10, int: 3 } },
  { id: 'social',    name: 'Social Butterfly', desc: '+8 CHA, +5 Reputation. Everyone knows your name.', stats: { cha: 8 }, rep: 5 },
  { id: 'parttimer', name: 'Part-timer',       desc: '+¥8,000 and +3 CHA. Saved from a spring job.', stats: { cha: 3 }, money: 8000 },
  { id: 'brave',     name: 'Bold Heart',       desc: '+10 CON. You once sang karaoke solo. Sober.', stats: { con: 10 } },
  { id: 'lucky',     name: 'Lucky Star',       desc: '+4 to all stats, but −¥2,000.', stats: { int: 4, cha: 4, fit: 4, cre: 4, con: 4 }, money: -2000 },
  { id: 'photo',     name: 'Shutterbug',       desc: 'Start with a used film camera. Hinode will notice.', item: 'camera', stats: { cre: 4 } },
];

export const TRAITS = [
  { id: 'rainy',      name: 'Rainy Year',        desc: 'More rain all year. Umbrella moments come easier.' },
  { id: 'festival',   name: 'Festival Fever',    desc: 'An extra autumn festival appears in town.' },
  { id: 'busy',       name: 'Hinode\'s Busy Year', desc: 'She is harder to find, but each meeting means a little more.' },
  { id: 'bargain',    name: 'Bargain Town',      desc: 'Shops are 20% cheaper.' },
  { id: 'heatwave',   name: 'Heatwave Summer',   desc: 'Summer days drain energy faster, but the beach calls.' },
  { id: 'snowy',      name: 'Snowy Winter',      desc: 'Heavy snow this winter. Expect snowy scenes.' },
  { id: 'nightowl',   name: 'Night Owl Senpai',  desc: 'Hinode is out and about more in the evenings.' },
  { id: 'generous',   name: 'Generous Boss',     desc: 'Part-time jobs pay 25% more.' },
  { id: 'gloomy',     name: 'Restless Season',   desc: 'Hinode\'s moods swing more often. Read her carefully.' },
];

// Special event chains: 2-3 per run, seeded.
export const CHAINS = [
  { id: 'cat',     name: 'The Stray Cat',     desc: 'A one-eared cat at Kotori Park.' },
  { id: 'film',    name: 'The Lost Film Roll',desc: 'An undeveloped roll of film turns up somewhere in town.' },
  { id: 'rival',   name: 'The Arcade Rival',  desc: 'Someone keeps beating Hinode\'s high score.' },
  { id: 'busstop', name: 'Rainy Bus Stop',    desc: 'A forgotten umbrella with a story.' },
  { id: 'recipe',  name: 'Grandma\'s Recipe', desc: 'A lost recipe from Kurosaki-do\'s early days.' },
  { id: 'letter',  name: 'Time Capsule',      desc: 'A letter buried under the school\'s cherry tree.' },
];

export const TEMPERAMENTS = [
  { id: 'sunny',   name: 'Sunny',   weights: { happy: 3, playful: 3, teasing: 3, excited: 2 } },
  { id: 'mischief',name: 'Mischievous', weights: { teasing: 5, playful: 3 } },
  { id: 'dreamy',  name: 'Dreamy',  weights: { curious: 3, shy: 2, romantic: 1 } },
  { id: 'stressed',name: 'Stressed',weights: { tired: 3, annoyed: 1, sad: 1 } },
];

export function generateWorld(seed, meta = null) {
  const r = new RNG('world|' + seed);
  const traits = r.shuffle(TRAITS).slice(0, 2).map((t) => t.id);
  // avoid contradictory pairs
  if (traits.includes('heatwave') && traits.includes('snowy') && r.chance(0.5)) traits[1] = 'bargain';
  const unlockObs = meta && (meta.unlocks?.observatory || 0) > 0;
  const chainPool = CHAINS.map((c) => c.id);
  const chains = r.shuffle(chainPool).slice(0, unlockObs ? 3 : 2);
  if (unlockObs) chains.push('observatory');
  const temperament = r.pick(TEMPERAMENTS).id;
  const offered = r.shuffle(BACKGROUNDS).slice(0, 3).map((b) => b.id);

  // Summer festival: a Saturday between Aug 8 and Aug 22
  const sats = [];
  for (let d = dayOf(8, 8); d <= dayOf(8, 22); d++) if (dateOf(d).dow === 6) sats.push(d);
  const festivalDay = r.pick(sats);
  // Hinode's personal schedule variations
  const sched = {
    weekdayEvening: r.shuffle(['clubroom', 'clubroom', 'clubroom', 'cafe', 'arcade', 'wagashi_eve', 'library', 'gym', 'entrance']).slice(0, 5), // Mon..Fri
    satAfternoon: r.pick(['park', 'riverside', 'shotengai']),
    sunMorning: r.pick(['shrine', 'home_h', 'cafe']),
    sunAfternoon: r.pick(['riverside', 'bookstore', 'park', 'arcade']),
    lunchSpot: r.pick(['rooftop', 'library', 'cafeteria']),
    variance: traits.includes('busy') ? 0.35 : 0.18,
  };
  // Hidden events: dates chosen per run
  const hidden = {
    shootingStar: dayOf(8, r.int(10, 14)) + 0, // Perseids week
    catNap: r.int(dayOf(5, 10), dayOf(6, 20)),
    lostKey: r.int(dayOf(10, 1), dayOf(11, 20)),
    snowDay: r.int(dayOf(1, 15), dayOf(2, 20)),
  };
  // Extra autumn festival for trait
  const autumnFest = traits.includes('festival') ? nthWeekday(10, 4, 6) : null;
  return { traits, chains, temperament, offered, festivalDay, sched, hidden, autumnFest };
}

// Daily opportunities: seeded per day; same seed → same opportunities
export const OPPORTUNITIES = [
  { id: 'sale',      text: 'Sale on the shopping street: everything 30% off today.', loc: 'shotengai' },
  { id: 'double',    text: 'Café Hoshizora is short-staffed: double pay today.', loc: 'cafe' },
  { id: 'hint',      text: 'You overheard Hinode say she might stop by {loc} later.', loc: null },
  { id: 'lecture',   text: 'A guest lecture at the library: study gains +50% today.', loc: 'library' },
  { id: 'arcade',    text: 'Game Center Neon is running a free-play hour this evening.', loc: 'arcade' },
  { id: 'catday',    text: 'The stray cats seem especially friendly today.', loc: 'park' },
  { id: 'clear',     text: 'Perfect clear sky forecast tonight — great for sunsets.', loc: 'riverside' },
  { id: 'gym',       text: 'The track club is holding open practice: fitness gains +50% today.', loc: 'schoolyard' },
];

export function dailyOpportunities(run, day) {
  const r = streamFor(run.seed, 'opp', day);
  const count = (r.chance(0.55) ? 1 : 0) + ((run.inventory.lucky_charm || run.meta?.lucky) && r.chance(0.5) ? 1 : 0);
  const out = [];
  const pool = r.shuffle(OPPORTUNITIES);
  for (let i = 0; i < count && i < pool.length; i++) out.push(pool[i].id);
  return out;
}

// ---------- Meta progression ----------
export function newMeta() {
  return { v: 1, stars: 0, unlocks: {}, discoveredPrefs: {}, endingsSeen: {}, runs: [], album: {}, totalRuns: 0,
    settings: { music: 0.5, sfx: 0.7, ambience: 0.5, muted: false, textSpeed: 35, autoDelay: 1600 } };
}
export function unlockCost(id, meta) {
  const u = NGPLUS_UNLOCKS.find((x) => x.id === id); const lvl = meta.unlocks[id] || 0;
  if (!u || lvl >= u.max) return null; return u.cost[lvl];
}
export function buyUnlock(meta, id) {
  const c = unlockCost(id, meta);
  if (c == null || meta.stars < c) return false;
  meta.stars -= c; meta.unlocks[id] = (meta.unlocks[id] || 0) + 1; return true;
}
export function recordRun(meta, run, ending) {
  const memCount = run.memories.length;
  const newVariant = ending === 'marriage' && run.endingVariant && !meta.marriageSeen?.[run.endingVariant];
  const stars = ENDING_STARS[ending] + Math.min(4, Math.floor(memCount / 6)) + (meta.endingsSeen[ending] ? 0 : 2) + (newVariant && meta.endingsSeen[ending] ? 2 : 0);
  meta.stars += stars;
  meta.endingsSeen[ending] = (meta.endingsSeen[ending] || 0) + 1;
  if (ending === 'marriage' && run.endingVariant) { meta.marriageSeen ||= {}; meta.marriageSeen[run.endingVariant] = (meta.marriageSeen[run.endingVariant] || 0) + 1; }
  meta.totalRuns = (meta.totalRuns || 0) + 1;
  for (const k of Object.keys(run.knownPrefs)) meta.discoveredPrefs[k] = true;
  for (const m of run.memories) if (m.album) meta.album[m.id] = { title: m.title, text: m.text, face: m.face, cg: m.cg, bg: m.bg || null, slot: m.slot ?? 1, day: m.day, firstRun: meta.album[m.id]?.firstRun ?? meta.totalRuns };
  const entry = {
    n: meta.totalRuns, seed: run.seed, ending, ngPlus: run.ngPlus, bg: run.background,
    stage: run.hin.stage, ap: Math.round(run.hin.ap), trust: Math.round(run.hin.trust),
    stats: { ...run.stats }, money: run.money, memories: memCount, dates: run.hin.dates,
    traits: run.world.traits, starsEarned: stars, finishedAt: new Date().toISOString(),
  };
  meta.runs.unshift(entry); meta.runs = meta.runs.slice(0, 30);
  return { stars, entry };
}
export function startingBonuses(meta) {
  const u = meta?.unlocks || {};
  const s = (u.stat_boost || 0) * 4;
  return {
    stats: Object.fromEntries(STATS.map((k) => [k, s])),
    money: (u.money_boost || 0) * 5000,
    knownPrefs: u.senpai_notes ? { ...(meta.discoveredPrefs || {}) } : {},
    energyBonus: u.energy_boost ? 6 : 0,
    observatory: !!u.observatory,
    wardrobe: !!u.wardrobe,
    dejaVu: !!u.deja_vu,
    lucky: !!u.lucky_charm,
  };
}
export { totalDays };
