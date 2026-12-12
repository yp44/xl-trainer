/**
 * Date and time functions, 1900 date system.
 * Sources: Microsoft pages of DATE, YEAR, MONTH, DAY, WEEKDAY, TIME, DATEDIF, NETWORKDAYS(.INTL),
 * WORKDAY, EDATE, EOMONTH, DAYS.
 */
import type { EvalContext } from '../context';
import type { FunctionDef } from './registry';
import { ExcelError, err, isArray, isEmpty, isRange, type Value } from '../values';
import {
  MAX_SERIAL,
  addMonths,
  daysInMonth,
  hmsFromSerial,
  serialFromYmd,
  weekday0,
  ymdFromSerial,
} from '../dates';
import { flatValues, int, num, optional, text } from './args';

const serialArg = (v: Value, ctx: EvalContext): number | ExcelError => {
  const n = num(v, ctx);
  if (n instanceof ExcelError) return n;
  if (n < 0 || n >= MAX_SERIAL + 1) return err('NUM');
  return n;
};

function date(args: Value[], ctx: EvalContext): Value {
  let y = int(args[0]!, ctx);
  if (y instanceof ExcelError) return y;
  const m = int(args[1]!, ctx);
  if (m instanceof ExcelError) return m;
  const d = int(args[2]!, ctx);
  if (d instanceof ExcelError) return d;
  if (y < 0 || y >= 10000) return err('NUM');
  if (y < 1900) y += 1900; // years 0-1899 are added to 1900 (Microsoft, DATE)
  const s = serialFromYmd(y, m, d);
  return Number.isNaN(s) ? err('NUM') : s;
}

const part =
  (pick: 'year' | 'month' | 'day') =>
  (args: Value[], ctx: EvalContext): Value => {
    const s = serialArg(args[0]!, ctx);
    return s instanceof ExcelError ? s : ymdFromSerial(s)[pick];
  };

const timePart =
  (pick: 'hour' | 'minute' | 'second') =>
  (args: Value[], ctx: EvalContext): Value => {
    const s = serialArg(args[0]!, ctx);
    return s instanceof ExcelError ? s : hmsFromSerial(s)[pick];
  };

/** WEEKDAY return types (Microsoft, WEEKDAY). Values: first day numbered 1 (or 0 for type 3). */
function weekday(args: Value[], ctx: EvalContext): Value {
  const s = serialArg(args[0]!, ctx);
  if (s instanceof ExcelError) return s;
  const type = optional(args, 1, 1, (v) => int(v, ctx));
  if (type instanceof ExcelError) return type;
  const w = weekday0(s); // 0 = Sunday
  // First day of the week for each type (0 = Sunday)
  const starts: Record<number, number> = {
    1: 0,
    2: 1,
    3: 1,
    11: 1,
    12: 2,
    13: 3,
    14: 4,
    15: 5,
    16: 6,
    17: 0,
  };
  const start = starts[type];
  if (start === undefined) return err('NUM');
  const pos = (w - start + 7) % 7;
  return type === 3 ? pos : pos + 1;
}

function time(args: Value[], ctx: EvalContext): Value {
  const h = int(args[0]!, ctx);
  if (h instanceof ExcelError) return h;
  const m = int(args[1]!, ctx);
  if (m instanceof ExcelError) return m;
  const s = int(args[2]!, ctx);
  if (s instanceof ExcelError) return s;
  if (h > 32767 || m > 32767 || s > 32767) return err('NUM');
  const total = h * 3600 + m * 60 + s;
  if (total < 0) return err('NUM');
  return (total % 86400) / 86400;
}

/**
 * DATEDIF. "MD" is deliberately not supported: Microsoft warns it can give inaccurate results,
 * and the simulator does not imitate undocumented behaviour (the parser rejects a literal "MD").
 */
function datedif(args: Value[], ctx: EvalContext): Value {
  const a = serialArg(args[0]!, ctx);
  if (a instanceof ExcelError) return a;
  const b = serialArg(args[1]!, ctx);
  if (b instanceof ExcelError) return b;
  const unit = text(args[2]!, ctx);
  if (unit instanceof ExcelError) return unit;
  const s = Math.floor(a);
  const e = Math.floor(b);
  if (s > e) return err('NUM');
  const ds = ymdFromSerial(s);
  const de = ymdFromSerial(e);
  let months = (de.year - ds.year) * 12 + (de.month - ds.month);
  if (de.day < ds.day) months--;
  switch (unit.toUpperCase()) {
    case 'D':
      return e - s;
    case 'M':
      return months;
    case 'Y':
      return Math.floor(months / 12);
    case 'YM':
      return months % 12;
    case 'YD': {
      // UNVERIFIED #29 around 29/02
      let anniversary = serialFromYmd(de.year, ds.month, Math.min(ds.day, daysInMonth(de.year, ds.month)));
      if (anniversary > e)
        anniversary = serialFromYmd(
          de.year - 1,
          ds.month,
          Math.min(ds.day, daysInMonth(de.year - 1, ds.month)),
        );
      return e - anniversary;
    }
    default:
      return err('NUM');
  }
}

function holidaySet(v: Value | undefined, ctx: EvalContext): Set<number> | ExcelError {
  const set = new Set<number>();
  if (v === undefined) return set;
  const values = isRange(v) || isArray(v) ? flatValues(v, ctx) : [v];
  for (const h of values) {
    if (h instanceof ExcelError) return h;
    if (typeof h === 'number') set.add(Math.floor(h));
  }
  return set;
}

/** Weekend mask indexed by weekday0 (0 = Sunday). */
function weekendMask(v: Value | undefined, ctx: EvalContext): boolean[] | ExcelError {
  const mask = (days: number[]) => [0, 1, 2, 3, 4, 5, 6].map((d) => days.includes(d));
  if (v === undefined || isEmpty(v)) return mask([6, 0]);
  if (typeof v === 'string') {
    if (!/^[01]{7}$/.test(v) || v === '1111111') return err('VALUE');
    // string: Monday … Sunday
    return [0, 1, 2, 3, 4, 5, 6].map((d) => v[(d + 6) % 7] === '1');
  }
  const code = int(v, ctx);
  if (code instanceof ExcelError) return code;
  if (code >= 1 && code <= 7) return mask([(code + 5) % 7, (code + 6) % 7]); // 1: Sat+Sun … 7: Fri+Sat
  if (code >= 11 && code <= 17) return mask([code - 11]); // 11: Sunday only … 17: Saturday only
  return err('NUM');
}

function networkdays(intl: boolean) {
  return (args: Value[], ctx: EvalContext): Value => {
    const a = serialArg(args[0]!, ctx);
    if (a instanceof ExcelError) return a;
    const b = serialArg(args[1]!, ctx);
    if (b instanceof ExcelError) return b;
    const weekend = weekendMask(intl ? args[2] : undefined, ctx);
    if (weekend instanceof ExcelError) return weekend;
    const hol = holidaySet(intl ? args[3] : args[2], ctx);
    if (hol instanceof ExcelError) return hol;
    const s = Math.floor(Math.min(a, b));
    const e = Math.floor(Math.max(a, b));
    let n = 0;
    for (let d = s; d <= e; d++) if (!weekend[weekday0(d)] && !hol.has(d)) n++;
    return a > b ? -n : n;
  };
}

function workday(args: Value[], ctx: EvalContext): Value {
  const start = serialArg(args[0]!, ctx);
  if (start instanceof ExcelError) return start;
  const days = int(args[1]!, ctx);
  if (days instanceof ExcelError) return days;
  const hol = holidaySet(args[2], ctx);
  if (hol instanceof ExcelError) return hol;
  const weekend = weekendMask(undefined, ctx) as boolean[];
  let d = Math.floor(start);
  let left = Math.abs(days);
  const step = days < 0 ? -1 : 1;
  while (left > 0) {
    d += step;
    if (d < 0 || d > MAX_SERIAL) return err('NUM');
    if (!weekend[weekday0(d)] && !hol.has(d)) left--;
  }
  return d;
}

function edate(endOfMonth: boolean) {
  return (args: Value[], ctx: EvalContext): Value => {
    const s = serialArg(args[0]!, ctx);
    if (s instanceof ExcelError) return s;
    const m = int(args[1]!, ctx);
    if (m instanceof ExcelError) return m;
    if (!endOfMonth) {
      const r = addMonths(s, m);
      return Number.isNaN(r) ? err('NUM') : r;
    }
    const { year, month } = ymdFromSerial(s);
    const total = year * 12 + (month - 1) + m;
    const y = Math.floor(total / 12);
    const mo = (total % 12) + 1;
    if (y < 1900 || y > 9999) return err('NUM');
    return serialFromYmd(y, mo, daysInMonth(y, mo));
  };
}

function days(args: Value[], ctx: EvalContext): Value {
  const e = serialArg(args[0]!, ctx);
  if (e instanceof ExcelError) return e;
  const s = serialArg(args[1]!, ctx);
  if (s instanceof ExcelError) return s;
  return Math.floor(e) - Math.floor(s);
}

export const DATE: FunctionDef[] = [
  { name: 'TODAY', minArgs: 0, maxArgs: 0, volatile: true, impl: (_a, ctx) => ctx.today },
  { name: 'NOW', minArgs: 0, maxArgs: 0, volatile: true, impl: (_a, ctx) => ctx.now },
  { name: 'DATE', minArgs: 3, maxArgs: 3, lift: 'all', impl: date },
  { name: 'YEAR', minArgs: 1, maxArgs: 1, lift: 'all', impl: part('year') },
  { name: 'MONTH', minArgs: 1, maxArgs: 1, lift: 'all', impl: part('month') },
  { name: 'DAY', minArgs: 1, maxArgs: 1, lift: 'all', impl: part('day') },
  { name: 'WEEKDAY', minArgs: 1, maxArgs: 2, lift: 'all', impl: weekday },
  { name: 'TIME', minArgs: 3, maxArgs: 3, lift: 'all', impl: time },
  { name: 'HOUR', minArgs: 1, maxArgs: 1, lift: 'all', impl: timePart('hour') },
  { name: 'MINUTE', minArgs: 1, maxArgs: 1, lift: 'all', impl: timePart('minute') },
  { name: 'SECOND', minArgs: 1, maxArgs: 1, lift: 'all', impl: timePart('second') },
  { name: 'DATEDIF', minArgs: 3, maxArgs: 3, lift: 'all', impl: datedif },
  { name: 'NETWORKDAYS', minArgs: 2, maxArgs: 3, lift: [0, 1], impl: networkdays(false) },
  { name: 'NETWORKDAYS.INTL', minArgs: 2, maxArgs: 4, lift: [0, 1], impl: networkdays(true) },
  { name: 'WORKDAY', minArgs: 2, maxArgs: 3, lift: [0, 1], impl: workday },
  { name: 'EDATE', minArgs: 2, maxArgs: 2, lift: 'all', impl: edate(false) },
  { name: 'EOMONTH', minArgs: 2, maxArgs: 2, lift: 'all', impl: edate(true) },
  { name: 'DAYS', minArgs: 2, maxArgs: 2, lift: 'all', impl: days },
];
