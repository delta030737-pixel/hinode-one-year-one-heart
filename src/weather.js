// Deterministic weather per day.
import { streamFor } from './rng.js';
import { dateOf, season } from './calendar.js';

export const WEATHER = {
  sunny:  { name: 'Sunny',  icon: '☀' },
  cloudy: { name: 'Cloudy', icon: '☁' },
  rain:   { name: 'Rain',   icon: '☂' },
  storm:  { name: 'Storm',  icon: '⛈' },
  snow:   { name: 'Snow',   icon: '❄' },
};

export function weatherFor(run, day) {
  if (run.weatherOverride && run.weatherOverride[day]) return run.weatherOverride[day];
  const r = streamFor(run.seed, 'weather', day);
  const { m } = dateOf(day);
  const s = season(day);
  const traits = run.world.traits;
  let w = { sunny: 5, cloudy: 3, rain: 2, storm: 0, snow: 0 };
  if (m === 6 || (m === 7 && dateOf(day).d < 15)) w = { sunny: 2, cloudy: 3, rain: 6, storm: 1 }; // tsuyu
  if (s === 'summer' && m !== 6) w = { sunny: 7, cloudy: 2, rain: 1, storm: m === 9 ? 1 : 0.5 };
  if (m === 9) w = { sunny: 4, cloudy: 3, rain: 3, storm: 1 };
  if (s === 'autumn' && m > 9) w = { sunny: 6, cloudy: 3, rain: 1.5 };
  if (s === 'winter') w = { sunny: 5, cloudy: 3, rain: 0.8, snow: m === 12 ? 0.8 : 1.6 };
  if (traits.includes('rainy')) { w.rain = (w.rain || 0) * 1.7 + 0.5; }
  if (traits.includes('snowy') && s === 'winter') { w.snow = (w.snow || 0) * 2.5 + 0.8; }
  if (traits.includes('heatwave') && s === 'summer') { w.sunny += 3; w.rain = (w.rain || 0) * 0.6; }
  return r.weighted(w);
}
export const isWet = (w) => w === 'rain' || w === 'storm';
