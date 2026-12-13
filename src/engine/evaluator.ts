/** Evaluates an AST. Arrays are evaluated element-wise with broadcasting (dynamic arrays). */
import type { Ast, BinaryOp } from './ast';
import type { EvalContext } from './context';
import { toNumber, toText, numResult } from './coercion';
import { compareScalars } from './compare';
import { getFunction, type Thunk } from './functions/registry';
import { mapArrays, toArray } from './functions/args';
import { frToEnFormatCode } from './locale/formatCodes';
import {
  EMPTY,
  ExcelError,
  err,
  isArray,
  isEmpty,
  isRange,
  makeArray,
  MAX_TEXT,
  type RangeValue,
  type Scalar,
  type Value,
} from './values';

export function evaluate(ast: Ast, ctx: EvalContext): Value {
  try {
    // Microsoft ("Floating-point arithmetic may give inaccurate results in Excel"): when the
    // last operation of a formula is + or - and the result is very close to zero, it is 0.
    if (ast.type === 'binary' && (ast.op === '+' || ast.op === '-')) {
      return binaryOp(ast.op, evalNode(ast.left, ctx), evalNode(ast.right, ctx), ctx, true);
    }
    return evalNode(ast, ctx);
  } catch (e) {
    if (e instanceof ExcelError) return e;
    throw e;
  }
}

function range(
  ctx: EvalContext,
  sheet: string | undefined,
  top: number,
  left: number,
  bottom: number,
  right: number,
): Value {
  const s = sheet ?? ctx.sheet;
  if (!ctx.sheetExists(s)) return err('REF');
  const r: RangeValue = { kind: 'range', sheet: s, top, left, bottom, right };
  return r;
}

function evalNode(ast: Ast, ctx: EvalContext): Value {
  switch (ast.type) {
    case 'num':
      return ast.value;
    case 'str':
      return ast.value;
    case 'bool':
      return ast.value;
    case 'err':
      return err(ast.code);
    case 'cell':
      return range(ctx, ast.sheet, ast.row, ast.col, ast.row, ast.col);
    case 'area':
      return range(ctx, ast.sheet, ast.top, ast.left, ast.bottom, ast.right);
    case 'spill': {
      const s = ast.sheet ?? ctx.sheet;
      if (!ctx.sheetExists(s)) return err('REF');
      return ctx.spillRange(s, ast.row, ast.col) ?? err('REF');
    }
    case 'name':
      return ctx.resolveName(ast.name) ?? err('NAME');
    case 'sref':
      return ctx.resolveStructured?.(ast) ?? err('REF');
    case 'unary': {
      const v = evalNode(ast.arg, ctx);
      return unaryOp(v, ctx, (n) => (ast.op === '-' ? -n : n));
    }
    case 'percent': {
      const v = evalNode(ast.arg, ctx);
      return unaryOp(v, ctx, (n) => n / 100);
    }
    case 'binary':
      return binaryOp(ast.op, evalNode(ast.left, ctx), evalNode(ast.right, ctx), ctx);
    case 'call':
      return callFunction(ast.name, ast.args, ctx);
  }
}

function unaryOp(v: Value, ctx: EvalContext, f: (n: number) => number): Value {
  const one = (s: Scalar): Scalar => {
    const n = toNumber(s, ctx);
    return n instanceof ExcelError ? n : numResult(f(n));
  };
  if (isRange(v) || isArray(v)) return liftSingle(toArray(v, ctx), one);
  return one(v);
}

function liftSingle(a: ReturnType<typeof toArray>, fn: (s: Scalar) => Scalar): Value {
  if (a.rows.length === 1 && a.rows[0]!.length === 1) return fn(a.rows[0]![0]!);
  return mapArrays([a], ([s]) => fn(s!));
}

function binaryOp(op: BinaryOp, l: Value, r: Value, ctx: EvalContext, final = false): Value {
  const one = (a: Scalar, b: Scalar): Scalar => scalarBinary(op, a, b, ctx, final);
  if (isRange(l) || isArray(l) || isRange(r) || isArray(r)) {
    const la = toArray(l, ctx);
    const ra = toArray(r, ctx);
    if (
      la.rows.length === 1 &&
      la.rows[0]!.length === 1 &&
      ra.rows.length === 1 &&
      ra.rows[0]!.length === 1
    ) {
      return one(la.rows[0]![0]!, ra.rows[0]![0]!);
    }
    return mapArrays([la, ra], ([a, b]) => one(a!, b!));
  }
  return one(l, r);
}

/** Final + or - whose result is negligible next to its operands (UNVERIFIED: exact threshold). */
function nearZero(r: number, x: number, y: number): number {
  return r !== 0 && Math.abs(r) < Math.max(Math.abs(x), Math.abs(y)) * 1e-15 ? 0 : r;
}

function scalarBinary(op: BinaryOp, a: Scalar, b: Scalar, ctx: EvalContext, final = false): Scalar {
  if (a instanceof ExcelError) return a;
  if (b instanceof ExcelError) return b;
  switch (op) {
    case '&': {
      const s = (toText(a, ctx) as string) + (toText(b, ctx) as string);
      return s.length > MAX_TEXT ? err('VALUE') : s;
    }
    case '=':
    case '<>':
    case '<':
    case '>':
    case '<=':
    case '>=': {
      const c = compareScalars(a, b);
      return op === '='
        ? c === 0
        : op === '<>'
          ? c !== 0
          : op === '<'
            ? c < 0
            : op === '>'
              ? c > 0
              : op === '<='
                ? c <= 0
                : c >= 0;
    }
    default: {
      const x = toNumber(a, ctx);
      if (x instanceof ExcelError) return x;
      const y = toNumber(b, ctx);
      if (y instanceof ExcelError) return y;
      switch (op) {
        case '+':
          return numResult(final ? nearZero(x + y, x, y) : x + y);
        case '-':
          return numResult(final ? nearZero(x - y, x, y) : x - y);
        case '*':
          return numResult(x * y);
        case '/':
          return y === 0 ? err('DIV0') : numResult(x / y);
        case '^':
          // 0^0 is #NUM!, 0^negative is #DIV/0! (Microsoft, POWER)
          if (x === 0 && y === 0) return err('NUM');
          if (x === 0 && y < 0) return err('DIV0');
          return numResult(Math.pow(x, y));
      }
    }
  }
}

function callFunction(name: string, argAsts: (Ast | null)[], ctx: EvalContext): Value {
  const def = getFunction(name);
  if (!def) return err('NAME');
  const evalArg = (a: Ast | null): Value => (a === null ? EMPTY : evalNode(a, ctx));
  if (def.lazy) {
    const thunks: Thunk[] = argAsts.map((a) => () => evalArg(a));
    return def.impl(thunks, ctx);
  }
  const args = argAsts.map(evalArg);
  // TEXT in French: a format code that is not a literal (cell, concatenation) uses French codes
  if (name === 'TEXT' && ctx.locale === 'fr' && args[1] !== undefined) {
    const literal = argAsts[1]?.type === 'str' && argAsts[1].fmt === true;
    if (!literal) {
      const conv = (s: Scalar): Scalar => {
        if (typeof s !== 'string') return s;
        try {
          return frToEnFormatCode(s);
        } catch {
          return err('VALUE');
        }
      };
      const a = args[1];
      args[1] =
        isRange(a) || isArray(a) ? mapArrays([toArray(a, ctx)], ([s]) => conv(s!)) : conv(a as Scalar);
    }
  }
  const liftIdx =
    def.lift === 'all' ? args.map((_, i) => i) : (def.lift ?? []).filter((i) => i < args.length);
  if (liftIdx.length === 0) return def.impl(args, ctx);

  let anyArray = false;
  for (const i of liftIdx) {
    const a = args[i]!;
    if (isRange(a) || isArray(a)) {
      const arr = toArray(a, ctx);
      if (arr.rows.length === 1 && arr.rows[0]!.length === 1) args[i] = arr.rows[0]![0]!;
      else {
        args[i] = arr;
        anyArray = true;
      }
    }
  }
  if (!anyArray) return def.impl(args, ctx);
  const arrays = liftIdx.map((i) => args[i]).filter((a) => isArray(a as Value)) as ReturnType<
    typeof toArray
  >[];
  const positions = liftIdx.filter((i) => isArray(args[i]!));
  return mapArrays(arrays, (vals) => {
    const local = args.slice();
    positions.forEach((pos, k) => {
      local[pos] = vals[k]!;
    });
    const res = def.impl(local, ctx);
    if (isRange(res) || isArray(res)) {
      const a = toArray(res, ctx);
      return a.rows[0]?.[0] ?? err('VALUE');
    }
    return res;
  });
}

/**
 * Final value of a formula: references are dereferenced, an empty result displays 0, a 1×1
 * array is a plain value. Larger arrays are returned for spilling.
 */
export function finalizeResult(v: Value, ctx: EvalContext): Scalar | Scalar[][] {
  if (isRange(v) || isArray(v)) {
    const a = toArray(v, ctx);
    if (a.rows.length === 0 || a.rows[0]!.length === 0) return err('CALC');
    const rows = a.rows.map((row) => row.map((s) => (isEmpty(s) ? 0 : s)));
    if (rows.length === 1 && rows[0]!.length === 1) return rows[0]![0]!;
    return rows;
  }
  return isEmpty(v) ? 0 : v;
}

export { makeArray };
