/**
 * 1900 date system (Microsoft: "Differences between the 1900 and the 1904 date system").
 * Serial 1 is 01/01/1900. Excel wrongly treats 1900 as a leap year, inherited from Lotus 1-2-3:
 * serial 60 is the non-existent 29/02/1900 and serial 61 is 01/03/1900.
 */
export const MAX_SERIAL = 2958465; // 31/12/9999

const isLeapReal = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
/** Excel's calendar: 1900 is a leap year. */
const isLeapExcel = (y: number): boolean => y === 1900 || isLeapReal(y);

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const daysInMonthExcel = (y: number, m: number): number =>
  m === 2 && isLeapExcel(y) ? 29 : MONTH_DAYS[m - 1]!;
export const daysInMonth = daysInMonthExcel;

/** Days from 01/01/1900 (serial 1) to 01/01/y in Excel's calendar. */
function daysBeforeYear(y: number): number {
  const real = (yy: number) =>
    (yy - 1) * 365 + Math.floor((yy - 1) / 4) - Math.floor((yy - 1) / 100) + Math.floor((yy - 1) / 400);
  return real(y) - real(1900) + (y > 1900 ? 1 : 0);
}

function daysBeforeMonth(y: number, m: number): number {
  let d = 0;
  for (let k = 1; k < m; k++) d += daysInMonthExcel(y, k);
  return d;
}

/**
 * Serial number of a date, with the overflow rules of DATE: months and days outside their
 * range carry over (DATE(2026,14,1) = 01/02/2027, DATE(2026,3,0) = 28/02/2026).
 * Year must already be normalized (1900..9999). Returns NaN when out of Excel's range.
 */
export function serialFromYmd(year: number, month: number, day: number): number {
  const y = year + Math.floor((month - 1) / 12);
  const m = ((((month - 1) % 12) + 12) % 12) + 1;
  if (y < 1900 || y > 9999) return NaN;
  const serial = daysBeforeYear(y) + daysBeforeMonth(y, m) + day;
  if (serial < 0 || serial > MAX_SERIAL) return NaN;
  return serial;
}

export interface Ymd {
  year: number;
  month: number;
  day: number;
}

/** Calendar date of a serial (time part ignored). Serial 0 is "00/01/1900". */
export function ymdFromSerial(serial: number): Ymd {
  const s = Math.floor(serial);
  if (s === 0) return { year: 1900, month: 1, day: 0 };
  if (s === 60) return { year: 1900, month: 2, day: 29 };
  // Serials after 60 are shifted by the fake leap day.
  const realDays = s < 60 ? s : s - 1;
  const d = new Date(Date.UTC(1899, 11, 31) + realDays * 86400000);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/** Weekday as Excel computes it: serial 1 (01/01/1900) is a Sunday. Returns 0 = Sunday … 6 = Saturday. */
export function weekday0(serial: number): number {
  return (((Math.floor(serial) - 1) % 7) + 7) % 7;
}

export interface Hms {
  hour: number;
  minute: number;
  second: number;
}

/** Time of day, rounded to the nearest second (as displayed by Excel). */
export function hmsFromSerial(serial: number): Hms {
  const frac = serial - Math.floor(serial);
  let secs = Math.round(frac * 86400);
  if (secs >= 86400) secs = 86399;
  return { hour: Math.floor(secs / 3600), minute: Math.floor((secs % 3600) / 60), second: secs % 60 };
}

/** Adds months like EDATE: the day is clamped to the end of the target month. */
export function addMonths(serial: number, months: number): number {
  const { year, month, day } = ymdFromSerial(serial);
  const total = year * 12 + (month - 1) + months;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  if (y < 1900 || y > 9999) return NaN;
  return serialFromYmd(y, m, Math.min(day, daysInMonthExcel(y, m)));
}

export const MONTHS = {
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  fr: [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre',
  ],
};
/** Abbreviations used by the "mmm" code. French: UNVERIFIED #8. */
export const MONTHS_SHORT = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  fr: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
};
export const DAYS = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
};
export const DAYS_SHORT = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  fr: ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'],
};
