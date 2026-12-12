/**
 * COUNTIF(S), SUMIF(S), AVERAGEIF(S), MAXIFS, MINIFS.
 * Sources: Microsoft pages of COUNTIF, COUNTIFS, SUMIF, SUMIFS, AVERAGEIF, AVERAGEIFS, MAXIFS, MINIFS.
 */
import type { EvalContext } from '../context';
import type { FunctionDef } from './registry';
import { criterionTooLong, makeMatcher, type Matcher } from '../criteria';
import { numResult } from '../coercion';
import { EMPTY, ExcelError, err, isEmpty, isRange, type Scalar, type Value } from '../values';
import { dims, hiddenCells, toArray, toScalar } from './args';
import { maxOf, minOf } from './math';

const odd = (from: number, to: number): number[] => {
  const out: number[] = [];
  for (let i = from; i <= to; i += 2) out.push(i);
  return out;
};

function matcher(c: Value, ctx: EvalContext): Matcher | ExcelError {
  const s = toScalar(c, ctx);
  if (criterionTooLong(s)) return err('VALUE');
  return makeMatcher(s, ctx.locale, ctx.today);
}

/**
 * Blank cells of whole-column ranges that are not read (beyond the used area) and match every
 * criterion. They only matter for counting.
 */
function hiddenMatches(pairs: [Value, Value][], ctx: EvalContext): number {
  const hidden = hiddenCells(pairs[0]![0], ctx);
  if (hidden === 0) return 0;
  for (const [, c] of pairs) {
    const m = matcher(c, ctx);
    if (m instanceof ExcelError || !m(EMPTY)) return 0;
  }
  return hidden;
}

/** Cells of `range` (flattened) matching all criteria pairs; sizes must be equal (#VALUE!). */
function matchingMask(
  pairs: [Value, Value][],
  ctx: EvalContext,
  size?: { rows: number; cols: number },
): boolean[] | ExcelError {
  let mask: boolean[] | undefined;
  for (const [r, c] of pairs) {
    const d = dims(r);
    if (size && (d.rows !== size.rows || d.cols !== size.cols)) return err('VALUE');
    size ??= d;
    const m = matcher(c, ctx);
    if (m instanceof ExcelError) return m;
    const cells = toArray(r, ctx).rows.flat();
    const current = cells.map((s) => m(s));
    mask = mask ? mask.map((b, i) => b && (current[i] ?? false)) : current;
  }
  return mask ?? [];
}

/** SUMIF's sum_range: Excel uses its top-left cell and the size of `range` (documented). */
function resized(sumRange: Value, like: Value): Value {
  if (!isRange(sumRange) || !isRange(like)) return sumRange;
  const d = dims(like);
  return { ...sumRange, bottom: sumRange.top + d.rows - 1, right: sumRange.left + d.cols - 1 };
}

function numbersWhere(values: Value, mask: boolean[], ctx: EvalContext): number[] | ExcelError {
  const cells = toArray(values, ctx).rows.flat();
  const out: number[] = [];
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    const s: Scalar | undefined = cells[i];
    if (s instanceof ExcelError) return s;
    if (typeof s === 'number') out.push(s); // text, booleans and empty cells are ignored
  }
  return out;
}

type Agg = (ns: number[]) => Value;
const sum: Agg = (ns) => numResult(ns.reduce((a, b) => a + b, 0));
const avg: Agg = (ns) =>
  ns.length === 0 ? err('DIV0') : numResult(ns.reduce((a, b) => a + b, 0) / ns.length);
const max: Agg = (ns) => (ns.length === 0 ? 0 : maxOf(ns));
const min: Agg = (ns) => (ns.length === 0 ? 0 : minOf(ns));

function singleIf(agg: Agg) {
  return (args: Value[], ctx: EvalContext): Value => {
    const range = args[0]!;
    const mask = matchingMask([[range, args[1]!]], ctx);
    if (mask instanceof ExcelError) return mask;
    const values = args[2] !== undefined && !isEmpty(args[2]) ? resized(args[2], range) : range;
    const ns = numbersWhere(values, mask, ctx);
    return ns instanceof ExcelError ? ns : agg(ns);
  };
}

function multiIfs(agg: Agg) {
  return (args: Value[], ctx: EvalContext): Value => {
    const values = args[0]!;
    const pairs: [Value, Value][] = [];
    for (let i = 1; i + 1 < args.length; i += 2) pairs.push([args[i]!, args[i + 1]!]);
    const mask = matchingMask(pairs, ctx, dims(values));
    if (mask instanceof ExcelError) return mask;
    const ns = numbersWhere(values, mask, ctx);
    return ns instanceof ExcelError ? ns : agg(ns);
  };
}

export const CONDITIONAL: FunctionDef[] = [
  {
    name: 'COUNTIF',
    minArgs: 2,
    maxArgs: 2,
    lift: [1],
    impl: (args, ctx) => {
      const pairs: [Value, Value][] = [[args[0]!, args[1]!]];
      const mask = matchingMask(pairs, ctx);
      return mask instanceof ExcelError ? mask : mask.filter(Boolean).length + hiddenMatches(pairs, ctx);
    },
  },
  {
    name: 'COUNTIFS',
    minArgs: 2,
    maxArgs: 254,
    argStep: 2,
    lift: odd(1, 253),
    impl: (args, ctx) => {
      const pairs: [Value, Value][] = [];
      for (let i = 0; i + 1 < args.length; i += 2) pairs.push([args[i]!, args[i + 1]!]);
      const mask = matchingMask(pairs, ctx);
      return mask instanceof ExcelError ? mask : mask.filter(Boolean).length + hiddenMatches(pairs, ctx);
    },
  },
  { name: 'SUMIF', minArgs: 2, maxArgs: 3, lift: [1], impl: singleIf(sum) },
  { name: 'AVERAGEIF', minArgs: 2, maxArgs: 3, lift: [1], impl: singleIf(avg) },
  { name: 'SUMIFS', minArgs: 3, maxArgs: 255, argStep: 2, lift: odd(2, 254), impl: multiIfs(sum) },
  { name: 'AVERAGEIFS', minArgs: 3, maxArgs: 255, argStep: 2, lift: odd(2, 254), impl: multiIfs(avg) },
  { name: 'MAXIFS', minArgs: 3, maxArgs: 255, argStep: 2, lift: odd(2, 254), impl: multiIfs(max) },
  { name: 'MINIFS', minArgs: 3, maxArgs: 255, argStep: 2, lift: odd(2, 254), impl: multiIfs(min) },
];
