/**
 * Single source of truth for function names in French and English (docs/FONCTIONS.md §4).
 *
 * Names marked `verified: false` are known with good confidence but must still be checked in
 * Excel FR (docs/FONCTIONS.md §8.1). The AST always stores the English name.
 */
export type FunctionCategory =
  'math' | 'logical' | 'conditional' | 'lookup' | 'text' | 'date' | 'info' | 'dynamic';

export interface FunctionName {
  en: string;
  fr: string;
  category: FunctionCategory;
  verified: boolean;
}

const f = (en: string, fr: string, category: FunctionCategory, verified = true): FunctionName => ({
  en,
  fr,
  category,
  verified,
});

export const FUNCTIONS: readonly FunctionName[] = [
  // Math and statistics
  f('SUM', 'SOMME', 'math'),
  f('AVERAGE', 'MOYENNE', 'math'),
  f('COUNT', 'NB', 'math'),
  f('COUNTA', 'NBVAL', 'math'),
  f('COUNTBLANK', 'NB.VIDE', 'math', false),
  f('MIN', 'MIN', 'math'),
  f('MAX', 'MAX', 'math'),
  f('LARGE', 'GRANDE.VALEUR', 'math', false),
  f('SMALL', 'PETITE.VALEUR', 'math', false),
  f('ROUND', 'ARRONDI', 'math'),
  f('ROUNDUP', 'ARRONDI.SUP', 'math'),
  f('ROUNDDOWN', 'ARRONDI.INF', 'math'),
  f('INT', 'ENT', 'math', false),
  f('MROUND', 'ARRONDI.AU.MULTIPLE', 'math', false),
  f('ABS', 'ABS', 'math'),
  f('MOD', 'MOD', 'math'),
  f('PRODUCT', 'PRODUIT', 'math', false),
  f('SUMPRODUCT', 'SOMMEPROD', 'math'),
  // Logical
  f('IF', 'SI', 'logical'),
  f('AND', 'ET', 'logical'),
  f('OR', 'OU', 'logical'),
  f('NOT', 'NON', 'logical'),
  f('XOR', 'OUX', 'logical', false),
  f('IFERROR', 'SIERREUR', 'logical'),
  f('IFNA', 'SI.NON.DISP', 'logical', false),
  f('IFS', 'SI.CONDITIONS', 'logical'),
  f('SWITCH', 'SI.MULTIPLE', 'logical', false),
  f('TRUE', 'VRAI', 'logical'),
  f('FALSE', 'FAUX', 'logical'),
  // Conditional aggregation
  f('COUNTIF', 'NB.SI', 'conditional'),
  f('COUNTIFS', 'NB.SI.ENS', 'conditional'),
  f('SUMIF', 'SOMME.SI', 'conditional'),
  f('SUMIFS', 'SOMME.SI.ENS', 'conditional'),
  f('AVERAGEIF', 'MOYENNE.SI', 'conditional'),
  f('AVERAGEIFS', 'MOYENNE.SI.ENS', 'conditional'),
  f('MAXIFS', 'MAX.SI.ENS', 'conditional', false),
  f('MINIFS', 'MIN.SI.ENS', 'conditional', false),
  // Lookup and reference
  f('VLOOKUP', 'RECHERCHEV', 'lookup'),
  f('HLOOKUP', 'RECHERCHEH', 'lookup'),
  f('XLOOKUP', 'RECHERCHEX', 'lookup'),
  f('MATCH', 'EQUIV', 'lookup'),
  f('XMATCH', 'EQUIVX', 'lookup', false),
  f('INDEX', 'INDEX', 'lookup'),
  f('CHOOSE', 'CHOISIR', 'lookup', false),
  f('ROWS', 'LIGNES', 'lookup', false),
  f('COLUMNS', 'COLONNES', 'lookup', false),
  // Dynamic arrays
  f('FILTER', 'FILTRE', 'dynamic'),
  f('SORT', 'TRIER', 'dynamic', false),
  f('SORTBY', 'TRIERPAR', 'dynamic', false),
  f('UNIQUE', 'UNIQUE', 'dynamic', false),
  f('SEQUENCE', 'SEQUENCE', 'dynamic', false),
  // Text
  f('CONCAT', 'CONCAT', 'text', false),
  f('CONCATENATE', 'CONCATENER', 'text'),
  f('TEXTJOIN', 'JOINDRE.TEXTE', 'text', false),
  f('LEFT', 'GAUCHE', 'text'),
  f('RIGHT', 'DROITE', 'text'),
  f('MID', 'STXT', 'text'),
  f('LEN', 'NBCAR', 'text'),
  f('TRIM', 'SUPPRESPACE', 'text'),
  f('UPPER', 'MAJUSCULE', 'text'),
  f('LOWER', 'MINUSCULE', 'text'),
  f('PROPER', 'NOMPROPRE', 'text'),
  f('FIND', 'TROUVE', 'text'),
  f('SEARCH', 'CHERCHE', 'text', false),
  f('SUBSTITUTE', 'SUBSTITUE', 'text'),
  f('REPLACE', 'REMPLACER', 'text', false),
  f('TEXT', 'TEXTE', 'text'),
  f('VALUE', 'CNUM', 'text', false),
  // Dates and times
  f('TODAY', 'AUJOURDHUI', 'date'),
  f('NOW', 'MAINTENANT', 'date'),
  f('DATE', 'DATE', 'date'),
  f('YEAR', 'ANNEE', 'date'),
  f('MONTH', 'MOIS', 'date'),
  f('DAY', 'JOUR', 'date'),
  f('WEEKDAY', 'JOURSEM', 'date'),
  f('TIME', 'TEMPS', 'date', false),
  f('HOUR', 'HEURE', 'date'),
  f('MINUTE', 'MINUTE', 'date'),
  f('SECOND', 'SECONDE', 'date'),
  f('DATEDIF', 'DATEDIF', 'date'),
  f('NETWORKDAYS', 'NB.JOURS.OUVRES', 'date'),
  f('NETWORKDAYS.INTL', 'NB.JOURS.OUVRES.INTL', 'date', false),
  f('WORKDAY', 'SERIE.JOUR.OUVRE', 'date', false),
  f('EDATE', 'MOIS.DECALER', 'date', false),
  f('EOMONTH', 'FIN.MOIS', 'date'),
  f('DAYS', 'JOURS', 'date', false),
  // Information
  f('ISBLANK', 'ESTVIDE', 'info'),
  f('ISNUMBER', 'ESTNUM', 'info'),
  f('ISTEXT', 'ESTTEXTE', 'info'),
  f('ISERROR', 'ESTERREUR', 'info'),
  f('ISNA', 'ESTNA', 'info'),
  f('NA', 'NA', 'info'),
];

/**
 * Real Excel functions that the simulator does not implement. Typing one shows
 * "not available in the simulator" instead of #NAME? (which would be wrong).
 */
export const UNSUPPORTED_FUNCTIONS: readonly { en: string; fr: string }[] = [
  { en: 'OFFSET', fr: 'DECALER' },
  { en: 'INDIRECT', fr: 'INDIRECT' },
  { en: 'LOOKUP', fr: 'RECHERCHE' },
  { en: 'SUBTOTAL', fr: 'SOUS.TOTAL' },
  { en: 'AGGREGATE', fr: 'AGREGAT' },
  { en: 'MEDIAN', fr: 'MEDIANE' },
  { en: 'MODE', fr: 'MODE' },
  { en: 'RANK', fr: 'RANG' },
  { en: 'RANK.EQ', fr: 'EQUATION.RANG' },
  { en: 'STDEV', fr: 'ECARTYPE' },
  { en: 'POWER', fr: 'PUISSANCE' },
  { en: 'SQRT', fr: 'RACINE' },
  { en: 'RAND', fr: 'ALEA' },
  { en: 'RANDBETWEEN', fr: 'ALEA.ENTRE.BORNES' },
  { en: 'CEILING', fr: 'PLAFOND' },
  { en: 'FLOOR', fr: 'PLANCHER' },
  { en: 'TRUNC', fr: 'TRONQUE' },
  { en: 'LET', fr: 'LET' },
  { en: 'LAMBDA', fr: 'LAMBDA' },
  { en: 'TEXTSPLIT', fr: 'FRACTIONNER.TEXTE' },
  { en: 'TEXTBEFORE', fr: 'TEXTE.AVANT' },
  { en: 'TEXTAFTER', fr: 'TEXTE.APRES' },
  { en: 'EXACT', fr: 'EXACT' },
  { en: 'REPT', fr: 'REPT' },
  { en: 'WEEKNUM', fr: 'NO.SEMAINE' },
  { en: 'ISOWEEKNUM', fr: 'NO.SEMAINE.ISO' },
  { en: 'WORKDAY.INTL', fr: 'SERIE.JOUR.OUVRE.INTL' },
  { en: 'YEARFRAC', fr: 'FRACTION.ANNEE' },
  { en: 'DATEVALUE', fr: 'DATEVAL' },
  { en: 'TIMEVALUE', fr: 'TEMPSVAL' },
  { en: 'PMT', fr: 'VPM' },
  { en: 'HYPERLINK', fr: 'LIEN_HYPERTEXTE' },
  { en: 'CELL', fr: 'CELLULE' },
  { en: 'ROW', fr: 'LIGNE' },
  { en: 'COLUMN', fr: 'COLONNE' },
  { en: 'TRANSPOSE', fr: 'TRANSPOSE' },
  { en: 'ISLOGICAL', fr: 'ESTLOGIQUE' },
  { en: 'ISERR', fr: 'ESTERR' },
  { en: 'N', fr: 'N' },
  { en: 'T', fr: 'T' },
];

const byEn = new Map(FUNCTIONS.map((x) => [x.en, x]));
const byFr = new Map(FUNCTIONS.map((x) => [x.fr, x]));
const unsupportedByEn = new Map(UNSUPPORTED_FUNCTIONS.map((x) => [x.en, x]));
const unsupportedByFr = new Map(UNSUPPORTED_FUNCTIONS.map((x) => [x.fr, x]));

export const enToFr = (en: string): string | undefined => byEn.get(en.toUpperCase())?.fr;
export const frToEn = (fr: string): string | undefined => byFr.get(fr.toUpperCase())?.en;

/** Localized name of a canonical function (unknown names are returned unchanged). */
export function localizeFunction(en: string, locale: 'fr' | 'en'): string {
  if (locale === 'en') return en;
  return enToFr(en) ?? unsupportedByEn.get(en)?.fr ?? en;
}

/** Looks a typed name up in a locale. */
export function lookupFunction(
  typed: string,
  locale: 'fr' | 'en',
): { status: 'supported'; en: string } | { status: 'unsupported'; en: string } | { status: 'unknown' } {
  const t = typed.toUpperCase();
  const supported = locale === 'en' ? byEn.get(t) : byFr.get(t);
  if (supported) return { status: 'supported', en: supported.en };
  const unsupported = locale === 'en' ? unsupportedByEn.get(t) : unsupportedByFr.get(t);
  if (unsupported) return { status: 'unsupported', en: unsupported.en };
  return { status: 'unknown' };
}
