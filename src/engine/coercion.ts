/**
 * Type conversions (docs/FONCTIONS.md §5.1).
 * - arithmetic: numeric text is converted with the locale, booleans are 1/0, empty is 0;
 * - text: numbers use the General representation (15 digits), booleans VRAI/FAUX or TRUE/FALSE;
 * - comparisons never convert (see compare.ts).
 */
import { CONVENTIONS, type Locale } from './locale/locale';
import { ExcelError, err, isEmpty, type Scalar } from './values';
import { parseNumericText } from './textNumber';
import { formatEditValue } from './numberFormat';

export interface CoercionContext {
  locale: Locale;
  today: number;
}

export function toNumber(v: Scalar, ctx: CoercionContext): number | ExcelError {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v instanceof ExcelError) return v;
  if (isEmpty(v)) return 0;
  if (v === '') return err('VALUE');
  const p = parseNumericText(v, ctx.locale, ctx.today);
  return p ? p.value : err('VALUE');
}

export function toText(v: Scalar, ctx: CoercionContext): string | ExcelError {
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return formatEditValue(v, ctx.locale);
  if (typeof v === 'boolean') return v ? CONVENTIONS[ctx.locale].trueName : CONVENTIONS[ctx.locale].falseName;
  if (v instanceof ExcelError) return v;
  return '';
}

/** Condition of IF/AND…: numbers are TRUE when non-zero, text is #VALUE! (UNVERIFIED #12 for "TRUE"). */
export function toBool(v: Scalar): boolean | ExcelError {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (v instanceof ExcelError) return v;
  if (isEmpty(v)) return false;
  return err('VALUE');
}

/** Normalizes a numeric result: non-finite → #NUM!, -0 → 0. */
export function numResult(n: number): number | ExcelError {
  if (!Number.isFinite(n)) return err('NUM');
  return n === 0 ? 0 : n;
}
