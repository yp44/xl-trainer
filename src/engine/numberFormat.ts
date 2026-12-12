/**
 * Displayed value of a cell: the stored value never changes, only its display does.
 * Supports the General format, the preset formats of the simulator and the subset of format
 * codes listed in docs/FONCTIONS.md §6 (TEXT). Anything else is reported as unsupported.
 */
import { CONVENTIONS, NNBSP, type Locale } from './locale/locale';
import { errorToText } from './locale/errors';
import { ExcelError, isEmpty, type Scalar } from './values';
import { DAYS, DAYS_SHORT, MAX_SERIAL, MONTHS, MONTHS_SHORT, hmsFromSerial, ymdFromSerial } from './dates';
import { plain15, roundHalfAway, significantDigits, toExcelExponential, toPlainString } from './numbers';

export type PresetFormat =
  | 'general'
  | 'number2'
  | 'integer'
  | 'currency'
  | 'percent0'
  | 'percent2'
  | 'shortDate'
  | 'longDate'
  | 'dayMonth'
  | 'time'
  | 'timeHM'
  | 'dateTime'
  | 'scientific'
  | 'text';

export const PRESET_FORMATS: Record<PresetFormat, PresetFormat> = {
  general: 'general',
  number2: 'number2',
  integer: 'integer',
  currency: 'currency',
  percent0: 'percent0',
  percent2: 'percent2',
  shortDate: 'shortDate',
  longDate: 'longDate',
  dayMonth: 'dayMonth',
  time: 'time',
  timeHM: 'timeHM',
  dateTime: 'dateTime',
  scientific: 'scientific',
  text: 'text',
};

/** Format codes (English syntax) of each preset in each locale. */
const PRESET_CODES: Record<PresetFormat, { en: string; fr: string }> = {
  general: { en: 'General', fr: 'General' },
  number2: { en: '#,##0.00', fr: '#,##0.00' },
  integer: { en: '#,##0', fr: '#,##0' },
  currency: { en: '"$"#,##0.00', fr: `#,##0.00"${NNBSP}€"` },
  percent0: { en: '0%', fr: '0%' },
  percent2: { en: '0.00%', fr: '0.00%' },
  shortDate: { en: 'm/d/yyyy', fr: 'dd/mm/yyyy' },
  longDate: { en: 'dddd, mmmm d, yyyy', fr: 'dddd d mmmm yyyy' },
  dayMonth: { en: 'd-mmm', fr: 'd-mmm' },
  time: { en: 'h:mm:ss AM/PM', fr: 'hh:mm:ss' },
  timeHM: { en: 'h:mm', fr: 'hh:mm' },
  dateTime: { en: 'm/d/yyyy h:mm', fr: 'dd/mm/yyyy hh:mm' },
  scientific: { en: '0.00E+00', fr: '0.00E+00' },
  text: { en: '@', fr: '@' },
};

export const isPreset = (f: string): f is PresetFormat => f in PRESET_CODES;

export const isDateFormat = (f: string): boolean =>
  ['shortDate', 'longDate', 'dayMonth', 'dateTime'].includes(f);

export class UnsupportedFormatError extends Error {
  constructor(code: string, message?: string) {
    super(message ?? `Le format « ${code} » n'est pas pris en charge par le simulateur.`);
  }
}

/** Formats a scalar for display. `format` is a preset id or an English format code. */
export function formatValue(v: Scalar, format: string, locale: Locale): string {
  if (v instanceof ExcelError) return errorToText(v.code, locale);
  if (isEmpty(v)) return '';
  if (typeof v === 'boolean') return v ? CONVENTIONS[locale].trueName : CONVENTIONS[locale].falseName;
  const code = isPreset(format) ? PRESET_CODES[format][locale] : format;
  if (typeof v === 'string') return v;
  return formatNumber(v, code, locale);
}

/** Formats with a format code only (TEXT): preset ids such as "percent2" are not codes. */
export function formatWithCode(v: Scalar, code: string, locale: Locale): string {
  if (typeof v === 'number') return formatNumber(v, code, locale);
  return formatValue(v, 'general', locale);
}

/** Cell display in General format: at most ~11 characters, like a default-width column. */
export function formatGeneral(n: number, locale: Locale): string {
  const dec = CONVENTIONS[locale].decimalSeparator;
  if (n === 0) return '0';
  const neg = n < 0;
  const abs = Math.abs(n);
  const sign = neg ? '-' : '';
  const sci = () => sign + toExcelExponential(abs, 5).replace('.', dec);
  // General switches to scientific notation for 12 digits or more.
  if (abs >= 1e11) return sci();
  const intDigits = abs >= 1 ? Math.floor(Math.log10(abs)) + 1 : 1;
  const maxDecimals = Math.max(0, 11 - sign.length - intDigits - 1);
  const fixed = toPlainString(abs, maxDecimals);
  if (fixed.length > 11 - sign.length) return sci();
  if (abs < 1) {
    if (Number(fixed) === 0) return sci();
    const shown = significantDigits(Number(fixed));
    if (shown < Math.min(6, significantDigits(abs))) return sci();
  }
  return sign + fixed.replace('.', dec);
}

/**
 * Value as shown in the formula bar and as converted to text (=A1&""): up to 15 significant
 * digits. Scientific notation from 1E+15 and below 1E-9: UNVERIFIED (docs/FONCTIONS.md §7.1).
 */
export function formatTextValue(n: number, locale: Locale): string {
  const dec = CONVENTIONS[locale].decimalSeparator;
  if (n === 0) return '0';
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1e15 || abs < 1e-9)
    return sign + toExcelExponential(Number(abs.toPrecision(15)), 14).replace('.', dec);
  return sign + plain15(abs).replace('.', dec);
}

/**
 * Formula bar: the stored value with 15 significant digits, written out in full
 * (1234567890123450000), scientific notation only from 1E+21 or below 1E-9 (UNVERIFIED #36).
 */
export function formatEditValue(n: number, locale: Locale): string {
  const abs = Math.abs(n);
  if (abs !== 0 && (abs >= 1e21 || abs < 1e-9)) return formatTextValue(n, locale);
  const sign = n < 0 ? '-' : '';
  return sign + plain15(abs).replace('.', CONVENTIONS[locale].decimalSeparator);
}

// ---------------------------------------------------------------------------------------------
// Format code engine

type Part =
  | { k: 'lit'; v: string }
  | { k: 'digit'; ch: '0' | '#' }
  | { k: 'point' }
  | { k: 'comma' }
  | { k: 'percent' }
  | { k: 'exp'; sign: '+' | '-' }
  | { k: 'date'; code: string }
  | { k: 'ampm' }
  | { k: 'text' };

function parseCode(code: string): Part[] {
  const parts: Part[] = [];
  let i = 0;
  while (i < code.length) {
    const ch = code[i]!;
    const rest = code.slice(i);
    if (ch === '"') {
      const end = code.indexOf('"', i + 1);
      if (end === -1) throw new UnsupportedFormatError(code);
      parts.push({ k: 'lit', v: code.slice(i + 1, end) });
      i = end + 1;
      continue;
    }
    if (ch === '\\') {
      parts.push({ k: 'lit', v: code[i + 1] ?? '' });
      i += 2;
      continue;
    }
    if (/^AM\/PM/i.test(rest)) {
      parts.push({ k: 'ampm' });
      i += 5;
      continue;
    }
    const exp = /^[Ee]([+-])/.exec(rest);
    if (exp) {
      parts.push({ k: 'exp', sign: exp[1] as '+' | '-' });
      i += 2;
      continue;
    }
    const dt = /^(y+|m+|d+|h+|s+)/i.exec(rest);
    if (dt) {
      parts.push({ k: 'date', code: dt[0].toLowerCase() });
      i += dt[0].length;
      continue;
    }
    if (ch === '0' || ch === '#') parts.push({ k: 'digit', ch });
    else if (ch === '.') parts.push({ k: 'point' });
    else if (ch === ',') parts.push({ k: 'comma' });
    else if (ch === '%') parts.push({ k: 'percent' });
    else if (ch === '@') parts.push({ k: 'text' });
    else if (/[ \-/:()$€+\u00a0\u202f']/.test(ch)) parts.push({ k: 'lit', v: ch });
    else throw new UnsupportedFormatError(code);
    i++;
  }
  return parts;
}

function formatNumber(n: number, code: string, locale: Locale): string {
  if (code === 'General') return formatGeneral(n, locale);
  if (code === '@') return formatEditValue(n, locale);
  if (
    code.includes(';') ||
    code.includes('[') ||
    code.includes('*') ||
    code.includes('_') ||
    code.includes('?')
  ) {
    throw new UnsupportedFormatError(code);
  }
  const parts = parseCode(code);
  if (parts.some((p) => p.k === 'date' || p.k === 'ampm')) return formatDate(n, parts, locale);
  return formatDecimal(n, parts, locale, code);
}

/**
 * Layouts not supported (refused rather than shown wrongly): text between digit placeholders
 * ("00-00") and the scaling comma ("#,##0," divides by 1000).
 */
function checkLayout(parts: Part[], code: string): void {
  const digitIdx = parts.map((p, k) => (p.k === 'digit' ? k : -1)).filter((k) => k >= 0);
  if (digitIdx.length === 0) return;
  const first = digitIdx[0]!;
  const last = digitIdx[digitIdx.length - 1]!;
  for (let k = first; k <= last; k++) {
    const p = parts[k]!;
    if (p.k === 'lit' || p.k === 'percent') throw new UnsupportedFormatError(code);
    if (p.k === 'comma' && parts[k + 1]?.k !== 'digit') throw new UnsupportedFormatError(code);
    if (p.k === 'exp') break;
  }
  if (parts[last + 1]?.k === 'comma') throw new UnsupportedFormatError(code);
}

function formatDecimal(n: number, parts: Part[], locale: Locale, code = ''): string {
  checkLayout(parts, code);
  const conv = CONVENTIONS[locale];
  const pointIdx = parts.findIndex((p) => p.k === 'point');
  const expIdx = parts.findIndex((p) => p.k === 'exp');
  const intEnd = pointIdx === -1 ? (expIdx === -1 ? parts.length : expIdx) : pointIdx;
  const intDigits = parts.slice(0, intEnd).filter((p) => p.k === 'digit') as { k: 'digit'; ch: '0' | '#' }[];
  const decEnd = expIdx === -1 ? parts.length : expIdx;
  const decDigits =
    pointIdx === -1
      ? []
      : (parts.slice(pointIdx + 1, decEnd).filter((p) => p.k === 'digit') as { k: 'digit'; ch: '0' | '#' }[]);
  const minInt = intDigits.filter((d) => d.ch === '0').length;
  const minDec = decDigits.filter((d) => d.ch === '0').length;
  const maxDec = decDigits.length;
  // Thousands separator: a comma between digit placeholders of the integer part.
  const grouping = parts
    .slice(0, intEnd)
    .some((p, k, arr) => p.k === 'comma' && arr[k - 1]?.k === 'digit' && arr[k + 1]?.k === 'digit');
  const percents = parts.filter((p) => p.k === 'percent').length;

  let value = n * Math.pow(100, percents);
  let exponent: number | undefined;
  if (expIdx !== -1) {
    if (value !== 0) {
      exponent = Math.floor(Math.log10(Math.abs(value)));
      value = value / Math.pow(10, exponent);
      if (Math.abs(roundHalfAway(value, maxDec)) >= 10) {
        exponent++;
        value /= 10;
      }
    } else exponent = 0;
  }
  const rounded = roundHalfAway(value, maxDec);
  const negative = rounded < 0;
  const abs = Math.abs(rounded);
  // plain15 instead of toFixed, which switches to exponent notation from 1e21
  let [intStr, decStr = ''] = plain15(abs).split('.') as [string, string?];
  decStr = decStr.padEnd(maxDec, '0').slice(0, maxDec);
  if (intStr === '0' && minInt === 0) intStr = '';
  intStr = intStr.padStart(minInt, '0');
  // Trim optional (#) decimals
  while (decStr.length > minDec && decStr.endsWith('0')) decStr = decStr.slice(0, -1);
  if (grouping) intStr = intStr.replace(/\B(?=(\d{3})+(?!\d))/g, conv.groupSeparator);

  // Rebuild, keeping literals in place
  let out = '';
  let intPlaced = false;
  let decPlaced = false;
  for (let k = 0; k < parts.length; k++) {
    const p = parts[k]!;
    if (p.k === 'lit') out += p.v;
    else if (p.k === 'percent') out += '%';
    else if (p.k === 'digit' || p.k === 'comma') {
      const inInt = pointIdx === -1 ? expIdx === -1 || k < expIdx : k < pointIdx;
      if (inInt && !intPlaced) {
        out += intStr;
        intPlaced = true;
      } else if (!inInt && pointIdx !== -1 && k > pointIdx && (expIdx === -1 || k < expIdx) && !decPlaced) {
        out += decStr;
        decPlaced = true;
      } else if (expIdx !== -1 && k > expIdx) {
        // exponent digits, handled at the 'exp' part
      }
    } else if (p.k === 'point') {
      if (decStr.length > 0 || minDec > 0) out += conv.decimalSeparator;
      if (!decPlaced) {
        out += decStr;
        decPlaced = true;
      }
    } else if (p.k === 'exp') {
      const expDigits = parts.slice(k + 1).filter((q) => q.k === 'digit').length;
      const e = exponent ?? 0;
      const sign = e < 0 ? '-' : p.sign === '+' ? '+' : '';
      out += `E${sign}${String(Math.abs(e)).padStart(expDigits, '0')}`;
      break;
    }
  }
  if (!intPlaced && intStr) out = intStr + out;
  return (negative && abs !== 0 ? '-' : '') + out;
}

function formatDate(n: number, parts: Part[], locale: Locale): string {
  if (n < 0 || n >= MAX_SERIAL + 1) return '####';
  // With a time part, the display rounds to the second and may roll over to the next day
  const hasTime = parts.some(
    (p) => p.k === 'ampm' || (p.k === 'date' && (p.code[0] === 'h' || p.code[0] === 's')),
  );
  const t = hasTime ? Math.round(n * 86400) / 86400 : n;
  const { year, month, day } = ymdFromSerial(t);
  const { hour, minute, second } = hmsFromSerial(t);
  const ampm = parts.some((p) => p.k === 'ampm');
  const wd = (((Math.floor(t) - 1) % 7) + 7) % 7;
  let out = '';
  for (let k = 0; k < parts.length; k++) {
    const p = parts[k]!;
    if (p.k === 'lit') {
      out += p.v;
      continue;
    }
    if (p.k === 'ampm') {
      out += hour < 12 ? 'AM' : 'PM';
      continue;
    }
    if (p.k !== 'date') {
      if (p.k === 'point' || p.k === 'comma') out += p.k === 'point' ? '.' : ',';
      else throw new UnsupportedFormatError('');
      continue;
    }
    const c = p.code;
    if (c[0] === 'y') out += c.length <= 2 ? String(year % 100).padStart(2, '0') : String(year);
    else if (c[0] === 'd') {
      if (c.length === 1) out += String(day);
      else if (c.length === 2) out += String(day).padStart(2, '0');
      else if (c.length === 3) out += DAYS_SHORT[locale][wd];
      else out += DAYS[locale][wd];
    } else if (c[0] === 'h') {
      const h = ampm ? ((hour + 11) % 12) + 1 : hour;
      out += c.length >= 2 ? String(h).padStart(2, '0') : String(h);
    } else if (c[0] === 's') {
      out += c.length >= 2 ? String(second).padStart(2, '0') : String(second);
    } else {
      // m: minutes when right after an hour code or right before a seconds code, otherwise month
      const prevDate = [...parts.slice(0, k)].reverse().find((q) => q.k === 'date') as
        { code: string } | undefined;
      const nextDate = parts.slice(k + 1).find((q) => q.k === 'date') as { code: string } | undefined;
      const isMinute = c.length <= 2 && (prevDate?.code[0] === 'h' || nextDate?.code[0] === 's');
      if (isMinute) out += c.length === 2 ? String(minute).padStart(2, '0') : String(minute);
      else if (c.length === 1) out += String(month);
      else if (c.length === 2) out += String(month).padStart(2, '0');
      else if (c.length === 3) out += MONTHS_SHORT[locale][month - 1];
      else if (c.length === 5) out += MONTHS[locale][month - 1]!.charAt(0);
      else out += MONTHS[locale][month - 1];
    }
  }
  return out;
}
