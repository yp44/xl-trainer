/**
 * Lookup and reference functions.
 * Sources: Microsoft pages of VLOOKUP, HLOOKUP, XLOOKUP, MATCH, XMATCH, INDEX, CHOOSE, ROWS, COLUMNS.
 * Approximate and binary searches assume sorted data, like Excel. On unsorted data the exact
 * result Excel returns depends on its search algorithm (UNVERIFIED #24).
 */
import type { EvalContext } from '../context';
import type { FunctionDef, Thunk } from './registry';
import { compareScalars, hasWildcards, lookupEquals, wildcardToRegExp } from '../compare';
import {
  ExcelError,
  err,
  isArray,
  isEmpty,
  isRange,
  makeArray,
  type ArrayValue,
  type Scalar,
  type Value,
} from '../values';
import { dims, int, optional, optionalLoose, pick, toArray, toScalar } from './args';

/** Same type and comparable (empty cells never match). */
const sameType = (a: Scalar, b: Scalar): boolean =>
  !isEmpty(a) && !isEmpty(b) && !(a instanceof ExcelError) && typeof a === typeof b;

function exactMatcher(lookup: Scalar, wildcards: boolean): (s: Scalar) => boolean {
  if (wildcards && typeof lookup === 'string' && hasWildcards(lookup)) {
    const re = wildcardToRegExp(lookup);
    return (s) => typeof s === 'string' && re.test(s);
  }
  return (s) => lookupEquals(s, lookup);
}

/** Binary search for the last value <= lookup (ascending) or the last value >= lookup (descending). */
function binaryApprox(values: Scalar[], lookup: Scalar, descending: boolean): number {
  let lo = 0;
  let hi = values.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const v = values[mid]!;
    let c: number;
    if (!sameType(v, lookup)) c = 1;
    else c = compareScalars(v, lookup) * (descending ? -1 : 1);
    if (c <= 0) {
      ans = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  if (ans >= 0 && !sameType(values[ans]!, lookup)) return -1;
  return ans;
}

/**
 * Search used by XLOOKUP and XMATCH.
 * matchMode: 0 exact, -1 exact or next smaller, 1 exact or next larger, 2 wildcards.
 * searchMode: 1 first to last, -1 last to first, 2 binary ascending, -2 binary descending.
 */
function xfind(values: Scalar[], lookup: Scalar, matchMode: number, searchMode: number): number | ExcelError {
  if (![0, -1, 1, 2].includes(matchMode) || ![1, -1, 2, -2].includes(searchMode)) return err('VALUE');
  if (searchMode === 2 || searchMode === -2) {
    const desc = searchMode === -2;
    // Binary search: last index with value <= lookup (asc) / >= lookup (desc)
    const i = binaryApprox(values, lookup, desc);
    if (i >= 0 && lookupEquals(values[i]!, lookup)) {
      // move back to the first equal value
      let k = i;
      while (k > 0 && lookupEquals(values[k - 1]!, lookup)) k--;
      return k;
    }
    if (matchMode === 0 || matchMode === 2) return -1;
    if (matchMode === -1) return desc ? (i + 1 < values.length ? i + 1 : -1) : i;
    return desc ? i : i + 1 < values.length ? i + 1 : -1;
  }
  const order = values.map((_, k) => k);
  if (searchMode === -1) order.reverse();
  const exact = exactMatcher(lookup, matchMode === 2);
  for (const k of order) if (exact(values[k]!)) return k;
  if (matchMode === 0 || matchMode === 2) return -1;
  let best = -1;
  for (const k of order) {
    const v = values[k]!;
    if (!sameType(v, lookup)) continue;
    const c = compareScalars(v, lookup);
    if (matchMode === -1 ? c < 0 : c > 0) {
      if (best === -1) best = k;
      else {
        const cb = compareScalars(v, values[best]!);
        if (matchMode === -1 ? cb > 0 : cb < 0) best = k;
      }
    }
  }
  return best;
}

/** Flattens a one-dimensional range/array; returns undefined for a 2D area. */
function vector(v: Value, ctx: EvalContext): { values: Scalar[]; horizontal: boolean } | undefined {
  const a = toArray(v, ctx);
  const d = dims(a);
  if (d.cols === 1) return { values: a.rows.map((r) => r[0]!), horizontal: false };
  if (d.rows === 1) return { values: a.rows[0]!.slice(), horizontal: true };
  return undefined;
}

/** A blank lookup value is looked up as 0 (UNVERIFIED #40). */
function lookupValue(v: Value, ctx: EvalContext): Scalar {
  const s = toScalar(v, ctx);
  return isEmpty(s) ? 0 : s;
}

function vlookup(horizontal: boolean) {
  return (args: Value[], ctx: EvalContext): Value => {
    const lookup = lookupValue(args[0]!, ctx);
    if (lookup instanceof ExcelError) return lookup;
    let table = toArray(args[1]!, ctx);
    if (horizontal) table = transpose(table);
    const index = int(args[2]!, ctx);
    if (index instanceof ExcelError) return index;
    const approx = optional(args, 3, true, (v) => {
      const s = toScalar(v, ctx);
      if (isEmpty(s)) return false; // =VLOOKUP(x,t,2,) is an exact match
      return typeof s === 'boolean' ? s : typeof s === 'number' ? s !== 0 : err('VALUE');
    });
    if (approx instanceof ExcelError) return approx;
    if (index < 1) return err('VALUE');
    if (index > (table.rows[0]?.length ?? 0)) return err('REF');
    const first = table.rows.map((r) => r[0]!);
    let row: number;
    if (approx) row = binaryApprox(first, lookup, false);
    else {
      const m = exactMatcher(lookup, true);
      row = first.findIndex(m);
    }
    if (row < 0) return err('NA');
    return table.rows[row]![index - 1]!;
  };
}

function transpose(a: ArrayValue): ArrayValue {
  const rows = a.rows.length;
  const cols = a.rows[0]?.length ?? 0;
  const out: Scalar[][] = [];
  for (let c = 0; c < cols; c++) {
    const row: Scalar[] = [];
    for (let r = 0; r < rows; r++) row.push(a.rows[r]![c]!);
    out.push(row);
  }
  return makeArray(out);
}

function match(args: Value[], ctx: EvalContext): Value {
  const lookup = lookupValue(args[0]!, ctx);
  if (lookup instanceof ExcelError) return lookup;
  const vec = vector(args[1]!, ctx);
  if (!vec) return err('NA');
  const type = optional(args, 2, 1, (v) => int(v, ctx));
  if (type instanceof ExcelError) return type;
  let i: number;
  if (type === 0) i = vec.values.findIndex(exactMatcher(lookup, true));
  else i = binaryApprox(vec.values, lookup, type < 0);
  return i < 0 ? err('NA') : i + 1;
}

function xmatch(args: Value[], ctx: EvalContext): Value {
  const lookup = lookupValue(args[0]!, ctx);
  if (lookup instanceof ExcelError) return lookup;
  const vec = vector(args[1]!, ctx);
  if (!vec) return err('VALUE');
  const mm = optionalLoose(args, 2, 0, (v) => int(v, ctx));
  if (mm instanceof ExcelError) return mm;
  const sm = optionalLoose(args, 3, 1, (v) => int(v, ctx));
  if (sm instanceof ExcelError) return sm;
  const i = xfind(vec.values, lookup, mm, sm);
  if (i instanceof ExcelError) return i;
  return i < 0 ? err('NA') : i + 1;
}

function xlookup(args: Value[], ctx: EvalContext): Value {
  const lookup = lookupValue(args[0]!, ctx);
  if (lookup instanceof ExcelError) return lookup;
  const vec = vector(args[1]!, ctx);
  if (!vec) return err('VALUE');
  const ret = toArray(args[2]!, ctx);
  const rd = dims(ret);
  // The return array must have the same length as the lookup array along the search direction
  if (vec.horizontal ? rd.cols !== vec.values.length : rd.rows !== vec.values.length) return err('VALUE');
  const mm = optionalLoose(args, 4, 0, (v) => int(v, ctx));
  if (mm instanceof ExcelError) return mm;
  const sm = optionalLoose(args, 5, 1, (v) => int(v, ctx));
  if (sm instanceof ExcelError) return sm;
  const i = xfind(vec.values, lookup, mm, sm);
  if (i instanceof ExcelError) return i;
  if (i < 0) {
    const nf = args[3];
    return nf === undefined || isEmpty(nf) ? err('NA') : nf;
  }
  if (vec.horizontal) {
    const col = ret.rows.map((r) => [r[i]!]);
    return col.length === 1 ? col[0]![0]! : makeArray(col);
  }
  const row = ret.rows[i]!;
  return row.length === 1 ? row[0]! : makeArray([row.slice()]);
}

function index(args: Value[], ctx: EvalContext): Value {
  const src = args[0]!;
  const d = dims(src);
  const r = int(args[1]!, ctx);
  if (r instanceof ExcelError) return r;
  const c = optional(args, 2, undefined as number | undefined, (v) => int(v, ctx));
  if (c instanceof ExcelError) return c;
  let row: number;
  let col: number;
  if (c === undefined) {
    // One index on a single row or column refers to its position in that vector
    if (d.rows === 1 && d.cols > 1) {
      row = 1;
      col = r;
    } else if (d.cols === 1) {
      row = r;
      col = 1;
    } else {
      row = r;
      col = 0;
    }
  } else {
    row = r;
    col = c;
  }
  if (row < 0 || col < 0) return err('VALUE');
  if (row > d.rows || col > d.cols) return err('REF');
  if (isRange(src)) {
    const top = row === 0 ? src.top : src.top + row - 1;
    const bottom = row === 0 ? src.bottom : top;
    const left = col === 0 ? src.left : src.left + col - 1;
    const right = col === 0 ? src.right : left;
    return { ...src, top, bottom, left, right };
  }
  const a = toArray(src, ctx);
  const rows = row === 0 ? a.rows : [a.rows[row - 1]!];
  const out = rows.map((rr) => (col === 0 ? rr.slice() : [rr[col - 1]!]));
  return out.length === 1 && out[0]!.length === 1 ? out[0]![0]! : makeArray(out);
}

function choose(args: Thunk[], ctx: EvalContext): Value {
  const first = args[0]!();
  if ((isRange(first) || isArray(first)) && !(dims(first).rows === 1 && dims(first).cols === 1)) {
    // Array index: each element chooses its value (dynamic arrays)
    const idx = toArray(first, ctx);
    const cache = new Map<number, ArrayValue>();
    const out = idx.rows.map((row, r) =>
      row.map((s, c): Scalar => {
        const i = int(s, ctx);
        if (i instanceof ExcelError) return i;
        if (i < 1 || i >= args.length) return err('VALUE');
        if (!cache.has(i)) cache.set(i, toArray(args[i]!(), ctx));
        return pick(cache.get(i)!, r, c);
      }),
    );
    return makeArray(out);
  }
  const i = int(first, ctx);
  if (i instanceof ExcelError) return i;
  if (i < 1 || i >= args.length) return err('VALUE');
  return args[i]!();
}

const size =
  (pick: 'rows' | 'cols') =>
  (args: Value[]): Value => {
    const a = args[0]!;
    if (isRange(a) || isArray(a)) return dims(a)[pick];
    if (a instanceof ExcelError) return a;
    return 1;
  };

export const LOOKUP: FunctionDef[] = [
  { name: 'VLOOKUP', minArgs: 3, maxArgs: 4, lift: [0], impl: vlookup(false) },
  { name: 'HLOOKUP', minArgs: 3, maxArgs: 4, lift: [0], impl: vlookup(true) },
  { name: 'XLOOKUP', minArgs: 3, maxArgs: 6, lift: [0], impl: xlookup },
  { name: 'MATCH', minArgs: 2, maxArgs: 3, lift: [0], impl: match },
  { name: 'XMATCH', minArgs: 2, maxArgs: 4, lift: [0], impl: xmatch },
  { name: 'INDEX', minArgs: 2, maxArgs: 3, lift: [1, 2], impl: index },
  { name: 'CHOOSE', minArgs: 2, maxArgs: 255, lazy: true, impl: choose },
  { name: 'ROWS', minArgs: 1, maxArgs: 1, impl: size('rows') },
  { name: 'COLUMNS', minArgs: 1, maxArgs: 1, impl: size('cols') },
];
