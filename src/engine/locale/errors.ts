import type { ErrorCode } from '../values';
import type { Locale } from './locale';

/**
 * Error names. French names from Excel FR; #PROPAGATION! confirmed on Microsoft's French page
 * "Formules de tableau dynamiques et comportement de tableau propagé".
 * #CALC! and #NUL! in French: UNVERIFIED #3.
 */
export const ERROR_NAMES: Record<ErrorCode, { en: string; fr: string }> = {
  DIV0: { en: '#DIV/0!', fr: '#DIV/0!' },
  NA: { en: '#N/A', fr: '#N/A' },
  NAME: { en: '#NAME?', fr: '#NOM?' },
  VALUE: { en: '#VALUE!', fr: '#VALEUR!' },
  REF: { en: '#REF!', fr: '#REF!' },
  NUM: { en: '#NUM!', fr: '#NOMBRE!' },
  NULL: { en: '#NULL!', fr: '#NUL!' },
  SPILL: { en: '#SPILL!', fr: '#PROPAGATION!' },
  CALC: { en: '#CALC!', fr: '#CALC!' },
};

export const errorToText = (code: ErrorCode, locale: Locale): string => ERROR_NAMES[code][locale];

export function errorFromText(text: string, locale: Locale): ErrorCode | undefined {
  const t = text.toUpperCase();
  for (const [code, names] of Object.entries(ERROR_NAMES)) {
    if (names[locale] === t) return code as ErrorCode;
  }
  return undefined;
}

/** All error literals of a locale, longest first (for the tokenizer). */
export function errorLiterals(locale: Locale): { text: string; code: ErrorCode }[] {
  return Object.entries(ERROR_NAMES)
    .map(([code, n]) => ({ text: n[locale], code: code as ErrorCode }))
    .sort((a, b) => b.text.length - a.text.length);
}
