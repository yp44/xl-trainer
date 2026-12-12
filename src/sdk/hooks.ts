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
