/**
 * Criteria of COUNTIF, SUMIF, AVERAGEIF and their -IFS versions, MAXIFS, MINIFS.
 * Sources: Microsoft support pages for COUNTIF and SUMIFS. Rules in docs/FONCTIONS.md §6.
 */
import { CONVENTIONS, type Locale } from './locale/locale';
import { errorFromText } from './locale/errors';
import { ExcelError, isEmpty, type Scalar } from './values';
import { parseNumericText } from './textNumber';
import { compareText, hasWildcards, textEquals, wildcardToRegExp } from './compare';

export type Matcher = (cell: Scalar) => boolean;

type Op = '=' | '<>' | '<' | '>' | '<=' | '>=';

function cmp(op: Op, c: number): boolean {
  switch (op) {
    case '=':
      return c === 0;
    case '<>':
      return c !== 0;
    case '<':
      return c < 0;
    case '>':
      return c > 0;
    case '<=':
      return c <= 0;
    case '>=':
      return c >= 0;
  }
}

/** Number value of a cell for numeric criteria: numbers, and numeric text for equality (UNVERIFIED #18). */
export function makeMatcher(criterion: Scalar, locale: Locale, today: number): Matcher {
  // Non-text criterion: equality with that value
  if (typeof criterion === 'number') return numberMatcher('=', criterion, locale, today);
  if (typeof criterion === 'boolean') return (c) => c === criterion;
  if (criterion instanceof ExcelError) return (c) => c instanceof ExcelError && c.code === criterion.code;
  if (isEmpty(criterion)) {
    // An empty criterion cell behaves like the criterion "" … but Excel matches 0? Use "".
    return (c) => isEmpty(c) || c === '';
  }

  const text = criterion;
  const m = /^(<=|>=|<>|=|<|>)?([\s\S]*)$/.exec(text)!;
  const op = (m[1] ?? '=') as Op;
  const rest = m[2]!;
  const hasOp = m[1] !== undefined;

  if (rest === '') {
    if (!hasOp) return (c) => isEmpty(c) || c === ''; // "": blank cells and empty strings
    if (op === '=') return (c) => isEmpty(c); // "=": truly empty cells only (UNVERIFIED #16)
    if (op === '<>') return (c) => !isEmpty(c); // "<>": non-empty cells (UNVERIFIED #17)
    return () => false;
  }

  const conv = CONVENTIONS[locale];
  const upper = rest.toUpperCase();
  if (upper === conv.trueName || upper === conv.falseName) {
    const b = upper === conv.trueName;
    return (c) => typeof c === 'boolean' && cmp(op, Number(c) - Number(b));
  }
  const errCode = errorFromText(rest, locale);
  if (errCode) {
    return (c) => {
      const same = c instanceof ExcelError && c.code === errCode;
      return op === '<>' ? !same : op === '=' ? same : false;
    };
  }
  const num = parseNumericText(rest, locale, today);
  if (num) return numberMatcher(op, num.value, locale, today);

  // Text criterion
  if ((op === '=' || op === '<>') && hasWildcards(rest)) {
    const re = wildcardToRegExp(rest);
    return (c) => {
      const match = typeof c === 'string' && re.test(c);
      return op === '=' ? match : !match;
    };
  }
  if (op === '=') return (c) => typeof c === 'string' && textEquals(c, rest);
  if (op === '<>') return (c) => !(typeof c === 'string' && textEquals(c, rest));
  return (c) => typeof c === 'string' && cmp(op, compareText(c, rest));
}

function numberMatcher(op: Op, n: number, locale: Locale, today: number): Matcher {
  return (c) => {
    let v: number | undefined;
    if (typeof c === 'number') v = c;
    else if (typeof c === 'string' && (op === '=' || op === '<>')) {
      v = parseNumericText(c, locale, today)?.value;
    }
    if (v === undefined) return op === '<>';
    return cmp(op, v === n ? 0 : v < n ? -1 : 1);
  };
}

/** Criteria longer than 255 characters give #VALUE! (Microsoft, COUNTIF). */
export const criterionTooLong = (c: Scalar): boolean => typeof c === 'string' && c.length > 255;
