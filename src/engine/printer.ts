/** Canonical tokens → formula text in a locale. */
import { CONVENTIONS, type Locale } from './locale/locale';
import { errorToText } from './locale/errors';
import { localizeFunction } from './locale/functions';
import { enToFrFormatCode } from './locale/formatCodes';
import { colToLetters, quoteSheet } from './address';
import type { RefPart, Token } from './tokens';
import { toExcelExponential } from './numbers';

/** Number constant as Excel writes it in a formula. */
export function formulaNumber(n: number, locale: Locale): string {
  let s = String(n);
  if (s.includes('e')) s = toExcelExponential(n, 14);
  return s.replace('.', CONVENTIONS[locale].decimalSeparator);
}

export function refText(ref: RefPart): string {
  const d = (abs: boolean) => (abs ? '$' : '');
  switch (ref.kind) {
    case 'cell':
      return `${d(ref.colAbs)}${colToLetters(ref.col)}${d(ref.rowAbs)}${ref.row + 1}`;
    case 'cols':
      return `${d(ref.abs1)}${colToLetters(ref.c1)}:${d(ref.abs2)}${colToLetters(ref.c2)}`;
    case 'rows':
      return `${d(ref.abs1)}${ref.r1 + 1}:${d(ref.abs2)}${ref.r2 + 1}`;
  }
}

export function tokenText(t: Token, locale: Locale): string {
  const conv = CONVENTIONS[locale];
  switch (t.t) {
    case 'num':
      return formulaNumber(t.v, locale);
    case 'str': {
      const v = t.fmt && locale === 'fr' ? enToFrFormatCode(t.v) : t.v;
      return `"${v.replace(/"/g, '""')}"`;
    }
    case 'bool':
      return t.v ? conv.trueName : conv.falseName;
    case 'err':
      return (t.sheet !== undefined ? `${quoteSheet(t.sheet)}!` : '') + errorToText(t.code, locale);
    case 'func':
      return localizeFunction(t.name, locale);
    case 'ref':
      return (t.sheet !== undefined ? `${quoteSheet(t.sheet)}!` : '') + refText(t.ref);
    case 'name':
      return t.v;
    case 'sref':
      return structuredText(t.table, t.col, t.row);
    case 'op':
      return t.v;
    case 'open':
      return '(';
    case 'close':
      return ')';
    case 'sep':
      return conv.argSeparator;
    case 'ws':
      return t.v;
  }
}

/** Characters that need the column in its own brackets after @ (Excel writes [@[Prix HT]]). */
const NEEDS_BRACKETS = /[^A-Za-z0-9_À-ÖØ-öø-ɏ]/;

/** Tableau1[Montant], [@Montant], [@[Prix HT]] as Excel writes them. */
export function structuredText(table: string | undefined, col: string, row: boolean): string {
  const inner = row ? `@${NEEDS_BRACKETS.test(col) ? `[${col}]` : col}` : col;
  return `${table ?? ''}[${inner}]`;
}

export function printTokens(tokens: Token[], locale: Locale): string {
  return tokens.map((t) => tokenText(t, locale)).join('');
}
