/** Text functions. Sources: Microsoft pages of each function. */
import type { EvalContext } from '../context';
import type { FunctionDef } from './registry';
import { toNumber, toText } from '../coercion';
import { formatWithCode, UnsupportedFormatError } from '../numberFormat';
import { wildcardToRegExp } from '../compare';
import { ExcelError, err, isArray, isEmpty, isRange, MAX_TEXT, type Value } from '../values';
import { flatValues, int, num, optional, text } from './args';

const checkLength = (s: string): string | ExcelError => (s.length > MAX_TEXT ? err('VALUE') : s);

function concat(args: Value[], ctx: EvalContext): Value {
  let out = '';
  for (const a of args) {
    const values = isRange(a) || isArray(a) ? flatValues(a, ctx) : [a];
    for (const v of values) {
      if (v instanceof ExcelError) return v;
      if (isEmpty(v)) continue;
      out += toText(v, ctx) as string;
    }
  }
  return checkLength(out);
}

function textjoin(args: Value[], ctx: EvalContext): Value {
  const delims = (isRange(args[0]!) || isArray(args[0]!) ? flatValues(args[0]!, ctx) : [args[0]!]).map((d) =>
    isEmpty(d) ? '' : toText(d as never, ctx),
  );
  for (const d of delims) if (d instanceof ExcelError) return d;
  const ignore = toNumber(isRange(args[1]!) ? flatValues(args[1]!, ctx)[0]! : (args[1] as never), ctx);
  if (ignore instanceof ExcelError) return ignore;
  const parts: string[] = [];
  for (const a of args.slice(2)) {
    const values = isRange(a) || isArray(a) ? flatValues(a, ctx) : [a];
    for (const v of values) {
      if (v instanceof ExcelError) return v;
      const s = isEmpty(v) ? '' : (toText(v, ctx) as string);
      if (ignore !== 0 && s === '') continue;
      parts.push(s);
    }
  }
  let out = '';
  parts.forEach((p, i) => {
    if (i > 0) out += delims[(i - 1) % delims.length] as string;
    out += p;
  });
  return checkLength(out);
}

/** Wraps a text function: converts the first argument to text and propagates errors. */
const onText =
  (f: (s: string, args: Value[], ctx: EvalContext) => Value) =>
  (args: Value[], ctx: EvalContext): Value => {
    const s = text(args[0]!, ctx);
    return s instanceof ExcelError ? s : f(s, args, ctx);
  };

/** Excel counts text in UTF-16 units (LEN("😀") = 2). */
const chars = (s: string): string[] => s.split('');

const left = onText((s, args, ctx) => {
  const n = optional(args, 1, 1, (v) => int(v, ctx));
  if (n instanceof ExcelError) return n;
  if (n < 0) return err('VALUE');
  return chars(s).slice(0, n).join('');
});

const right = onText((s, args, ctx) => {
  const n = optional(args, 1, 1, (v) => int(v, ctx));
  if (n instanceof ExcelError) return n;
  if (n < 0) return err('VALUE');
  const c = chars(s);
  return n === 0 ? '' : c.slice(Math.max(0, c.length - n)).join('');
});

const mid = onText((s, args, ctx) => {
  const start = int(args[1]!, ctx);
  if (start instanceof ExcelError) return start;
  const n = int(args[2]!, ctx);
  if (n instanceof ExcelError) return n;
  if (start < 1 || n < 0) return err('VALUE');
  return chars(s)
    .slice(start - 1, start - 1 + n)
    .join('');
});

/** TRIM removes ASCII spaces (32) only; the non-breaking space (160) stays (Microsoft, TRIM). */
const trim = onText((s) => s.replace(/ +/g, ' ').replace(/^ | $/g, ''));

/** PROPER: upper-case the first letter of each run of letters, lower-case the others. */
const proper = onText((s) => {
  let out = '';
  let prevLetter = false;
  for (const ch of s) {
    const isLetter = /\p{L}/u.test(ch);
    out += isLetter ? (prevLetter ? ch.toLowerCase() : ch.toUpperCase()) : ch;
    prevLetter = isLetter;
  }
  return out;
});

function find(caseSensitive: boolean) {
  return (args: Value[], ctx: EvalContext): Value => {
    const needle = text(args[0]!, ctx);
    if (needle instanceof ExcelError) return needle;
    const hay = text(args[1]!, ctx);
    if (hay instanceof ExcelError) return hay;
    const start = optional(args, 2, 1, (v) => int(v, ctx));
    if (start instanceof ExcelError) return start;
    const h = chars(hay);
    if (start < 1 || start > h.length + (needle === '' ? 1 : 0)) return err('VALUE');
    if (needle === '') return start;
    if (caseSensitive) {
      const idx = h
        .slice(start - 1)
        .join('')
        .indexOf(needle);
      return idx < 0
        ? err('VALUE')
        : start +
            chars(
              h
                .slice(start - 1)
                .join('')
                .slice(0, idx),
            ).length;
    }
    // SEARCH: case-insensitive, with wildcards * ? ~
    const re = wildcardToRegExp(needle);
    const body = re.source.slice(1, -1);
    const m = new RegExp(body, 'iu').exec(h.slice(start - 1).join(''));
    if (!m) return err('VALUE');
    return start + chars(m.input.slice(0, m.index)).length;
  };
}

function substitute(args: Value[], ctx: EvalContext): Value {
  const s = text(args[0]!, ctx);
  if (s instanceof ExcelError) return s;
  const old = text(args[1]!, ctx);
  if (old instanceof ExcelError) return old;
  const neu = text(args[2]!, ctx);
  if (neu instanceof ExcelError) return neu;
  const inst = optional(args, 3, 0, (v) => int(v, ctx));
  if (inst instanceof ExcelError) return inst;
  if (args.length > 3 && inst < 1) return err('VALUE');
  if (old === '') return s;
  if (inst === 0) return checkLength(s.split(old).join(neu));
  let pos = -1;
  for (let k = 0; k < inst; k++) {
    pos = s.indexOf(old, pos + 1);
    if (pos < 0) return s;
  }
  return checkLength(s.slice(0, pos) + neu + s.slice(pos + old.length));
}

function replace(args: Value[], ctx: EvalContext): Value {
  const s = text(args[0]!, ctx);
  if (s instanceof ExcelError) return s;
  const start = int(args[1]!, ctx);
  if (start instanceof ExcelError) return start;
  const n = int(args[2]!, ctx);
  if (n instanceof ExcelError) return n;
  const neu = text(args[3]!, ctx);
  if (neu instanceof ExcelError) return neu;
  if (start < 1 || n < 0) return err('VALUE');
  const c = chars(s);
  return checkLength(c.slice(0, start - 1).join('') + neu + c.slice(start - 1 + n).join(''));
}

function textFn(args: Value[], ctx: EvalContext): Value {
  const fmt = text(args[1]!, ctx);
  if (fmt instanceof ExcelError) return fmt;
  const raw = args[0]!;
  let v = raw;
  if (v instanceof ExcelError) return v;
  if (typeof v === 'string') {
    const n = toNumber(v, ctx);
    if (n instanceof ExcelError) return v; // non-numeric text is returned unchanged
    v = n;
  }
  if (typeof v === 'boolean' || isEmpty(v)) v = isEmpty(v) ? 0 : v;
  try {
    return formatWithCode(v as never, fmt, ctx.locale);
  } catch (e) {
    if (e instanceof UnsupportedFormatError) return err('VALUE');
    throw e;
  }
}

function value(args: Value[], ctx: EvalContext): Value {
  const v = args[0]!;
  if (typeof v === 'number') return v;
  if (isEmpty(v)) return 0;
  if (typeof v !== 'string') return v instanceof ExcelError ? v : err('VALUE');
  return toNumber(v, ctx);
}

export const TEXT: FunctionDef[] = [
  { name: 'CONCAT', minArgs: 1, maxArgs: 253, impl: concat },
  { name: 'CONCATENATE', minArgs: 1, maxArgs: 255, lift: 'all', impl: concat },
  { name: 'TEXTJOIN', minArgs: 3, maxArgs: 252, impl: textjoin },
  { name: 'LEFT', minArgs: 1, maxArgs: 2, lift: 'all', impl: left },
  { name: 'RIGHT', minArgs: 1, maxArgs: 2, lift: 'all', impl: right },
  { name: 'MID', minArgs: 3, maxArgs: 3, lift: 'all', impl: mid },
  { name: 'LEN', minArgs: 1, maxArgs: 1, lift: 'all', impl: onText((s) => chars(s).length) },
  { name: 'TRIM', minArgs: 1, maxArgs: 1, lift: 'all', impl: trim },
  {
    name: 'UPPER',
    minArgs: 1,
    maxArgs: 1,
    lift: 'all',
    impl: onText((s) => s.replace(/[^ß]+/g, (m) => m.toUpperCase())),
  }, // Excel keeps ß
  { name: 'LOWER', minArgs: 1, maxArgs: 1, lift: 'all', impl: onText((s) => s.toLowerCase()) },
  { name: 'PROPER', minArgs: 1, maxArgs: 1, lift: 'all', impl: proper },
  { name: 'FIND', minArgs: 2, maxArgs: 3, lift: 'all', impl: find(true) },
  { name: 'SEARCH', minArgs: 2, maxArgs: 3, lift: 'all', impl: find(false) },
  { name: 'SUBSTITUTE', minArgs: 3, maxArgs: 4, lift: 'all', impl: substitute },
  { name: 'REPLACE', minArgs: 4, maxArgs: 4, lift: 'all', impl: replace },
  { name: 'TEXT', minArgs: 2, maxArgs: 2, lift: 'all', impl: textFn },
  { name: 'VALUE', minArgs: 1, maxArgs: 1, lift: 'all', impl: value },
];

export { num };
