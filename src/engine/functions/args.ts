/** Helpers shared by the evaluator and the function families. */
import type { EvalContext } from '../context';
import { toBool, toNumber, toText } from '../coercion';
import {
  EMPTY,
  ExcelError,
  err,
  isArray,
  isEmpty,
  isRange,
  makeArray,
  MAX_COLS,
  MAX_ROWS,
  type ArrayValue,
  type RangeValue,
  type Scalar,
  type Value,
} from '../values';

/** Reads the cells of a range. Whole columns/rows are clipped to the used part of the sheet. */
export function readRange(r: RangeValue, ctx: EvalContext): Scalar[][] {
  if (!ctx.sheetExists(r.sheet)) return [[err('REF')]];
  let { bottom, right } = r;
  if (bottom === MAX_ROWS - 1 || right === MAX_COLS - 1) {
    const used = ctx.usedSize(r.sheet);
    if (bottom === MAX_ROWS - 1) bottom = Math.max(r.top, Math.min(bottom, used.rows - 1));
    if (right === MAX_COLS - 1) right = Math.max(r.left, Math.min(right, used.cols - 1));
  }
  const rows: Scalar[][] = [];
  for (let i = r.top; i <= bottom; i++) {
    const row: Scalar[] = [];
    for (let j = r.left; j <= right; j++) row.push(ctx.getCell(r.sheet, i, j));
    rows.push(row);
  }
  return rows;
}

export function toArray(v: Value, ctx: EvalContext): ArrayValue {
  if (isArray(v)) return v;
  if (isRange(v)) return makeArray(readRange(v, ctx));
  return makeArray([[v]]);
}

export function dims(v: Value): { rows: number; cols: number } {
  if (isArray(v)) return { rows: v.rows.length, cols: v.rows[0]?.length ?? 0 };
  if (isRange(v)) return { rows: v.bottom - v.top + 1, cols: v.right - v.left + 1 };
  return { rows: 1, cols: 1 };
}

/** A value used where a single value is expected. A multi-cell range or array gives #VALUE!. */
export function toScalar(v: Value, ctx: EvalContext): Scalar {
  if (isRange(v)) {
    if (v.top === v.bottom && v.left === v.right) {
      if (!ctx.sheetExists(v.sheet)) return err('REF');
      return ctx.getCell(v.sheet, v.top, v.left);
    }
    return err('VALUE');
  }
  if (isArray(v)) {
    if (v.rows.length === 1 && v.rows[0]!.length === 1) return v.rows[0]![0]!;
    return err('VALUE');
  }
  return v;
}

export const num = (v: Value, ctx: EvalContext): number | ExcelError => toNumber(toScalar(v, ctx), ctx);
export const text = (v: Value, ctx: EvalContext): string | ExcelError => toText(toScalar(v, ctx), ctx);
export const bool = (v: Value, ctx: EvalContext): boolean | ExcelError => toBool(toScalar(v, ctx));

/** Integer argument (Excel truncates toward zero). */
export function int(v: Value, ctx: EvalContext): number | ExcelError {
  const n = num(v, ctx);
  return n instanceof ExcelError ? n : Math.trunc(n);
}

/**
 * Optional argument of a classic function: only an omitted argument takes the default. An
 * argument left empty after a separator (=VLOOKUP(2,A1:B3,2,)) is 0 / FALSE / "".
 */
export function optional<T>(
  args: Value[],
  i: number,
  def: T,
  conv: (v: Value) => T | ExcelError,
): T | ExcelError {
  const a = args[i];
  if (a === undefined) return def;
  return conv(a);
}

/** Optional argument of a newer function (XLOOKUP, SORT…): an empty argument is also omitted. */
export function optionalLoose<T>(
  args: Value[],
  i: number,
  def: T,
  conv: (v: Value) => T | ExcelError,
): T | ExcelError {
  const a = args[i];
  if (a === undefined || isEmpty(a)) return def;
  return conv(a);
}

/** Cells of a whole-column/row range that readRange() leaves out (they are all empty). */
export function hiddenCells(v: Value, ctx: EvalContext): number {
  if (!isRange(v)) return 0;
  const full = (v.bottom - v.top + 1) * (v.right - v.left + 1);
  const read = readRange(v, ctx);
  return full - read.length * (read[0]?.length ?? 0);
}

/** Element of an array at (r, c) with broadcasting of single rows/columns; #N/A outside. */
export function pick(a: ArrayValue, r: number, c: number): Scalar {
  const rows = a.rows.length;
  const cols = a.rows[0]?.length ?? 0;
  const rr = rows === 1 ? 0 : r;
  const cc = cols === 1 ? 0 : c;
  if (rr >= rows || cc >= cols) return err('NA');
  return a.rows[rr]![cc]!;
}

export function broadcastDims(arrays: ArrayValue[]): { rows: number; cols: number } {
  let rows = 1;
  let cols = 1;
  for (const a of arrays) {
    rows = Math.max(rows, a.rows.length);
    cols = Math.max(cols, a.rows[0]?.length ?? 0);
  }
  return { rows, cols };
}

/** Applies fn element-wise over arrays (with broadcasting). */
export function mapArrays(arrays: ArrayValue[], fn: (values: Scalar[]) => Scalar): ArrayValue {
  const { rows, cols } = broadcastDims(arrays);
  const out: Scalar[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: Scalar[] = [];
    for (let c = 0; c < cols; c++) row.push(fn(arrays.map((a) => pick(a, r, c))));
    out.push(row);
  }
  return makeArray(out);
}

/** Every value of a range or array, row by row. */
export function flatValues(v: Value, ctx: EvalContext): Scalar[] {
  return toArray(v, ctx).rows.flat();
}

export const isRangeOrArray = (v: Value): boolean => isRange(v) || isArray(v);

export { EMPTY };
