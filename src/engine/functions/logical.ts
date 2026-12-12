/** Logical functions. Sources: Microsoft pages of IF, AND, OR, NOT, XOR, IFERROR, IFNA, IFS, SWITCH. */
import type { EvalContext } from '../context';
import type { FunctionDef, Thunk } from './registry';
import { toBool } from '../coercion';
import { lookupEquals } from '../compare';
import { ExcelError, err, isArray, isEmpty, isRange, type Scalar, type Value } from '../values';
import { flatValues, mapArrays, toArray, toScalar } from './args';

/** Logical values of AND/OR/XOR. In references, text and empty cells are ignored. */
function logicalValues(args: Value[], ctx: EvalContext): boolean[] | ExcelError {
  const out: boolean[] = [];
  for (const a of args) {
    if (isRange(a) || isArray(a)) {
      for (const s of flatValues(a, ctx)) {
        if (s instanceof ExcelError) return s;
        if (typeof s === 'boolean') out.push(s);
        else if (typeof s === 'number') out.push(s !== 0);
      }
    } else {
      if (isEmpty(a)) continue;
      const b = toBool(a);
      if (b instanceof ExcelError) return b;
      out.push(b);
    }
  }
  // No logical value at all → #VALUE! (Microsoft, AND)
  return out.length === 0 ? err('VALUE') : out;
}

const logical =
  (f: (bs: boolean[]) => boolean) =>
  (args: Value[], ctx: EvalContext): Value => {
    const bs = logicalValues(args, ctx);
    return bs instanceof ExcelError ? bs : f(bs);
  };

function ifImpl(args: Thunk[], ctx: EvalContext): Value {
  const cond = args[0]!();
  const branch = (b: boolean): Value => {
    if (b) return args[1]!();
    return args.length >= 3 ? args[2]!() : false;
  };
  if (isRange(cond) || isArray(cond)) {
    const ca = toArray(cond, ctx);
    if (!(ca.rows.length === 1 && ca.rows[0]!.length === 1)) {
      // Array condition: each element chooses its branch (branches may be arrays too)
      const t = toArray(args[1]!(), ctx);
      const f = toArray(args.length >= 3 ? args[2]!() : false, ctx);
      return mapArrays([ca, t, f], ([c, tv, fv]) => {
        const b = toBool(c!);
        if (b instanceof ExcelError) return b;
        return (b ? tv : fv)!;
      });
    }
  }
  const c = toScalar(cond, ctx);
  const b = toBool(c);
  if (b instanceof ExcelError) return b;
  return branch(b);
}

function onError(test: (e: ExcelError) => boolean) {
  return (args: Thunk[], ctx: EvalContext): Value => {
    const v = args[0]!();
    if (isRange(v) || isArray(v)) {
      const a = toArray(v, ctx);
      if (a.rows.length === 1 && a.rows[0]!.length === 1) {
        const s = a.rows[0]![0]!;
        return s instanceof ExcelError && test(s) ? args[1]!() : v;
      }
      const fallback = toArray(args[1]!(), ctx);
      return mapArrays([a, fallback], ([s, f]) => (s instanceof ExcelError && test(s) ? f! : s!));
    }
    return v instanceof ExcelError && test(v) ? args[1]!() : v;
  };
}

function ifs(args: Thunk[], ctx: EvalContext): Value {
  for (let i = 0; i + 1 < args.length; i += 2) {
    const b = toBool(toScalar(args[i]!(), ctx));
    if (b instanceof ExcelError) return b;
    if (b) return args[i + 1]!();
  }
  return err('NA');
}

function switchImpl(args: Thunk[], ctx: EvalContext): Value {
  const v = toScalar(args[0]!(), ctx);
  if (v instanceof ExcelError) return v;
  const pairs = args.length - 1;
  const hasDefault = pairs % 2 === 1;
  const end = hasDefault ? args.length - 1 : args.length;
  for (let i = 1; i < end; i += 2) {
    const candidate = toScalar(args[i]!(), ctx);
    if (candidate instanceof ExcelError) return candidate;
    if (lookupEquals(v, candidate)) return args[i + 1]!();
  }
  return hasDefault ? args[args.length - 1]!() : err('NA');
}

const notImpl = (args: Value[]): Scalar => {
  const b = toBool(args[0] as Scalar);
  return b instanceof ExcelError ? b : !b;
};

export const LOGICAL: FunctionDef[] = [
  { name: 'IF', minArgs: 2, maxArgs: 3, lazy: true, impl: ifImpl },
  { name: 'AND', minArgs: 1, maxArgs: 255, impl: logical((bs) => bs.every(Boolean)) },
  { name: 'OR', minArgs: 1, maxArgs: 255, impl: logical((bs) => bs.some(Boolean)) },
  { name: 'XOR', minArgs: 1, maxArgs: 254, impl: logical((bs) => bs.filter(Boolean).length % 2 === 1) },
  { name: 'NOT', minArgs: 1, maxArgs: 1, lift: 'all', impl: notImpl },
  { name: 'IFERROR', minArgs: 2, maxArgs: 2, lazy: true, impl: onError(() => true) },
  { name: 'IFNA', minArgs: 2, maxArgs: 2, lazy: true, impl: onError((e) => e.code === 'NA') },
  { name: 'IFS', minArgs: 2, maxArgs: 254, argStep: 2, lazy: true, impl: ifs },
  { name: 'SWITCH', minArgs: 3, maxArgs: 254, lazy: true, impl: switchImpl },
  { name: 'TRUE', minArgs: 0, maxArgs: 0, impl: () => true },
  { name: 'FALSE', minArgs: 0, maxArgs: 0, impl: () => false },
];
