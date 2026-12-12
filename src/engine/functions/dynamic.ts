/** Dynamic array functions. Sources: Microsoft pages of FILTER, SORT, SORTBY, UNIQUE, SEQUENCE. */
import type { EvalContext } from '../context';
import type { FunctionDef } from './registry';
import { toBool } from '../coercion';
import { compareScalars, lookupEquals } from '../compare';
import { ExcelError, MAX_COLS, MAX_ROWS, err, isEmpty, makeArray, type Scalar, type Value } from '../values';
import { dims, int, num, optionalLoose as optional, toArray, toScalar } from './args';

function filter(args: Value[], ctx: EvalContext): Value {
  const a = toArray(args[0]!, ctx);
  const inc = toArray(args[1]!, ctx);
  // Sizes of the arguments as written (a whole column keeps its full height)
  const d = dims(args[0]!);
  const di = dims(args[1]!);
  let byRow: boolean;
  if (di.cols === 1 && di.rows === d.rows) byRow = true;
  else if (di.rows === 1 && di.cols === d.cols) byRow = false;
  else return err('VALUE');
  const keep: boolean[] = [];
  for (const s of inc.rows.flat()) {
    if (s instanceof ExcelError) return s;
    const b = toBool(s);
    if (b instanceof ExcelError) return b;
    keep.push(b);
  }
  let rows: Scalar[][];
  if (byRow) rows = a.rows.filter((_, i) => keep[i]);
  else rows = a.rows.map((r) => r.filter((_, j) => keep[j]));
  if (rows.length === 0 || rows[0]!.length === 0) {
    // Empty result: #CALC! unless if_empty is given
    if (args[2] !== undefined && !isEmpty(args[2])) return args[2];
    return err('CALC');
  }
  return makeArray(rows);
}

/**
 * Sort order (Microsoft, "Sort data in a range or table"): numbers, text, logical values,
 * errors, then blanks always last. Ties keep their order (stable sort, UNVERIFIED #25).
 */
function sortKey(a: Scalar, b: Scalar, order: number): number {
  const rank = (v: Scalar) =>
    isEmpty(v) ? 4 : v instanceof ExcelError ? 3 : typeof v === 'boolean' ? 2 : typeof v === 'string' ? 1 : 0;
  const ra = rank(a);
  const rb = rank(b);
  if (ra === 4 || rb === 4) return ra - rb; // blanks last in both orders
  if (ra !== rb) return (ra - rb) * order;
  if (ra === 3) return 0;
  return compareScalars(a, b) * order;
}

function sort(args: Value[], ctx: EvalContext): Value {
  const a = toArray(args[0]!, ctx);
  const index = optional(args, 1, 1, (v) => int(v, ctx));
  if (index instanceof ExcelError) return index;
  const order = optional(args, 2, 1, (v) => int(v, ctx));
  if (order instanceof ExcelError) return order;
  const byCol = optional(args, 3, false, (v) => toBool(toScalar(v, ctx)));
  if (byCol instanceof ExcelError) return byCol;
  if (order !== 1 && order !== -1) return err('VALUE');
  const m = byCol ? transpose(a.rows) : a.rows.map((r) => r.slice());
  if (index < 1 || index > (m[0]?.length ?? 0)) return err('VALUE');
  const sorted = m
    .map((r, i) => ({ r, i }))
    .sort((x, y) => sortKey(x.r[index - 1]!, y.r[index - 1]!, order) || x.i - y.i);
  const rows = sorted.map((x) => x.r);
  return makeArray(byCol ? transpose(rows) : rows);
}

function sortby(args: Value[], ctx: EvalContext): Value {
  const a = toArray(args[0]!, ctx);
  const d = dims(a);
  const keys: { values: Scalar[]; order: number }[] = [];
  let byCol: boolean | undefined;
  for (let i = 1; i < args.length; i += 2) {
    const k = toArray(args[i]!, ctx);
    const dk = dims(k);
    const order = optional(args, i + 1, 1, (v) => int(v, ctx));
    if (order instanceof ExcelError) return order;
    if (order !== 1 && order !== -1) return err('VALUE');
    let thisByCol: boolean;
    if (dk.cols === 1 && dk.rows === d.rows) thisByCol = false;
    else if (dk.rows === 1 && dk.cols === d.cols) thisByCol = true;
    else return err('VALUE');
    if (byCol !== undefined && byCol !== thisByCol) return err('VALUE');
    byCol = thisByCol;
    keys.push({ values: k.rows.flat(), order });
  }
  const m = byCol ? transpose(a.rows) : a.rows.map((r) => r.slice());
  const idx = m.map((_, i) => i);
  idx.sort((x, y) => {
    for (const k of keys) {
      const c = sortKey(k.values[x]!, k.values[y]!, k.order);
      if (c !== 0) return c;
    }
    return x - y;
  });
  const rows = idx.map((i) => m[i]!);
  return makeArray(byCol ? transpose(rows) : rows);
}

function unique(args: Value[], ctx: EvalContext): Value {
  const a = toArray(args[0]!, ctx);
  const byCol = optional(args, 1, false, (v) => toBool(toScalar(v, ctx)));
  if (byCol instanceof ExcelError) return byCol;
  const once = optional(args, 2, false, (v) => toBool(toScalar(v, ctx)));
  if (once instanceof ExcelError) return once;
  const m = byCol ? transpose(a.rows) : a.rows;
  const same = (x: Scalar[], y: Scalar[]) => x.every((v, k) => lookupEquals(v, y[k]!));
  const groups: { row: Scalar[]; count: number }[] = [];
  for (const r of m) {
    const g = groups.find((x) => same(x.row, r));
    if (g) g.count++;
    else groups.push({ row: r, count: 1 });
  }
  const rows = groups.filter((g) => !once || g.count === 1).map((g) => g.row);
  if (rows.length === 0) return err('CALC');
  return makeArray(byCol ? transpose(rows) : rows);
}

function sequence(args: Value[], ctx: EvalContext): Value {
  const rows = int(args[0]!, ctx);
  if (rows instanceof ExcelError) return rows;
  const cols = optional(args, 1, 1, (v) => int(v, ctx));
  if (cols instanceof ExcelError) return cols;
  const start = optional(args, 2, 1, (v) => num(v, ctx));
  if (start instanceof ExcelError) return start;
  const step = optional(args, 3, 1, (v) => num(v, ctx));
  if (step instanceof ExcelError) return step;
  if (rows < 0 || cols < 0) return err('VALUE');
  // Larger than a sheet: refused before allocating (UNVERIFIED: exact Excel error)
  if (rows > MAX_ROWS || cols > MAX_COLS) return err('NUM');
  if (rows === 0 || cols === 0) return err('CALC');
  const out: Scalar[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: Scalar[] = [];
    for (let c = 0; c < cols; c++) row.push(start + (r * cols + c) * step);
    out.push(row);
  }
  return makeArray(out);
}

function transpose(rows: Scalar[][]): Scalar[][] {
  const out: Scalar[][] = [];
  const cols = rows[0]?.length ?? 0;
  for (let c = 0; c < cols; c++) out.push(rows.map((r) => r[c]!));
  return out;
}

export const DYNAMIC: FunctionDef[] = [
  { name: 'FILTER', minArgs: 2, maxArgs: 3, impl: filter },
  { name: 'SORT', minArgs: 1, maxArgs: 4, impl: sort },
  { name: 'SORTBY', minArgs: 2, maxArgs: 253, impl: sortby },
  { name: 'UNIQUE', minArgs: 1, maxArgs: 3, impl: unique },
  { name: 'SEQUENCE', minArgs: 1, maxArgs: 4, impl: sequence },
];
