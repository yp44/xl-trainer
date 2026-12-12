/**
 * Reference adjustment when rows or columns are inserted or deleted (docs/FONCTIONS.md §7.6).
 *
 * Unlike a copy, the $ signs play no part: every reference to a cell that moves follows it.
 * - Insertion before position `at`: a coordinate >= at moves by `count`. A range whose first
 *   row is above the insertion and last row at or below it grows.
 * - Deletion of [at, at+count-1]: a reference to a deleted cell becomes #REF!, a range shrinks,
 *   and a range made only of deleted rows becomes #REF!.
 */
import type { Area } from '../engine/address';
import type { RefPart, Token } from '../engine/tokens';
import { MAX_COLS, MAX_ROWS } from '../engine/values';

export interface StructureOp {
  kind: 'insert' | 'delete';
  axis: 'row' | 'col';
  at: number;
  count: number;
}

export type StructureResult = { ok: true; tokens: Token[] } | { ok: false; message: string };

export const STRUCT_OFF_SHEET = 'Impossible : des cellules non vides sortiraient de la feuille.';
export const STRUCT_REF_OFF_SHEET =
  "Des références sortiraient de la feuille : ce cas n'est pas disponible dans le simulateur.";

const max = (op: StructureOp): number => (op.axis === 'row' ? MAX_ROWS : MAX_COLS);

/** New position of a single coordinate; null when deleted, Infinity when pushed off the sheet. */
export function adjustCoord(p: number, op: StructureOp): number | null {
  if (op.kind === 'insert') {
    if (p < op.at) return p;
    const q = p + op.count;
    return q >= max(op) ? Infinity : q;
  }
  const end = op.at + op.count - 1;
  if (p < op.at) return p;
  if (p > end) return p - op.count;
  return null;
}

/** New span [lo, hi] of a range; null when every row (or column) of it is deleted. */
export function adjustSpan(lo: number, hi: number, op: StructureOp): [number, number] | null {
  if (op.kind === 'insert') {
    const a = adjustCoord(lo, op)!;
    const b = adjustCoord(hi, op)!;
    return [a, b];
  }
  const end = op.at + op.count - 1;
  if (lo >= op.at && hi <= end) return null;
  const a = lo < op.at ? lo : lo > end ? lo - op.count : op.at;
  const b = hi < op.at ? hi : hi > end ? hi - op.count : op.at - 1;
  return [a, b];
}

/** Area after the operation; null when deleted entirely, undefined when pushed off the sheet. */
export function adjustArea(a: Area, op: StructureOp): Area | null | undefined {
  const [lo, hi] = op.axis === 'row' ? [a.top, a.bottom] : [a.left, a.right];
  const s = adjustSpan(lo, hi, op);
  if (!s) return null;
  if (!Number.isFinite(s[0]) || !Number.isFinite(s[1])) return undefined;
  return op.axis === 'row' ? { ...a, top: s[0], bottom: s[1] } : { ...a, left: s[0], right: s[1] };
}

/** #REF! keeps the sheet name of the reference it replaces: =Feuil2!#REF! (Excel). */
const refError = (sheet: string | undefined): Token =>
  sheet === undefined ? { t: 'err', code: 'REF' } : { t: 'err', code: 'REF', sheet };

const isOp = (t: Token | undefined, v: string): boolean => t?.t === 'op' && t.v === v;
type RefToken = Extract<Token, { t: 'ref' }>;
type CellRef = RefToken & { ref: { kind: 'cell' } };
const isCell = (t: Token | undefined): t is CellRef => t?.t === 'ref' && t.ref.kind === 'cell';

function skipWs(tokens: Token[], i: number): number {
  while (tokens[i]?.t === 'ws') i++;
  return i;
}

const coordOf = (r: RefPart & { kind: 'cell' }, op: StructureOp): number =>
  op.axis === 'row' ? r.row : r.col;
const withCoord = (t: CellRef, v: number, op: StructureOp): CellRef => ({
  ...t,
  ref: op.axis === 'row' ? { ...t.ref, row: v } : { ...t.ref, col: v },
});

/**
 * Tokens of a formula after the operation. `onSheet(name)` tells whether a reference (its sheet
 * name, undefined when unqualified) points to the sheet being changed. Returns the same array
 * when nothing changed.
 */
export function adjustTokens(
  tokens: Token[],
  onSheet: (name: string | undefined) => boolean,
  op: StructureOp,
): StructureResult {
  const out: Token[] = [];
  let changed = false;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (t.t !== 'ref') {
      out.push(t);
      continue;
    }
    // A1:B2 is two cell tokens around ':'; the sheet is carried by the first one only.
    const colon = skipWs(tokens, i + 1);
    const endIdx = skipWs(tokens, colon + 1);
    const end = tokens[endIdx];
    const isRange = isCell(t) && isOp(tokens[colon], ':') && isCell(end);
    if (!onSheet(t.sheet)) {
      if (isRange) {
        out.push(...tokens.slice(i, endIdx + 1));
        i = endIdx;
      } else out.push(t);
      continue;
    }
    if (isRange) {
      const a = coordOf(t.ref, op);
      const b = coordOf(end.ref, op);
      const s = adjustSpan(Math.min(a, b), Math.max(a, b), op);
      if (!s) {
        out.push(refError(t.sheet));
        changed = true;
      } else {
        if (!Number.isFinite(s[0]) || !Number.isFinite(s[1]))
          return { ok: false, message: STRUCT_REF_OFF_SHEET };
        const [na, nb] = a <= b ? s : [s[1], s[0]];
        if (na !== a || nb !== b) changed = true;
        out.push(withCoord(t, na, op), ...tokens.slice(i + 1, endIdx), withCoord(end, nb, op));
      }
      i = endIdx;
      continue;
    }
    const r = t.ref;
    if (r.kind === 'cell') {
      const v = adjustCoord(coordOf(r, op), op);
      if (v === null) {
        out.push(refError(t.sheet));
        changed = true;
        // A1# whose anchor is deleted: the spill operator goes with it
        if (isOp(tokens[i + 1], '#')) i++;
        continue;
      }
      if (!Number.isFinite(v)) return { ok: false, message: STRUCT_REF_OFF_SHEET };
      if (v !== coordOf(r, op)) changed = true;
      out.push(withCoord(t as CellRef, v, op));
      continue;
    }
    // Whole columns (A:C) only move with columns, whole rows (2:5) with rows.
    if ((r.kind === 'cols') !== (op.axis === 'col')) {
      out.push(t);
      continue;
    }
    const [lo, hi] = r.kind === 'cols' ? [r.c1, r.c2] : [r.r1, r.r2];
    const s = adjustSpan(lo, hi, op);
    if (!s) {
      out.push(refError(t.sheet));
      changed = true;
      continue;
    }
    if (!Number.isFinite(s[0]) || !Number.isFinite(s[1])) return { ok: false, message: STRUCT_REF_OFF_SHEET };
    if (s[0] !== lo || s[1] !== hi) changed = true;
    out.push({
      ...t,
      ref: r.kind === 'cols' ? { ...r, c1: s[0], c2: s[1] } : { ...r, r1: s[0], r2: s[1] },
    });
  }
  return { ok: true, tokens: changed ? out : tokens };
}

/** Tokens after renaming a sheet; the same array when no reference names it. */
export function renameSheetTokens(tokens: Token[], isOld: (name: string) => boolean, next: string): Token[] {
  let changed = false;
  const out = tokens.map((t) => {
    if ((t.t === 'ref' || t.t === 'err') && t.sheet !== undefined && isOld(t.sheet)) {
      changed = true;
      return { ...t, sheet: next };
    }
    return t;
  });
  return changed ? out : tokens;
}
