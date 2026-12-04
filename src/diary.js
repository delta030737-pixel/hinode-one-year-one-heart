// End-of-day diary entries composed from what actually happened that day.
import { streamFor } from './rng.js';
import { MOODS, STAGES } from './config.js';
import { WEATHER } from './weather.js';
import { fmtDate } from './calendar.js';

const pick = (r, a) => a[Math.floor(r.next() * a.length)];

export function writeDiary(run, day, weather) {
  const log = run.dayLog;
  const r = streamFor(run.seed, 'diary', day);
  const lines = [];
  const metHer = log.filter((e) => e.k === 'met');
  const talks = log.filter((e) => e.k === 'talk');
  const gifts = log.filter((e) => e.k === 'gift');
  const mems = log.filter((e) => e.k === 'memory' && e.weight >= 3);
  const kept = log.filter((e) => e.k === 'promise_kept');
  const broken = log.filter((e) => e.k === 'promise_broken');
  const acts = log.filter((e) => e.k === 'act');
  const stageUp = log.find((e) => e.k === 'stage');
  const msReady = log.find((e) => e.k === 'ms_ready');
  const wx = WEATHER[weather]?.name.toLowerCase() || 'quiet';
  const name = 'Hinode';

  // Weather/day opener
  lines.push(pick(r, [`A ${wx} day.`, `${wx[0].toUpperCase() + wx.slice(1)} weather today.`, `Today was ${wx}.`]));

  if (stageUp) {
    lines.push({
      2: `Something changed between ${name} and me today. I can't stop thinking about it.`,
      3: `${name} and I are... dating. Officially. I keep re-reading that sentence.`,
      4: `She said yes. I'm holding a promise I intend to keep for the rest of my life.`,
      5: `We made a vow at the shrine. Someday, for real. I've never been so sure of anything.`,
    }[stageUp.v] || '');
  }
  if (msReady && !stageUp) lines.push({
    2: 'Tomorrow feels different somehow. The forecast says rain after school...',
    3: 'I can\'t keep it to myself any longer. Tomorrow, I\'m going to tell her.',
    4: 'The ring is ready. Tomorrow I\'ll ask her to meet me.',
    5: 'Hinode said she wants to see me tomorrow. Something important, she said.',
  }[msReady.stage] || '');
  for (const m of mems.slice(0, 2)) {
    lines.push(pick(r, [`I want to remember this: ${m.title.toLowerCase()}.`, `Today: ${m.title}. I'll keep this one.`, `${m.title}. I don't think I'll ever forget it.`]));
  }
  if (metHer.length) {
    const mood = metHer[metHer.length - 1].mood;
    const moodTxt = {
      happy: 'She was in a great mood — her laugh carried all the way down the street.',
      playful: 'She was playful as ever, poking fun at me every chance she got.',
      teasing: 'She teased me mercilessly. I think I secretly like it.',
      shy: 'She was oddly quiet and kept looking away. Was she... shy?',
      embarrassed: 'She went red at least twice today. I\'m keeping count.',
      curious: 'She asked me so many questions today. It felt like she really wanted to know me.',
      tired: 'She looked exhausted. I hope she\'s sleeping enough.',
      sad: 'Something was weighing on her today. I wish I knew how to help more.',
      annoyed: 'She was in a bad mood. I tried to give her space.',
      romantic: 'The way she looked at me today... my heart still hasn\'t calmed down.',
      jealous: 'She seemed upset when she saw me with Mina. Jealous? Her?',
      excited: 'She was bouncing off the walls with excitement. It was contagious.',
    }[mood];
    if (moodTxt) lines.push(moodTxt);
    const good = talks.filter((t) => t.q === 'great' || t.q === 'good').length;
    const bad = talks.filter((t) => t.q === 'bad' || t.q === 'awful').length;
    if (bad > good && bad > 0) lines.push(pick(r, ['I think I said the wrong thing. I need to read her better.', 'That conversation didn\'t go how I hoped. Tomorrow I\'ll do better.']));
    else if (good > 0) lines.push(pick(r, ['I think I\'m starting to understand her.', 'We talked for ages. Time goes too fast with her.', 'She laughed at my joke. A real laugh.']));
  }
  for (const g of gifts) {
    lines.push({ love: `I gave her ${g.name}. Her face lit up — I think I got it exactly right.`, like: `I gave her ${g.name}. She seemed happy.`, neutral: `I gave her ${g.name}. She said thanks, politely. Hmm.`, dislike: `I gave her ${g.name}. Big mistake. Note to self: never again.` }[g.tier]);
  }
  for (const k of kept) lines.push(`I kept my promise: ${k.text.replace(/\s*\(.*\)\s*\.?$/, '')}.`);
  for (const b of broken) lines.push(`I broke my promise to her. ${b.text.replace(/\s*\(.*\)\s*\.?$/, '')}... I can't stop thinking about her waiting.`);

  if (!metHer.length && !stageUp) {
    const tags = acts.map((a) => a.tag);
    if (tags.includes('job')) lines.push(pick(r, ['Worked hard today. My wallet is happier than my feet.', 'Another shift done. Saving up.']));
    if (tags.includes('study')) lines.push(pick(r, ['Studied a lot. My brain feels like warm mochi.', 'Hit the books today. Progress, slowly.']));
    if (tags.includes('exercise')) lines.push(pick(r, ['Trained hard. Everything aches.', 'Ran until my lungs burned. Worth it.']));
    if (tags.includes('art')) lines.push('Spent time making things. It felt good.');
    if (tags.includes('rest') || tags.includes('relax')) lines.push('Took it easy today.');
    if (run.hin.stage >= 2) lines.push(pick(r, [`Didn't see ${name} today. I missed her more than I expected.`, `I wonder what ${name} did today.`]));
    else if (run.hin.met > 0) lines.push(pick(r, [`No sign of ${name} today.`, `I wonder where ${name} spends her days...`]));
  }
  // Zo, the rival: what you saw, what you heard, how you feel about it
  if (log.some((e) => e.k === 'zo_met')) lines.push('Met a third-year called Zo today. Quiet. Watches everything. Hinode seems to know him well.');
  const zoSeen = log.filter((e) => e.k === 'zo_seen');
  if (zoSeen.length && run.zo) {
    const st = run.flags.hin_with_zo ? 'together' : run.zo.hz >= 60 ? 'drawn' : run.zo.hz >= 40 ? 'close' : 'friends';
    lines.push({ friends: pick(r, ['Zo was with Hinode again. They talk like old friends.', 'Saw Hinode and Zo together. She teases him the way she teases me. Almost.']),
      close: pick(r, ['Hinode and Zo were laughing at something only they understood. I didn\'t like how that felt.', 'Zo was with her again. She seems so comfortable around him.']),
      drawn: pick(r, ['The way Hinode looks at Zo lately... I wonder what she actually feels.', 'I don\'t want to lose the moments I have with her. Seeing her with Zo today made that very clear.']),
      together: 'Hinode and Zo, walking home together. I\'m happy for her. Mostly. I\'m working on the rest.' }[st]);
  }
  const zt = log.find((e) => e.k === 'zo_talk');
  if (zt && !zoSeen.length) lines.push({ 'Genuine Friends': 'Hung out with Zo. Weird to think we\'re friends now.', 'Mutual Respect': 'Talked with Zo. He\'s easier to like than I wanted.', 'Competitive Rivals': 'Ran into Zo. It was tense.', 'Awkward Rivals': 'Talked with Zo. Awkward, but okay.', 'Friendly Rivals': 'Zo and I traded jabs today. Friendly ones. Mostly.' }[zt.label] || 'Talked with Zo for a bit. Maybe I should get to know him better.');
  for (const n of log.filter((e) => e.k === 'zo_news')) lines.push(n.text);
  const stat = log.find((e) => e.k === 'stat_milestone');
  if (stat) lines.push(`I feel like I've really improved my ${stat.name.toLowerCase()} lately.`);
  const text = lines.filter(Boolean).join(' ');
  return { day, date: fmtDate(day), text, stage: run.hin.stage, mood: metHer.length ? metHer[metHer.length - 1].mood : null, weather };
}
