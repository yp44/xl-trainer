/**
 * Reading numbers, percentages, dates and times written as text, with the conventions of a
 * locale. Used both for what the student types in a cell and for text → number coercion
 * ("2"+3 = 5, "15/03/2026"+0 = 46096 in French). docs/FONCTIONS.md §5.1 and §7.3.
 */
import type { Locale } from './locale/locale';
import type { PresetFormat } from './numberFormat';
import { MONTHS, MONTHS_SHORT, serialFromYmd, daysInMonth, ymdFromSerial } from './dates';
import { truncateDigits } from './tokenizer';

export interface ParsedNumber {
  value: number;
  format?: PresetFormat;
}

const SPACES = /[ \u00a0\u202f]/g;

/** Two-digit years: 00-29 → 2000-2029, 30-99 → 1930-1999 (Windows default). */
const fullYear = (y: string): number => {
  const n = Number(y);
  if (y.length <= 2) return n < 30 ? 2000 + n : 1900 + n;
  return n;
};

function dateSerial(y: number, m: number, d: number): number | undefined {
  if (m < 1 || m > 12 || d < 1 || y < 1900 || y > 9999) return undefined;
  if (d > daysInMonth(y, m)) return undefined;
  const s = serialFromYmd(y, m, d);
  return Number.isNaN(s) ? undefined : s;
}

function parseTime(t: string, locale: Locale): number | undefined {
  const m = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?(?:\s*([AaPp])[Mm])?$/.exec(t);
  if (!m) return undefined;
  let h = Number(m[1]);
  const mi = Number(m[2]);
  const s = m[3] ? Number(m[3]) : 0;
  if (m[4]) {
    if (locale === 'fr' || h < 1 || h > 12) return undefined;
    if (m[4].toLowerCase() === 'p' && h !== 12) h += 12;
    if (m[4].toLowerCase() === 'a' && h === 12) h = 0;
  }
  if (h > 23 || mi > 59 || s > 59) return undefined;
  return (h * 3600 + mi * 60 + s) / 86400;
}

function monthFromName(name: string, locale: Locale): number | undefined {
  const n = name.toLowerCase().replace(/\.$/, '');
  const idx = MONTHS[locale].findIndex(
    (m, k) => m === n || MONTHS_SHORT[locale][k]!.replace(/\.$/, '').toLowerCase() === n,
  );
  return idx === -1 ? undefined : idx + 1;
}

function parseDate(t: string, locale: Locale, today: number): ParsedNumber | undefined {
  // Numeric dates: d/m/y (fr) or m/d/y (en), separators / or -
  const num = /^(\d{1,4})([/-])(\d{1,2})(?:\2(\d{1,4}))?$/.exec(t);
  if (num) {
    const a = num[1]!;
    const b = num[3]!;
    const c = num[4];
    if (a.length > 2) {
      // ISO-like y-m-d is accepted by Excel in both locales
      if (c === undefined) return undefined;
      const s = dateSerial(Number(a), Number(b), Number(c));
      return s === undefined ? undefined : { value: s, format: 'shortDate' };
    }
    const [day, month] = locale === 'fr' ? [Number(a), Number(b)] : [Number(b), Number(a)];
    const year = c === undefined ? ymdFromSerial(today).year : fullYear(c);
    const s = dateSerial(year, month, day);
    if (s === undefined) return undefined;
    return { value: s, format: c === undefined ? 'dayMonth' : 'shortDate' };
  }
  // Dates with a month name: 15 mars 2026, 15-mars, 15-Mar-2026
  const named = /^(\d{1,2})[ -]([A-Za-zÀ-ÿ]+\.?)(?:[ -](\d{2,4}))?$/.exec(t);
  if (named) {
    const month = monthFromName(named[2]!, locale);
    if (!month) return undefined;
    const year = named[3] === undefined ? ymdFromSerial(today).year : fullYear(named[3]);
    const s = dateSerial(year, month, Number(named[1]));
    if (s === undefined) return undefined;
    return { value: s, format: named[3] === undefined ? 'dayMonth' : 'longDate' };
  }
  return undefined;
}

/**
 * Parses text as a number in a locale. Returns undefined when the text is not numeric.
 * Leading and trailing spaces are ignored (UNVERIFIED #11).
 */
export function parseNumericText(text: string, locale: Locale, today: number): ParsedNumber | undefined {
  const t = text.trim();
  if (t === '') return undefined;

  // Date and time together
  const dt = /^(\S+)\s+(\d{1,2}:\d{1,2}(?::\d{1,2})?(?:\s*[AaPp][Mm])?)$/.exec(t);
  if (dt) {
    const d = parseDate(dt[1]!, locale, today);
    const tm = parseTime(dt[2]!, locale);
    if (d && tm !== undefined) return { value: d.value + tm, format: 'dateTime' };
  }
  const time = parseTime(t, locale);
  if (time !== undefined) return { value: time, format: 'timeHM' };
  const date = parseDate(t, locale, today);
  if (date) return date;

  let s = t;
  let sign = 1;
  // Accounting negative: (100) is -100
  const paren = /^\((.+)\)$/.exec(s);
  if (paren) {
    sign = -1;
    s = paren[1]!.trim();
  }
  if (s[0] === '-' || s[0] === '+') {
    if (s[0] === '-') sign = -sign;
    s = s.slice(1);
  }
  // Currency symbol of the locale: $100 (en), 100 € (fr)
  let currency = false;
  if (locale === 'en' && s[0] === '$') {
    currency = true;
    s = s.slice(1);
  } else if (locale === 'fr' && s.endsWith('€')) {
    currency = true;
    s = s.slice(0, -1).replace(/[ \u00a0\u202f]+$/, '');
  }
  let percent = false;
  if (s.endsWith('%')) {
    percent = true;
    s = s.slice(0, -1).trimEnd();
  }
  const dec = locale === 'fr' ? ',' : '.';
  const groupRe = locale === 'fr' ? '[ \\u00a0\\u202f]' : ',';
  const plain = new RegExp(`^(\\d+)(?:\\${dec}(\\d*))?(?:[eE]([+-]?\\d+))?$|^\\${dec}(\\d+)$`);
  const grouped = new RegExp(`^(\\d{1,3}(?:${groupRe}\\d{3})+)(?:\\${dec}(\\d*))?$`);
  let value: number;
  let format: PresetFormat | undefined;
  let decimals = '';
  const pm = plain.exec(s);
  const gm = pm ? null : grouped.exec(s);
  if (pm) {
    if (pm[4] !== undefined) {
      decimals = pm[4];
      value = Number(truncateDigits(`0.${pm[4]}`));
    } else {
      decimals = pm[2] ?? '';
      value = Number(truncateDigits(`${pm[1]}.${decimals || '0'}${pm[3] !== undefined ? `e${pm[3]}` : ''}`));
      if (pm[3] !== undefined) format = 'scientific';
    }
  } else if (gm) {
    decimals = gm[2] ?? '';
    value = Number(truncateDigits(`${gm[1]!.replace(SPACES, '').replace(/,/g, '')}.${decimals || '0'}`));
    format = decimals ? 'number2' : 'integer';
  } else {
    return undefined;
  }
  if (!Number.isFinite(value)) return undefined;
  value *= sign;
  if (percent) {
    if (currency) return undefined;
    value /= 100;
    format = decimals ? 'percent2' : 'percent0';
  }
  if (currency) format = 'currency';
  return format === undefined ? { value } : { value, format };
}
