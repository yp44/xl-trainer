/** A1-style addresses. Rows and columns are 0-based internally. */
import { MAX_COLS, MAX_ROWS } from './values';

export interface CellAddress {
  row: number;
  col: number;
}

export function colToLetters(col: number): string {
  let n = col + 1;
  let s = '';
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export function lettersToCol(letters: string): number {
  let n = 0;
  for (const ch of letters.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export const isValidCell = (row: number, col: number): boolean =>
  row >= 0 && row < MAX_ROWS && col >= 0 && col < MAX_COLS;

export function formatAddress(a: CellAddress): string {
  return `${colToLetters(a.col)}${a.row + 1}`;
}

/** Parses "B12" (no $, no sheet). Returns undefined when invalid. */
export function parseAddress(text: string): CellAddress | undefined {
  const m = /^\$?([A-Za-z]{1,3})\$?(\d{1,7})$/.exec(text.trim());
  if (!m) return undefined;
  const col = lettersToCol(m[1]!);
  const row = Number(m[2]) - 1;
  return isValidCell(row, col) ? { row, col } : undefined;
}

export interface Area {
  top: number;
  left: number;
  bottom: number;
  right: number;
}

/** Parses "A1:B3" or "A1". */
export function parseArea(text: string): Area | undefined {
  const [a, b] = text.split(':');
  const p = parseAddress(a ?? '');
  const q = b === undefined ? p : parseAddress(b);
  if (!p || !q) return undefined;
  return {
    top: Math.min(p.row, q.row),
    left: Math.min(p.col, q.col),
    bottom: Math.max(p.row, q.row),
    right: Math.max(p.col, q.col),
  };
}

export function formatArea(a: Area): string {
  const tl = formatAddress({ row: a.top, col: a.left });
  if (a.top === a.bottom && a.left === a.right) return tl;
  return `${tl}:${formatAddress({ row: a.bottom, col: a.right })}`;
}

/**
 * Quotes a sheet name when needed: 'Ventes 2026', '2026', 'A1'. Accented letters do not need
 * quotes (=Février!B6).
 */
export function quoteSheet(name: string): string {
  const plain =
    /^[A-Za-z_À-ÖØ-öø-ɏ][A-Za-z0-9_.À-ÖØ-öø-ɏ]*$/.test(name) &&
    !/^[A-Za-z]{1,3}\d+$/.test(name) &&
    !/^(R|C|R\d+|C\d+|R\d*C\d*)$/i.test(name);
  return plain ? name : `'${name.replace(/'/g, "''")}'`;
}
