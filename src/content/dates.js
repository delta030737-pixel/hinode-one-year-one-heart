// Tokimeki Memorial-style dating loop: phone her in the evening, pick a spot for your next day off,
// she accepts or turns you down, you meet at the spot, and the date ends with a scored result card.
import { dateOf, isSchoolDay, fmtDate, totalDays } from '../calendar.js';
import { effStat } from '../state.js';
import { streamFor } from '../rng.js';
import { weatherFor, isWet } from '../weather.js';
import { gainAP, gainTrust } from '../affection.js';
import { openPromise } from '../memory.js';
import { HOOKS } from '../dialogue.js';

const H = (h, f, e) => ({ h, f, e });
const N = (n) => ({ n });

// like: how much she enjoys the place (0–3). pref: one of her preferences it matches. stat: what makes you good company there.
export const SPOTS = [
  { id: 'park', name: 'Cherry blossoms at Kotori Park (free)', short: 'Kotori Park', loc: 'park', bg: 'park', cost: 0, like: 2, months: [4], outdoor: true, stat: 'cha',
    intro: [N('Pink petals drift over the paths of Kotori Park. Families everywhere, picnic sheets, a man asleep under a tree.'), H('Ahh, it\'s so pretty! Hold still, I need a photo of you with blossoms in your hair.', 'happy', 'note')],
    talk: [{ t: 'Pose dramatically for her camera.', tone: 'joke' }, { t: 'Take her camera and photograph her instead.', tone: 'flirt' }, { t: 'Tell her the petals suit her.', tone: 'sincere' }] },
  { id: 'cafe', name: 'Parfait at Café Hoshizora (¥1,200)', short: 'Café Hoshizora', loc: 'cafe', bg: 'cafe', cost: 1200, like: 2, pref: 'food', stat: 'cha',
    intro: [N('Café Hoshizora. A parfait the size of a vase arrives between you, with two long spoons.'), H('Rules: the strawberries are mine. All of them. Don\'t argue.', 'tease')],
    talk: [{ t: 'Steal one strawberry anyway.', tone: 'tease' }, { t: 'Give her all of yours.', tone: 'support' }, { t: 'Ask what she\'d photograph in here.', tone: 'sincere' }] },
  { id: 'arcade', name: 'Game Center Neon (¥1,000)', short: 'Game Center Neon', loc: 'arcade', bg: 'arcade', cost: 1000, like: 2, pref: 'game', stat: 'fit',
    intro: [N('Game Center Neon: flashing lights, crane games, and a crowd around Beat Sakura DX.'), H('Rhythm game. You and me. Loser buys the purikura.', 'excited', 'exclaim')],
    talk: [{ t: 'Play to win. No mercy.', tone: 'tease' }, { t: 'Let her win, very obviously.', tone: 'joke' }, { t: 'Win her a plush at the crane game.', tone: 'flirt' }] },
  { id: 'shopping', name: 'Window shopping on the shopping street (¥500)', short: 'Shopping Street', loc: 'shotengai', bg: 'shotengai', cost: 500, like: 1, stat: 'cha',
    intro: [N('The shopping street on a day off: taiyaki, a bookshop sale, a camera shop with second-hand lenses in the window.'), H('Ooh, a 50mm lens. Don\'t let me buy it. ...Okay, let me look at it. Just look.', 'curious')],
    talk: [{ t: 'Tell her to treat herself.', tone: 'support' }, { t: 'Drag her away from the lens.', tone: 'tease' }, { t: 'Ask her to teach you about lenses.', tone: 'sincere' }] },
  { id: 'riverside', name: 'Photo walk by the river (free)', short: 'Riverside', loc: 'riverside', bg: 'riverside', cost: 0, like: 2, pref: 'hobby', outdoor: true, stat: 'cre',
    intro: [N('A slow walk along the embankment. She stops every twenty steps to photograph something you didn\'t notice.'), H('Look how the light hits the water. No, not there. Lower. Lower. ...There.', 'smile')],
    talk: [{ t: 'Point out something beautiful she missed.', tone: 'sincere' }, { t: 'Skip stones while she shoots.', tone: 'joke' }, { t: 'Just walk beside her quietly.', tone: 'space' }] },
  { id: 'beach', name: 'Day trip to Shiosai Beach (¥2,500)', short: 'Shiosai Beach', loc: 'station', bg: 'beach', cost: 2500, like: 3, months: [7, 8, 9], outdoor: true, stat: 'fit',
    intro: [N('An hour of rattling train later: Shiosai Beach, glittering and loud.'), H('SEA! {jr}, the SEA! Last one in buys shaved ice!', 'excited', 'exclaim')],
    talk: [{ t: 'Race her into the waves.', tone: 'joke' }, { t: 'Build her a sandcastle with a moat.', tone: 'support' }, { t: 'Say she looks good in summer.', tone: 'flirt' }] },
  { id: 'shrine', name: 'Autumn leaves at Hikari Shrine (free)', short: 'Hikari Shrine', loc: 'shrine', bg: 'shrine', cost: 0, like: 2, months: [10, 11], outdoor: true, stat: 'cre',
    intro: [N('The maples around Hikari Shrine have turned red and gold. Leaves crunch under every step.'), H('Autumn is the best season for photos. Don\'t tell spring I said that.', 'smile')],
    talk: [{ t: 'Catch a falling leaf and give it to her.', tone: 'flirt' }, { t: 'Draw her a fortune slip and read it dramatically.', tone: 'joke' }, { t: 'Ask what she wished for last New Year.', tone: 'sincere' }] },
  { id: 'lights', name: 'Christmas illuminations (¥800)', short: 'Shopping Street', loc: 'shotengai', bg: 'shotengai', cost: 800, like: 3, months: [12], slot: 2, stat: 'cha',
    intro: [N('Evening. The shopping street is wrapped in thousands of tiny lights. Your breath turns white.'), H('It\'s so pretty... Hey. Your hands look cold.', 'blush')],
    talk: [{ t: 'Hold her hand.', tone: 'flirt' }, { t: 'Buy two cans of hot cocoa.', tone: 'support' }, { t: 'Make fun of the giant inflatable Santa.', tone: 'joke' }] },
  { id: 'stars', name: 'Stargazing at the old observatory (free)', short: 'Old Observatory', loc: 'observatory', bg: 'observatory', cost: 0, like: 2, pref: 'stars', slot: 2, outdoor: true, needLoc: true, stat: 'int',
    intro: [N('The hill behind the old observatory. The whole sky, close enough to touch.'), H('That one\'s Vega. And that one\'s... the Startled Hamster. I just named it.', 'grin')],
    talk: [{ t: 'Name a constellation after her.', tone: 'flirt' }, { t: 'Explain how far away the light really is.', tone: 'sincere' }, { t: 'Lie back and say nothing.', tone: 'space' }] },
];
export const spotById = (id) => SPOTS.find((s) => s.id === id);

// next day off (weekend, holiday or school break) within a week, with no other promise
export function nextFreeDay(run) {
  for (let d = run.day + 1; d <= run.day + 7 && d < totalDays() - 1; d++) {
    if (isSchoolDay(d)) continue;
    if (run.promises.some((p) => p.state === 'open' && p.day === d)) continue;
    return d;
  }
  return null;
}
export function spotsFor(run, day) {
  const { m } = dateOf(day);
  return SPOTS.filter((s) => (!s.months || s.months.includes(m)) && (!s.needLoc || run.meta?.observatory || run.world.chains.includes('observatory')));
}

// will she say yes? stage, affection, trust and mood matter; she loves some places more than others
export function acceptScore(run, spot, day) {
  const h = run.hin;
  let s = h.ap / 10 + (h.stage - 1) * 12 + h.trust / 4 + spot.like * 4 + (spot.pref ? 8 : 0);
  if (['romantic', 'happy', 'excited', 'playful'].includes(h.mood)) s += 6;
  if (['annoyed', 'sad', 'jealous'].includes(h.mood)) s -= 12;
  if (h.mood === 'tired' || h.fatigue > 80) s -= 6;
  if (run.flags.date_last && day - (run.flags.date_last - 1) < 5) s -= 6;  // just went out
  s -= Math.min(15, (run.flags.date_declines || 0) * 3);                    // you keep asking
  if (run.flags['broke_date']) s -= 8;                                       // you stood her up before
  return s + streamFor(run.seed, 'dateask', day, spot.id).next() * 20;
}
export const ACCEPT_AT = 45;

export function inviteChoice(run) {
  const day = nextFreeDay(run);
  if (day == null || openPromise(run, 'date')) return null;
  run.flags._date_label = fmtDate(day);
  const opts = spotsFor(run, day).map((spot) => ({
    t: spot.name, noAp: true, need: spot.cost ? { money: spot.cost } : undefined,
    fx: { call: (r) => { r.flags._date_yes = acceptScore(r, spot, day) >= ACCEPT_AT; if (r.flags._date_yes) r.flags.date_spot = spot.id; else r.flags.date_declines = (r.flags.date_declines || 0) + 1; } },
    go: [{ if: { flag: '_date_yes' }, then: [
      ...(spot.like >= 3 || (spot.pref && run.knownPrefs[spot.pref]) ? [H('Really?! I\'ve wanted to go there forever! Yes! Obviously yes!', 'excited', 'heart')]
        : run.hin.stage >= 3 ? [H('A date with my favourite person? Hmm, let me check my very busy schedule... Yes.', 'love', 'heart')]
        : [H('...Just the two of us? ...Okay. Sure. Don\'t be late.', 'blush')]),
      { fx: { unflag: 'date_declines', promise: { id: 'date', text: 'Date with Hinode: ' + spot.short, day, slot: spot.slot ?? 1, loc: spot.loc } } },
      N('It\'s a date. Don\'t forget: {f:_date_label}, ' + (spot.slot === 2 ? 'evening' : 'afternoon') + ', ' + spot.short + '.'),
    ], else: [{ pick: [
      [H('Ahh, sorry! I\'m helping at the shop that day. Mum would kill me.', 'neutral')],
      [H('Hmm... I think I\'ll pass this time. Sorry, {jr}.', 'neutral')],
      [H('That day? I\'ve got plans with my friends. Ask me again sometime, okay?', 'smile')],
      [H('Ehh, with you? ...Kidding. Mostly. Not this time.', 'tease')],
    ] }] }],
  }));
  opts.push({ t: 'Never mind.', noAp: true, go: [H('Hm? You went quiet. Weirdo.', 'tease')] });
  return { t: 'Ask her out for {f:_date_label}.', noAp: true, go: [H('Ooh? Are you asking me out? Where to?', 'curious', 'question'), { choice: opts }] };
}

// ---- the date itself
export const DATE_EVENT = { id: 'date_spot', phase: 'arrive', prio: 93, once: false, when: { promise: 'date', fn: (run, ctx) => { const p = openPromise(run, 'date'); return !!p && p.day === run.day && p.slot === run.slot && (ctx.loc ?? run.location) === p.loc; } },
  lines: [{ call: 'date_spot' }] };

const VERDICTS = [[80, 'She had the time of her life ♥'], [60, 'She really enjoyed herself'], [40, 'She had a nice time'], [20, 'She seemed a little bored'], [0, 'It was awkward...']];
export function dateScore(run, spot) {
  const pref = spot.pref ? 12 : 0;
  const place = spot.like * 12 + pref;
  const talk = Math.min(36, (run.flags._dq || 0) * 6);
  const you = Math.round(Math.min(20, effStat(run, 'cha') / 5 + effStat(run, spot.stat) / 10));
  const rain = spot.outdoor && isWet(weatherFor(run, run.day)) ? -12 : 0;
  const same = run.flags.date_prev === spot.id ? -10 : 0;
  const total = Math.max(0, Math.min(100, place + talk + you + rain + same));
  return { place, talk, you, rain, same, total, hearts: Math.round(total / 20), verdict: VERDICTS.find(([n]) => total >= n)[1] };
}
const Q = { byQuality: { great: [{ fx: { counter: { _dq: 3 } } }], good: [{ fx: { counter: { _dq: 2 } } }], ok: [{ fx: { counter: { _dq: 1 } } }], default: [] } };

HOOKS.date_spot = (scene) => {
  const run = scene.run; const spot = spotById(run.flags.date_spot) || SPOTS[1];
  const wet = spot.outdoor && isWet(weatherFor(run, run.day));
  return [
    { fx: { call: (r) => { r.flags._dq = 0; } } },
    { bg: spot.bg },
    { show: 'stand_happy' },
    { byStage: { 1: [H('You came! On time, even. I\'m impressed, {jr}.', 'smile')], 3: [H('There you are! I\'ve been waiting for, like, two minutes. Unforgivable.', 'love', 'heart')] } },
    ...(spot.cost ? [N('You pay ¥' + spot.cost.toLocaleString('en-US') + '.'), { fx: { money: -spot.cost } }] : []),
    ...spot.intro,
    ...(wet ? [N('Then the sky opens. Rain. Of course.'), H('...Ahaha. Well. It\'s memorable, at least.', 'neutral')] : []),
    { choice: spot.talk.map((o) => ({ ...o })) }, Q,
    N('The hours go by faster than you expect.'),
    H('Hey, {jr}... how should we finish today?', 'curious'),
    { choice: [
      { t: 'Walk her home.', tone: 'support' },
      { t: 'Ask for a photo of the two of you.', tone: 'sincere' },
      { t: '"Let\'s do this again. Soon."', tone: 'flirt' },
    ] }, Q,
    { card: (r) => { const s = dateScore(r, spot); r.flags._date_score = s.total; return {
      title: 'Date Result', sub: spot.short, hearts: s.hearts, verdict: s.verdict,
      rows: [{ label: 'The place', value: s.place, max: 48 }, { label: 'Conversation', value: s.talk, max: 36 }, { label: 'Your charm', value: s.you, max: 20 },
        ...(s.rain ? [{ label: 'Rain', value: s.rain, max: 20 }] : []), ...(s.same ? [{ label: 'Same place again', value: s.same, max: 20 }] : [])],
      total: { label: 'Her impression', value: s.total, max: 100 } }; } },
    { if: { fn: (r) => r.flags._date_score >= 60 }, then: [H('Today was really, really fun. ...Thanks for asking me.', 'love', 'heart')],
      else: [{ if: { fn: (r) => r.flags._date_score >= 40 }, then: [H('That was nice. See you at school, {jr}.', 'smile')], else: [H('...Well. Thanks for today, I guess.', 'neutral')] }] },
    { fx: { keep: 'date', met: true, call: (r, out) => {
      const sc = r.flags._date_score || 0;
      out.push({ k: 'ap', v: gainAP(r, Math.round(sc / 4)) });
      if (sc >= 60) gainTrust(r, 2);
      if (sc < 20) r.hin.vibe = Math.max(-6, r.hin.vibe - 1);
      if (r.hin.stage >= 3) r.hin.dates++;
      r.flags.date_last = r.day + 1; r.flags.date_prev = spot.id; r.flags.date_count = (r.flags.date_count || 0) + 1;
      r.energy = Math.max(0, r.energy - 12);
    }, mem: { id: 'date_' + spot.id, cat: 'place', title: 'Date: ' + spot.short, text: 'You asked her out on the phone, and she said yes. A date at ' + spot.short + '.', weight: 3, album: true, face: 'love' } } },
    { show: null },
  ];
};

// TokiMemo has the phone from day one; here she hands you her number once you're friendly enough
export const NUMBER_EVENT = { id: 'number_swap', phase: 'hangout', prio: 62, when: [{ stageMax: 1 }, { notFlag: 'has_number' }, { metMin: 6 }, { ap: 90 }], lines: [
  { show: 'stand_smile' },
  H('Wait. I just realised the photo club contact list doesn\'t have you on it. That\'s a crime.', 'curious'),
  H('Give me your phone. ...There. Now you have my number. Don\'t spam me. Or do. Within reason.', 'tease'),
  { fx: { flag: 'has_number', mem: { id: 'phone_number', cat: 'first', title: 'Her number', text: 'She typed her number into your phone herself. "Don\'t spam me."', weight: 3 } } },
  N('(You can now call Hinode from your room in the evening, and ask her out on your days off.)'),
  { show: null },
] };
