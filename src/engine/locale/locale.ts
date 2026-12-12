/** Function language. It drives formula syntax, number display and text conversions. */
export type Locale = 'fr' | 'en';

export interface LocaleConventions {
  argSeparator: string;
  decimalSeparator: string;
  /** Thousands separator used in displayed numbers. */
  groupSeparator: string;
  trueName: string;
  falseName: string;
}

/**
 * French thousands separator: Windows 10+ French regional settings use U+202F (narrow no-break
 * space). UNVERIFIED #4 in docs/FONCTIONS.md.
 */
export const NNBSP = ' ';

export const CONVENTIONS: Record<Locale, LocaleConventions> = {
  en: { argSeparator: ',', decimalSeparator: '.', groupSeparator: ',', trueName: 'TRUE', falseName: 'FALSE' },
  fr: {
    argSeparator: ';',
    decimalSeparator: ',',
    groupSeparator: NNBSP,
    trueName: 'VRAI',
    falseName: 'FAUX',
  },
};

export const otherLocale = (l: Locale): Locale => (l === 'fr' ? 'en' : 'fr');
