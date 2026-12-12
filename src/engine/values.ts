/**
 * Runtime values of the formula engine.
 *
 * Scalars use JS primitives for numbers, strings and booleans. Errors are ExcelError instances,
 * an empty cell is the EMPTY singleton (an empty cell is different from the empty string "").
 */
export type ErrorCode = 'DIV0' | 'NA' | 'NAME' | 'VALUE' | 'REF' | 'NUM' | 'NULL' | 'SPILL' | 'CALC';

export class ExcelError {
  constructor(readonly code: ErrorCode) {}
}

export interface Empty {
  readonly kind: 'empty';
}
export const EMPTY: Empty = Object.freeze({ kind: 'empty' as const });

export type Scalar = number | string | boolean | ExcelError | Empty;

/** A rectangular array of scalars (result of an array operation or a dereferenced range). */
export interface ArrayValue {
  readonly kind: 'array';
  readonly rows: Scalar[][];
}

/** A reference to a rectangular area of a sheet (not yet dereferenced). Rows/cols are 0-based. */
export interface RangeValue {
  readonly kind: 'range';
  readonly sheet: string;
  readonly top: number;
  readonly left: number;
  readonly bottom: number;
  readonly right: number;
}

export type Value = Scalar | ArrayValue | RangeValue;

export const err = (code: ErrorCode): ExcelError => new ExcelError(code);

export const isError = (v: unknown): v is ExcelError => v instanceof ExcelError;
export const isEmpty = (v: unknown): v is Empty =>
  typeof v === 'object' && v !== null && (v as { kind?: string }).kind === 'empty';
export const isArray = (v: Value): v is ArrayValue =>
  typeof v === 'object' && !(v instanceof ExcelError) && v.kind === 'array';
export const isRange = (v: Value): v is RangeValue =>
  typeof v === 'object' && !(v instanceof ExcelError) && v.kind === 'range';
export const isScalar = (v: Value): v is Scalar => !isArray(v) && !isRange(v);

export const makeArray = (rows: Scalar[][]): ArrayValue => ({ kind: 'array', rows });

export function arrayDims(a: ArrayValue): { rows: number; cols: number } {
  return { rows: a.rows.length, cols: a.rows[0]?.length ?? 0 };
}

export function rangeDims(r: RangeValue): { rows: number; cols: number } {
  return { rows: r.bottom - r.top + 1, cols: r.right - r.left + 1 };
}

/** Excel sheet limits. */
export const MAX_ROWS = 1048576;
export const MAX_COLS = 16384;
/** Largest text length in a cell. */
export const MAX_TEXT = 32767;
