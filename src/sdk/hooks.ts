/** SDK hooks and helpers (docs/MODULE_SDK.md §8). */
import { useCallback, useContext } from 'react';
import { translateFormula } from '../engine/formula';
import { errorToText } from '../engine/locale/errors';
import { localizeFunction } from '../engine/locale/functions';
import { CONVENTIONS, type Locale } from '../engine/locale/locale';
import { formatGeneral } from '../engine/numberFormat';
import type { ErrorCode } from '../engine/values';
import { FunctionLanguageContext } from './i18n';

/** Translated function name, usable outside React. */
export const fnName = (name: string, lang: Locale = 'fr'): string =>
  localizeFunction(name.toUpperCase(), lang);

export const boolName = (value: boolean, lang: Locale): string =>
  value ? CONVENTIONS[lang].trueName : CONVENTIONS[lang].falseName;

export const errName = (code: ErrorCode, lang: Locale): string => errorToText(code, lang);

export const numText = (n: number, lang: Locale): string => formatGeneral(n, lang);

/**
 * An ISO date ("2026-03-12") written the way the student types it: 12/03/2026 with French
 * functions, 3/12/2026 (US) with English functions, as the simulator reads input.
 */
export function dateText(iso: string, lang: Locale): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const [y, mo, d] = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
  const check = new Date(Date.UTC(y, mo - 1, d));
  // Before 1900, Excel does not recognise a date: it stores the text.
  if (
    !m ||
    y < 1900 ||
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== mo - 1 ||
    check.getUTCDate() !== d
  )
    throw new Error(`Date ISO invalide : ${iso}`);
  return lang === 'fr' ? `${m[3]}/${m[2]}/${y}` : `${mo}/${d}/${y}`;
}

/**
 * Canonical formula (or formula fragment such as `">100"`) in a language. Text that cannot be
 * parsed is returned unchanged rather than guessed.
 */
export function formatFormula(canonical: string, lang: Locale): string {
  if (lang === 'en') return canonical;
  const isFormula = canonical.startsWith('=');
  try {
    const out = translateFormula(isFormula ? canonical : `=${canonical}`, 'en', lang);
    return isFormula ? out : out.slice(1);
  } catch {
    return canonical;
  }
}

export const useFunctionLanguage = (): Locale => useContext(FunctionLanguageContext);

export function useFormatFormula(): (canonical: string) => string {
  const lang = useFunctionLanguage();
  return useCallback((f: string) => formatFormula(f, lang), [lang]);
}
