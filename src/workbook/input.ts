/**
 * Interpretation of what the student types in a cell (docs/FONCTIONS.md §7.3):
 * formula, number (with an automatic format), date, time, boolean or text.
 */
import { CONVENTIONS, type Locale } from '../engine/locale/locale';
import { parseNumericText } from '../engine/textNumber';
import type { PresetFormat } from '../engine/numberFormat';
import { errorFromText } from '../engine/locale/errors';
import { ExcelError, type ErrorCode } from '../engine/values';

export type ParsedInput =
  | { kind: 'empty' }
  | { kind: 'formula'; text: string }
  | { kind: 'constant'; value: number | string | boolean | ExcelError; format?: PresetFormat };

/** Error values that can be typed in a cell (#SPILL! and #CALC! are only produced by formulas). */
const TYPED_ERRORS: ErrorCode[] = ['DIV0', 'NA', 'NAME', 'VALUE', 'REF', 'NUM', 'NULL'];

export function parseInput(raw: string, locale: Locale, today: number): ParsedInput {
  if (raw === '') return { kind: 'empty' };
  if (raw.startsWith('=')) return { kind: 'formula', text: raw };
  // A leading apostrophe forces text and is not part of the value
  if (raw.startsWith("'")) return { kind: 'constant', value: raw.slice(1) };
  const conv = CONVENTIONS[locale];
  const upper = raw.trim().toUpperCase();
  if (upper === conv.trueName) return { kind: 'constant', value: true };
  if (upper === conv.falseName) return { kind: 'constant', value: false };
  const code = errorFromText(raw.trim(), locale);
  if (code && TYPED_ERRORS.includes(code)) return { kind: 'constant', value: new ExcelError(code) };
  const n = parseNumericText(raw, locale, today);
  if (n)
    return n.format
      ? { kind: 'constant', value: n.value, format: n.format }
      : { kind: 'constant', value: n.value };
  // "+A1" or "-A1" is turned into a formula (UNVERIFIED #38)
  if ((raw[0] === '+' || raw[0] === '-') && raw.length > 1) return { kind: 'formula', text: `=${raw}` };
  return { kind: 'constant', value: raw };
}
