/** Function language context (FR/EN). Content components read it and re-render on change. */
import { createContext, type ReactNode } from 'react';
import type { Locale } from '../engine/locale/locale';

export type FunctionLanguage = Locale;

export const FunctionLanguageContext = createContext<FunctionLanguage>('fr');

export function FunctionLanguageProvider({
  language,
  children,
}: {
  language: FunctionLanguage;
  children: ReactNode;
}) {
  return <FunctionLanguageContext.Provider value={language}>{children}</FunctionLanguageContext.Provider>;
}
