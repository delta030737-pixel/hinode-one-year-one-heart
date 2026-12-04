// ============================================================
// Centralised balance & configuration. Every tunable number lives here.
// ============================================================
export const SAVE_VERSION = 4;
export const GAME_VERSION = '1.1.0';

export const START_YEAR = 2027;           // Apr 1 2027 → Mar 31 2028 (2028 is a leap year)
export const SLOTS = ['morning', 'afternoon', 'evening'];
export const SLOT_LABELS = ['Morning', 'Afternoon', 'After School'];

export const STATS = ['int', 'cha', 'fit', 'cre', 'con'];
export const STAT_NAMES = { int: 'Intelligence', cha: 'Charm', fit: 'Fitness', cre: 'Creativity', con: 'Confidence' };
export const STAT_SHORT = { int: 'INT', cha: 'CHA', fit: 'FIT', cre: 'CRE', con: 'CON' };

export const BAL = {
  statCap: 100,
  // gain multiplier = max(minGainMult, 1 - stat/softCapDivisor)  → slower growth near cap
  gainScale: 0.42,          // global multiplier on every stat gain
  softCapDivisor: 104,      // gain *= (1 - stat/divisor)^softCapPower
  softCapPower: 1.25,
  minGainMult: 0.04,
  // repeating the same activity within the last N slots reduces gains
  repeatWindow: 6,
  repeatPenalty: 0.22,      // per repeat inside the window
  repeatFloor: 0.35,
  playerMoodGain: { low: 0.75, mid: 1.0, high: 1.15 }, // mood <35, 35-70, >70

  energyMax: 100,
  energyStart: 80,
  sleepRestore: 52,          // overnight base restore
  sleepMoodBonus: 10,        // extra when player mood > 70
  lowEnergyThreshold: 15,    // below this, actions cost mood

  moneyStart: 6000,
  moodStart: 60,
  repStart: 20,

  // Hinode affection
  apMax: 1000,
  trustMax: 100,
  dailyTalkDiminish: 0.55,   // 2nd+ hangout with her on the same day multiplies AP by this
  giftSameRepeatPenalty: 0.5,
  giftDailyLimit: 1,

  // Promise penalties
  promiseKeptTrust: 8,
  promiseBrokenTrust: -14,
  promiseBrokenAp: -40,
};

// Relationship stage gates. Stage N → N+1 needs these AND a milestone event.
export const STAGES = [
  null,
  { id: 1, name: 'Acquaintances', short: 'Acquaint.' },
  { id: 2, name: 'Crush', short: 'Crush' },
  { id: 3, name: 'Dating', short: 'Dating' },
  { id: 4, name: 'Engaged', short: 'Engaged' },
  { id: 5, name: 'Married', short: 'Married' },
];

export const STAGE_REQ = {
  2: { ap: 200, trust: 20, met: 8, understanding: 45, event: 'ms_umbrella' },
  3: { ap: 420, trust: 40, understanding: 60, daysInStage: 12, statAny: { cha: 30, con: 30 }, flags: ['knows_dream'], event: 'ms_confession' },
  4: { ap: 640, trust: 62, understanding: 66, daysInStage: 35, dates: 5, statSum: 230, stat: { con: 45 }, flags: ['supported_dream'], item: 'promise_ring', event: 'ms_promise' },
  5: { ap: 830, trust: 78, understanding: 70, daysInStage: 10, flags: ['met_family'], event: 'ms_wedding_vow' },
};

export const ENDING_ORDER = ['marriage', 'engaged', 'dating', 'zo_route', 'mutual', 'first_love', 'good_friends', 'missed'];

// Mood → affection multiplier & face
export const MOODS = {
  happy:       { name: 'Happy',       mult: 1.15, face: 'wink_heart', emote: 'note',        color: '#ffb84d' },
  playful:     { name: 'Playful',     mult: 1.10, face: 'neutral',    emote: 'note2',       color: '#ff8fb1' },
  teasing:     { name: 'Teasing',     mult: 1.05, face: 'grin',       emote: 'excite_marks',color: '#ff6f91' },
  shy:         { name: 'Shy',         mult: 1.10, face: 'blush',      emote: 'drops',       color: '#f7a8c4' },
  embarrassed: { name: 'Embarrassed', mult: 1.00, face: 'blush',      emote: 'swirl',       color: '#ff9aa2' },
  curious:     { name: 'Curious',     mult: 1.05, face: 'surprised',  emote: 'question',    color: '#9ad0ff' },
  tired:       { name: 'Tired',       mult: 0.80, face: 'sleepy',     emote: 'zz',          color: '#a59bd6' },
  sad:         { name: 'Sad',         mult: 0.85, face: 'sad',        emote: 'drops',       color: '#7f9cc9' },
  annoyed:     { name: 'Annoyed',     mult: 0.65, face: 'annoyed',    emote: 'anger',       color: '#e05a5a' },
  romantic:    { name: 'Romantic',    mult: 1.25, face: 'love',       emote: 'heart',       color: '#ff5e9c' },
  jealous:     { name: 'Jealous',     mult: 0.75, face: 'annoyed',    emote: 'cloud',       color: '#8fbf6a' },
  excited:     { name: 'Excited',     mult: 1.20, face: 'wink_heart', emote: 'exclaim',     color: '#ffd23f' },
};
export const MOOD_IDS = Object.keys(MOODS);

// Dialogue tones
export const TONES = ['tease', 'joke', 'sincere', 'support', 'flirt', 'space', 'honest'];

// tone score table: mood → tone → score (-2..+2). Positive = she appreciates it.
export const TONE_TABLE = {
  happy:       { tease: 1,  joke: 2,  sincere: 1,  support: 0,  flirt: 1,  space: -1, honest: 1 },
  playful:     { tease: 2,  joke: 2,  sincere: 0,  support: 0,  flirt: 1,  space: -1, honest: 0 },
  teasing:     { tease: 2,  joke: 1,  sincere: -1, support: 0,  flirt: 1,  space: -1, honest: 0 },
  shy:         { tease: -1, joke: 0,  sincere: 2,  support: 1,  flirt: 1,  space: 0,  honest: 1 },
  embarrassed: { tease: -1, joke: 1,  sincere: 1,  support: 1,  flirt: 0,  space: 1,  honest: 1 },
  curious:     { tease: 0,  joke: 1,  sincere: 1,  support: 0,  flirt: 0,  space: -1, honest: 2 },
  tired:       { tease: -2, joke: 0,  sincere: 1,  support: 2,  flirt: -1, space: 1,  honest: 0 },
  sad:         { tease: -2, joke: -1, sincere: 2,  support: 2,  flirt: -2, space: 0,  honest: 0 },
  annoyed:     { tease: -2, joke: -1, sincere: 1,  support: 0,  flirt: -2, space: 2,  honest: 1 },
  romantic:    { tease: 1,  joke: 0,  sincere: 2,  support: 1,  flirt: 2,  space: -2, honest: 0 },
  jealous:     { tease: -2, joke: -1, sincere: 2,  support: 1,  flirt: 1,  space: -1, honest: 2 },
  excited:     { tease: 1,  joke: 2,  sincere: 1,  support: 1,  flirt: 1,  space: -2, honest: 1 },
};
// flirting before she likes you is too forward
export const FLIRT_STAGE_MOD = { 1: -1, 2: 0, 3: 1, 4: 1, 5: 1 };
export const TALK_AP = { great: 16, good: 10, ok: 4, bad: -8, awful: -16 };
export const TALK_TRUST = { great: 3, good: 2, ok: 0, bad: -2, awful: -4 };

// Hinode's preferences (fixed personality; discovered through play)
export const PREFS = {
  food:   { label: 'Favourite food',   value: 'Strawberry daifuku', item: 'daifuku' },
  drink:  { label: 'Favourite drink',  value: 'Ramune',             item: 'ramune' },
  flower: { label: 'Favourite flower', value: 'Cosmos',             item: 'cosmos' },
  hobby:  { label: 'Hobby',            value: 'Film photography',   item: 'film_roll' },
  game:   { label: 'Arcade weakness',  value: 'Rhythm games',       item: null },
  dislike:{ label: 'Can\'t stand',     value: 'Bitter black coffee',item: 'black_coffee' },
  movies: { label: 'Secret love',      value: 'Cheesy horror films',item: 'horror_dvd' },
  stars:  { label: 'Night-time hobby', value: 'Stargazing',         item: 'star_map' },
};

export const NGPLUS_UNLOCKS = [
  { id: 'stat_boost',  name: 'Summer Training Notes', desc: '+4 to every starting stat per level.', max: 3, cost: [3, 5, 8] },
  { id: 'money_boost', name: 'Piggy Bank',            desc: '+¥5,000 starting money per level.',  max: 2, cost: [2, 4] },
  { id: 'senpai_notes',name: 'Senpai Notes',          desc: 'Start knowing every preference you discovered in earlier runs.', max: 1, cost: [4] },
  { id: 'energy_boost',name: 'Morning Person',        desc: '+6 overnight energy recovery.',       max: 1, cost: [5] },
  { id: 'observatory', name: 'Old Observatory',       desc: 'Unlocks the Old Observatory location and its event chain.', max: 1, cost: [3] },
  { id: 'wardrobe',    name: 'Retro Wardrobe',        desc: 'Start with the "Retro Jacket" outfit (+6 Charm).', max: 1, cost: [3] },
  { id: 'deja_vu',     name: 'Déjà Vu',               desc: 'Hinode sometimes senses she has lived this year before (extra dialogue & events).', max: 1, cost: [2] },
  { id: 'lucky_charm', name: 'Shrine Charm',          desc: 'Start with a lucky charm: +1 extra seeded daily opportunity.', max: 1, cost: [4] },
];

export const ENDING_STARS = { marriage: 8, engaged: 6, dating: 5, zo_route: 4, mutual: 4, first_love: 4, good_friends: 3, missed: 2 };
