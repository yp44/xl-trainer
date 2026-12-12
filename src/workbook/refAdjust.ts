/**
 * Reference adjustment when a formula is copied: relative parts move by the copy offset, parts
 * marked with $ stay. A reference pushed off the sheet becomes #REF! (Excel behaviour).
 */
import type { RefPart, Token } from '../engine/tokens';
import { MAX_COLS, MAX_ROWS } from '../engine/values';

function shiftRef(ref: RefPart, dr: number, dc: number): RefPart | null {
  switch (ref.kind) {
    case 'cell': {
      const row = ref.rowAbs ? ref.row : ref.row + dr;
      const col = ref.colAbs ? ref.col : ref.col + dc;
      if (row < 0 || row >= MAX_ROWS || col < 0 || col >= MAX_COLS) return null;
      return { ...ref, row, col };
    }
    case 'cols': {
      const c1 = ref.abs1 ? ref.c1 : ref.c1 + dc;
      const c2 = ref.abs2 ? ref.c2 : ref.c2 + dc;
      if (c1 < 0 || c2 < 0 || c1 >= MAX_COLS || c2 >= MAX_COLS) return null;
      // When the ends cross, Excel reorders them and each $ follows its column
      return c1 <= c2 ? { ...ref, c1, c2 } : { kind: 'cols', c1: c2, c2: c1, abs1: ref.abs2, abs2: ref.abs1 };
    }
    case 'rows': {
      const r1 = ref.abs1 ? ref.r1 : ref.r1 + dr;
      const r2 = ref.abs2 ? ref.r2 : ref.r2 + dr;
      if (r1 < 0 || r2 < 0 || r1 >= MAX_ROWS || r2 >= MAX_ROWS) return null;
      return r1 <= r2 ? { ...ref, r1, r2 } : { kind: 'rows', r1: r2, r2: r1, abs1: ref.abs2, abs2: ref.abs1 };
    }
  }
}

export function shiftTokens(tokens: Token[], dr: number, dc: number): Token[] {
  const out: Token[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (t.t !== 'ref') {
      out.push(t.t === 'str' ? { ...t } : t);
      continue;
    }
    const shifted = shiftRef(t.ref, dr, dc);
    // A1:B2 is two cell tokens around ':'; if either end is invalid, the whole range is #REF!
    const isRangeStart =
      tokens[i + 1]?.t === 'op' && (tokens[i + 1] as { v: string }).v === ':' && tokens[i + 2]?.t === 'ref';
    if (isRangeStart) {
      const end = tokens[i + 2] as Extract<Token, { t: 'ref' }>;
      const shiftedEnd = shiftRef(end.ref, dr, dc);
      if (!shifted || !shiftedEnd) {
        out.push({ t: 'err', code: 'REF' });
      } else {
        out.push({ ...t, ref: shifted }, tokens[i + 1]!, { ...end, ref: shiftedEnd });
      }
      i += 2;
      continue;
    }
    out.push(shifted ? { ...t, ref: shifted } : { t: 'err', code: 'REF' });
  }
  return out;
}
