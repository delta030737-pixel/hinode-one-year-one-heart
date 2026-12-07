// Real calendar: day index 0 = April 1 of START_YEAR, last day = March 31 next year.
import { T, lang } from './i18n.js';
import { START_YEAR } from './config.js';

const DAY_MS = 86400000;
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOW_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const monthLength = (y, m) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];

export function startDate(year = START_YEAR) { return Date.UTC(year, 3, 1); }
export function totalDays(year = START_YEAR) { return Math.round((Date.UTC(year + 1, 3, 1) - startDate(year)) / DAY_MS); }

export function dateOf(day, year = START_YEAR) {
  const d = new Date(startDate(year) + day * DAY_MS);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), dow: d.getUTCDay() };
}
export function dayOf(m, d, year = START_YEAR) {
  const y = m >= 4 ? year : year + 1;
  return Math.round((Date.UTC(y, m - 1, d) - startDate(year)) / DAY_MS);
}
// nth weekday (0=Sun) of month m (e.g. 2nd Monday)
export function nthWeekday(m, n, dow, year = START_YEAR) {
  const y = m >= 4 ? year : year + 1;
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const date = 1 + ((dow - first + 7) % 7) + (n - 1) * 7;
  return dayOf(m, date, year);
}

export function season(day, year = START_YEAR) {
  const { m } = dateOf(day, year);
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return 'winter';
}
export const SEASON_NAMES = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };

let _holidayCache = {};
export function holidays(year = START_YEAR) {
  if (_holidayCache[year]) return _holidayCache[year];
  const h = {};
  const add = (day, name) => { h[day] = name; };
  add(dayOf(4, 29, year), 'Showa Day');
  add(dayOf(5, 3, year), 'Constitution Day');
  add(dayOf(5, 4, year), 'Greenery Day');
  add(dayOf(5, 5, year), "Children's Day");
  add(nthWeekday(7, 3, 1, year), 'Marine Day');
  add(dayOf(8, 11, year), 'Mountain Day');
  add(nthWeekday(9, 3, 1, year), 'Respect for the Aged Day');
  add(dayOf(9, 23, year), 'Autumnal Equinox');
  add(nthWeekday(10, 2, 1, year), 'Sports Day');
  add(dayOf(11, 3, year), 'Culture Day');
  add(dayOf(11, 23, year), 'Labour Thanksgiving');
  add(dayOf(1, 1, year), "New Year's Day");
  add(nthWeekday(1, 2, 1, year), 'Coming of Age Day');
  add(dayOf(2, 11, year), 'Foundation Day');
  add(dayOf(2, 23, year), "Emperor's Birthday");
  add(dayOf(3, 20, year), 'Vernal Equinox');
  return (_holidayCache[year] = h);
}

// School terms & breaks
export function breakName(day, year = START_YEAR) {
  const { m, d } = dateOf(day, year);
  if (m === 4 && d < 8) return 'Spring Break';
  if ((m === 7 && d >= 20) || m === 8) return 'Summer Break';
  if ((m === 12 && d >= 24) || (m === 1 && d <= 7)) return 'Winter Break';
  if (m === 3 && d >= 20) return 'Spring Break';
  return null;
}
export function isSchoolDay(day, year = START_YEAR) {
  const { dow } = dateOf(day, year);
  if (dow === 0 || dow === 6) return false;
  if (holidays(year)[day]) return false;
  if (breakName(day, year)) return false;
  return true;
}
// School buildings (clubs, library, self-study) are open Mon–Sat all year,
// closed on Sundays, national holidays and the New Year break (Dec 29 – Jan 3).
export function isSchoolOpen(day, year = START_YEAR) {
  const { m, d, dow } = dateOf(day, year);
  if (dow === 0) return false;
  if (holidays(year)[day]) return false;
  if ((m === 12 && d >= 29) || (m === 1 && d <= 3)) return false;
  return true;
}
export function isWeekend(day, year = START_YEAR) { const { dow } = dateOf(day, year); return dow === 0 || dow === 6; }

export function fmtDate(day, year = START_YEAR) {
  const { m, d, dow } = dateOf(day, year);
  if (lang() === 'th') return `${d} ${TH_MON[m - 1]} (${T(DOW[dow])})`;
  return `${MONTHS[m - 1].slice(0, 3)} ${d} (${DOW[dow]})`;
}
export function fmtDateLong(day, year = START_YEAR) {
  const { y, m, d, dow } = dateOf(day, year);
  if (lang() === 'th') return `${T(DOW_FULL[dow])}ที่ ${d} ${T(MONTHS[m - 1])} ${y}`;
  return `${DOW_FULL[dow]}, ${MONTHS[m - 1]} ${d}, ${y}`;
}
const TH_MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export { DOW, DOW_FULL, MONTHS, TH_MON };
