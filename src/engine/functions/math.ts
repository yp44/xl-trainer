/**
 * Math and statistical functions.
 * Direct arguments vs references (docs/FONCTIONS.md §5.2, Microsoft pages of SUM, AVERAGE,
 * COUNT, COUNTA, MIN, MAX): in a reference or array only numbers count; a direct argument
 * also accepts booleans and numeric text, and non-numeric text gives #VALUE!.
 */
import type { EvalContext } from '../context';
import type { FunctionDef } from './registry';
import { toNumber, numResult } from '../coercion';
import { roundDirected, roundHalfAway } from '../numbers';
import { ExcelError, err, isArray, isEmpty, isRange, type Scalar, type Value } from '../values';
import { dims, flatValues, hiddenCells, int, num, toArray } from './args';

const SRC = 'https://support.microsoft.com/office/';

/** Numbers of the arguments with SUM-like rules. Returns the first error met. */
export function collectNumbers(args: Value[], ctx: EvalContext): number[] | ExcelError {
  const out: number[] = [];
  for (const a of args) {
    if (isRange(a) || isArray(a)) {
      for (const s of flatValues(a, ctx)) {
        if (s instanceof ExcelError) return s;
        if (typeof s === 'number') out.push(s);
      }
    } else {
      const n = toNumber(a, ctx);
      if (n instanceof ExcelError) return n;
      out.push(n);
    }
  }
  return out;
}

const withNumbers =
  (f: (ns: number[]) => Scalar) =>
  (args: Value[], ctx: EvalContext): Value => {
    const ns = collectNumbers(args, ctx);
    return ns instanceof ExcelError ? ns : f(ns);
  };

function count(args: Value[], ctx: EvalContext): Value {
  let n = 0;
  for (const a of args) {
    if (isRange(a) || isArray(a)) {
      for (const s of flatValues(a, ctx)) if (typeof s === 'number') n++;
    } else if (typeof a === 'number' || typeof a === 'boolean') n++;
    else if (typeof a === 'string' && !(toNumber(a, ctx) instanceof ExcelError)) n++;
  }
  return n;
}

function counta(args: Value[], ctx: EvalContext): Value {
  let n = 0;
  for (const a of args) {
    if (isRange(a) || isArray(a)) {
      for (const s of flatValues(a, ctx)) if (!isEmpty(s)) n++;
    } else if (!isEmpty(a)) n++;
  }
  return n;
}

/** Loops instead of Math.min(...ns), which overflows the stack on large ranges. */
export const minOf = (ns: number[]): number => ns.reduce((a, b) => (b < a ? b : a), Infinity);
export const maxOf = (ns: number[]): number => ns.reduce((a, b) => (b > a ? b : a), -Infinity);

function countblank(args: Value[], ctx: EvalContext): Value {
  let n = hiddenCells(args[0]!, ctx); // empty cells of a whole column beyond the used area
  for (const s of flatValues(args[0]!, ctx)) if (isEmpty(s) || s === '') n++;
  return n;
}

function kth(largest: boolean) {
  return (args: Value[], ctx: EvalContext): Value => {
    const ns = collectNumbers([toArray(args[0]!, ctx)], ctx);
    if (ns instanceof ExcelError) return ns;
    const k = num(args[1]!, ctx);
    if (k instanceof ExcelError) return k;
    const kk = Math.ceil(k);
    if (kk < 1 || kk > ns.length) return err('NUM');
    ns.sort((a, b) => (largest ? b - a : a - b));
    return ns[kk - 1]!;
  };
}

type Rounder = (x: number, places: number) => number;
function rounding(f: Rounder) {
  return (args: Value[], ctx: EvalContext): Value => {
    const x = num(args[0]!, ctx);
    if (x instanceof ExcelError) return x;
    const d = int(args[1]!, ctx);
    if (d instanceof ExcelError) return d;
    return numResult(f(x, d));
  };
}

function sumproduct(args: Value[], ctx: EvalContext): Value {
  const arrays = args.map((a) => toArray(a, ctx));
  const { rows, cols } = dims(arrays[0]!);
  for (const a of arrays) {
    const d = dims(a);
    if (d.rows !== rows || d.cols !== cols) return err('VALUE');
  }
  let total = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let p = 1;
      for (const a of arrays) {
        const s = a.rows[r]![c]!;
        if (s instanceof ExcelError) return s;
        p *= typeof s === 'number' ? s : 0; // non-numeric entries (text, booleans) count as 0
      }
      total += p;
    }
  }
  return numResult(total);
}

export const MATH: FunctionDef[] = [
  {
    name: 'SUM',
    minArgs: 1,
    maxArgs: 255,
    impl: withNumbers((ns) => numResult(ns.reduce((a, b) => a + b, 0))),
    source: `${SRC}sum-function-043e1c7d-7726-4e80-8f32-07b23e057f89`,
  },
  {
    name: 'AVERAGE',
    minArgs: 1,
    maxArgs: 255,
    impl: withNumbers((ns) =>
      ns.length === 0 ? err('DIV0') : numResult(ns.reduce((a, b) => a + b, 0) / ns.length),
    ),
  },
  { name: 'COUNT', minArgs: 1, maxArgs: 255, impl: count },
  { name: 'COUNTA', minArgs: 1, maxArgs: 255, impl: counta },
  { name: 'COUNTBLANK', minArgs: 1, maxArgs: 1, impl: countblank },
  {
    name: 'MIN',
    minArgs: 1,
    maxArgs: 255,
    impl: withNumbers((ns) => (ns.length === 0 ? 0 : minOf(ns))),
  },
  {
    name: 'MAX',
    minArgs: 1,
    maxArgs: 255,
    impl: withNumbers((ns) => (ns.length === 0 ? 0 : maxOf(ns))),
  },
  { name: 'LARGE', minArgs: 2, maxArgs: 2, lift: [1], impl: kth(true) },
  { name: 'SMALL', minArgs: 2, maxArgs: 2, lift: [1], impl: kth(false) },
  {
    name: 'PRODUCT',
    minArgs: 1,
    maxArgs: 255,
    impl: withNumbers((ns) => numResult(ns.reduce((a, b) => a * b, 1))),
  },
  // ROUND: half away from zero (Microsoft, ROUND). Rounds the 15-digit representation (UNVERIFIED #19).
  { name: 'ROUND', minArgs: 2, maxArgs: 2, lift: 'all', impl: rounding(roundHalfAway) },
  {
    name: 'ROUNDUP',
    minArgs: 2,
    maxArgs: 2,
    lift: 'all',
    impl: rounding((x, d) => roundDirected(x, d, true)),
  },
  {
    name: 'ROUNDDOWN',
    minArgs: 2,
    maxArgs: 2,
    lift: 'all',
    impl: rounding((x, d) => roundDirected(x, d, false)),
  },
  {
    name: 'INT',
    minArgs: 1,
    maxArgs: 1,
    lift: 'all',
    impl: (args, ctx) => {
      const x = num(args[0]!, ctx);
      if (x instanceof ExcelError) return x;
      // INT rounds down (toward −∞); work on the 15-digit value to avoid INT(0.1*30) = 2
      return numResult(Math.floor(Number(x.toPrecision(15))));
    },
  },
  {
    name: 'MROUND',
    minArgs: 2,
    maxArgs: 2,
    lift: 'all',
    impl: (args, ctx) => {
      const x = num(args[0]!, ctx);
      if (x instanceof ExcelError) return x;
      const m = num(args[1]!, ctx);
      if (m instanceof ExcelError) return m;
      if (m === 0) return 0;
      if (x !== 0 && Math.sign(x) !== Math.sign(m)) return err('NUM');
      const q = roundHalfAway(x / m, 0);
      return numResult(Number((q * m).toPrecision(15)));
    },
  },
  {
    name: 'ABS',
    minArgs: 1,
    maxArgs: 1,
    lift: 'all',
    impl: (args, ctx) => {
      const x = num(args[0]!, ctx);
      return x instanceof ExcelError ? x : Math.abs(x);
    },
  },
  {
    name: 'MOD',
    minArgs: 2,
    maxArgs: 2,
    lift: 'all',
    impl: (args, ctx) => {
      const x = num(args[0]!, ctx);
      if (x instanceof ExcelError) return x;
      const d = num(args[1]!, ctx);
      if (d instanceof ExcelError) return d;
      if (d === 0) return err('DIV0');
      // MOD(n, d) = n - d*INT(n/d): the result has the sign of the divisor (Microsoft, MOD)
      return numResult(Number((x - d * Math.floor(x / d)).toPrecision(15)));
    },
  },
  { name: 'SUMPRODUCT', minArgs: 1, maxArgs: 255, impl: sumproduct },
];
