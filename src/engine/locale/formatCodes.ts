/**
 * Number format codes are written with the codes of Excel's language: French Excel uses
 * j (jour) and a (année) where English uses d and y, a decimal comma and a space as thousands
 * separator ("# ##0,00", "jj/mm/aaaa"). Internally format codes are stored in English.
 * UNVERIFIED #8 in docs/FONCTIONS.md for the full list of French codes.
 */
import { UnsupportedFormatError } from '../numberFormat';

const PLACEHOLDER = /[0#?]/;

function mapCode(code: string, mapChar: (ch: string, prev: string, next: string) => string): string {
  let out = '';
  let i = 0;
  while (i < code.length) {
    const ch = code[i]!;
    if (ch === '"') {
      const end = code.indexOf('"', i + 1);
      const stop = end === -1 ? code.length : end + 1;
      out += code.slice(i, stop);
      i = stop;
      continue;
    }
    if (ch === '\\') {
      out += code.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (code.slice(i, i + 5).toUpperCase() === 'AM/PM') {
      out += code.slice(i, i + 5);
      i += 5;
      continue;
    }
    if (code.slice(i, i + 3).toUpperCase() === 'A/P') {
      out += code.slice(i, i + 3);
      i += 3;
      continue;
    }
    out += mapChar(ch, code[i - 1] ?? '', code[i + 1] ?? '');
    i++;
  }
  return out;
}

/** English codes typed in a French format code: French Excel does not read them as codes. */
export const FR_CODE_MESSAGE =
  'Dans un Excel français, les codes de format s’écrivent avec j (jour), a (année) et la virgule décimale : « jj/mm/aaaa », « 0,00 ». Le simulateur ne prend pas en charge d, y et le point dans un code français.';

export function frToEnFormatCode(code: string): string {
  if (code.toLowerCase() === 'standard') return 'General';
  return mapCode(code, (ch, prev, next) => {
    // What French Excel shows for d, y or a point is not verified: refused rather than guessed
    if (ch === 'd' || ch === 'D' || ch === 'y' || ch === 'Y' || ch === '.')
      throw new UnsupportedFormatError(code, FR_CODE_MESSAGE);
    if (ch === 'j') return 'd';
    if (ch === 'J') return 'D';
    if (ch === 'a') return 'y';
    if (ch === 'A') return 'Y';
    if (ch === ',') return '.';
    if ((ch === ' ' || ch === ' ' || ch === ' ') && PLACEHOLDER.test(prev) && PLACEHOLDER.test(next))
      return ',';
    return ch;
  });
}

export function enToFrFormatCode(code: string): string {
  if (code.toLowerCase() === 'general') return 'Standard';
  return mapCode(code, (ch, prev, next) => {
    if (ch === 'd') return 'j';
    if (ch === 'D') return 'J';
    if (ch === 'y') return 'a';
    if (ch === 'Y') return 'A';
    if (ch === '.') return ',';
    if (ch === ',' && PLACEHOLDER.test(prev) && PLACEHOLDER.test(next)) return ' ';
    return ch;
  });
}
