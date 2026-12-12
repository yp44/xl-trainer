/**
 * Comparisons (docs/FONCTIONS.md §5.1). No conversion between text and numbers:
 * numbers < text < FALSE < TRUE. Text is compared without case, but accents matter.
 * An empty cell compares as 0, "" or FALSE depending on the other operand.
 */
import { isEmpty, type Scalar } from './values';

const collator = new Intl.Collator('fr', { sensitivity: 'accent' });

const rank = (v: Scalar): number => (typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2);

/** Returns <0, 0 or >0. Errors must be handled by the caller. */
export function compareScalars(a: Scalar, b: Scalar): number {
  if (isEmpty(a) && isEmpty(b)) return 0;
  if (isEmpty(a)) a = emptyLike(b);
  if (isEmpty(b)) b = emptyLike(a);
  const ra = rank(a);
  const rb = rank(b);
  if (ra !== rb) return ra - rb;
  if (typeof a === 'number' && typeof b === 'number') {
    // Numbers are compared on 15 significant digits (UNVERIFIED #20: =0.1+0.2=0.3 is TRUE)
    const x = a === 0 ? 0 : Number(a.toPrecision(15));
    const y = b === 0 ? 0 : Number(b.toPrecision(15));
    return x === y ? 0 : x < y ? -1 : 1;
  }
  if (typeof a === 'string' && typeof b === 'string') return compareText(a, b);
  return Number(a) - Number(b);
}

function emptyLike(other: Scalar): Scalar {
  if (typeof other === 'string') return '';
  if (typeof other === 'boolean') return false;
  return 0;
}

export const compareText = (a: string, b: string): number => collator.compare(a, b);
export const textEquals = (a: string, b: string): boolean => collator.compare(a, b) === 0;

/** Equality used by lookups (MATCH, XLOOKUP, UNIQUE): same type, text without case. */
export function lookupEquals(a: Scalar, b: Scalar): boolean {
  if (typeof a === 'string' && typeof b === 'string') return textEquals(a, b);
  if (isEmpty(a) || isEmpty(b)) return isEmpty(a) && isEmpty(b);
  return a === b;
}

/** Converts an Excel wildcard pattern (* ? ~) to a case-insensitive regular expression. */
export function wildcardToRegExp(pattern: string): RegExp {
  let re = '';
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i]!;
    if (ch === '~' && i + 1 < pattern.length && '*?~'.includes(pattern[i + 1]!)) {
      re += escapeRe(pattern[i + 1]!);
      i++;
    } else if (ch === '*') re += '[\\s\\S]*';
    else if (ch === '?') re += '[\\s\\S]';
    else re += escapeRe(ch);
  }
  return new RegExp(`^${re}$`, 'iu');
}

export const hasWildcards = (p: string): boolean => /[*?~]/.test(p);

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
