// The player's own thoughts, shown in the text window between scenes — the quiet "what should I do today?"
// voice of a 90s dating sim. Pure logic: reads the run, never changes it.
import { dateOf, season, isSchoolDay, holidays } from './calendar.js';
import { streamFor } from './rng.js';
import { LOCATIONS } from './data/locations.js';
import { hinodeLocation } from './schedule.js';
import { ensureZo, zoLocation } from './zo.js';

const pick = (r, a) => a[Math.floor(r.next() * a.length)];

export function monologue(run, g) {
  const r = streamFor(run.seed, 'mono', run.day, run.slot, run.location);
  const { m, d, dow } = dateOf(run.day); const loc = run.location; const L = LOCATIONS[loc];
  const hl = hinodeLocation(run, run.day, run.slot); const hinHere = hl === loc;
  const z = ensureZo(run); const zoHere = z.met && zoLocation(run) === loc;
  const opts = [];
  // things that matter most come first
  const promise = run.promises?.find((p) => p.state === 'open' && p.day === run.day && p.slot >= run.slot);
  if (promise) return `Don't forget: ${String(promise.text || 'my promise to Hinode').replace(/\.$/, '')}. I can't be late.`;
  const due = run.flags.ms_due;
  if (due && run.day >= due.day) return pick(r, ['Something is going to happen today. I can feel it.', 'My heart won\'t calm down. Today feels different.']);
  if (m === 1 && d === 1) return 'New Year\'s Day... and Hinode\'s birthday. I hope I got this right.';
  if (m === 12 && d >= 20) opts.push('Hinode\'s birthday is on New Year\'s Day. I should think about a present.');
  if (run.energy < 25) return pick(r, ['I\'m running on empty... maybe I should rest.', 'Yawn... if I push any harder, I\'ll fall asleep standing up.']);
  if (hinHere && zoHere) return pick(r, ['Hinode... and Zo. Together again. Act natural.', 'Both of them are here. Why is my heart beating so fast?']);
  if (hinHere) return pick(r, run.hin.stage >= 3 ? ['Hinode\'s here. Just seeing her makes my whole day.', 'There she is. ...Okay. Breathe.'] : ['Hinode\'s here! ...Act natural. Act natural.', 'It\'s Hinode. Should I go and talk to her?']);
  if (zoHere) opts.push('Zo\'s here. He hasn\'t noticed me... I think.', 'Zo is here, reading. I wonder what he\'s thinking about.');
  if (run.hin.lastMetDay != null && run.day - run.hin.lastMetDay >= 4 && run.day > 3) opts.push('I haven\'t seen Hinode in days. I wonder how she\'s doing.', 'It\'s been a while since I talked to Hinode... I miss her teasing.');
  // the day itself
  if (run.slot === 0) {
    if (isSchoolDay(run.day)) opts.push(pick(r, ['Morning. Another school day... what should I focus on?', 'The bell rings soon. Let\'s make today count.', 'I wonder what today will bring.']));
    else opts.push(pick(r, ['A day off. What should I do today?', 'No school today! Where should I go?', 'Hmm... what should I do today?']));
  } else if (run.slot === 1) opts.push(pick(r, ['Lunchtime already. Where to?', 'The afternoon\'s wide open.', 'Halfway through the day...']));
  else opts.push(pick(r, isSchoolDay(run.day) ? ['School\'s out. What now?', 'After school... this is the best part of the day.', 'The sun\'s getting low. One more thing before home?'] : ['Evening already. Time flies.', 'The streetlights are coming on.', 'One last thing before the day ends...']));
  if (L && loc !== 'home') opts.push(pick(r, [`${L.name}... what should I do here?`, `Here I am at ${L.name}.`]));
  if (loc === 'home' && run.slot === 2) opts.push('What should I do tomorrow, I wonder.');
  const se = season(run.day);
  opts.push({ spring: 'The cherry blossoms are everywhere. Spring makes everything feel possible.', summer: 'The cicadas are so loud today. Summer is really here.', autumn: 'The air smells like fallen leaves. Autumn already.', winter: 'My breath turns white. Winter is here.' }[se]);
  if (holidays()[run.day]) opts.push('It\'s a holiday. The whole town feels relaxed.');
  if (run.money < 1500) opts.push('My wallet is looking thin... maybe I should work a shift.');
  return pick(r, opts.filter(Boolean));
}
