/**
 * Tokenizer: formula text in a locale → canonical tokens.
 * Function names are translated to English immediately; numbers, booleans and error literals
 * are read with the conventions of the locale (docs/FONCTIONS.md §1).
 */
import { CONVENTIONS, otherLocale, type Locale } from './locale/locale';
import { errorLiterals } from './locale/errors';
import { lookupFunction, localizeFunction } from './locale/functions';
import { lettersToCol, isValidCell } from './address';
import { FormulaError, type RefPart, type Token, type Operator } from './tokens';
import { MAX_COLS, MAX_ROWS } from './values';

/** Excel keeps 15 significant digits of a typed number. */
export const to15 = (n: number): number => (n === 0 ? 0 : Number(n.toPrecision(15)));

/**
 * A typed number keeps 15 significant digits; the following digits become zeros
 * (Microsoft: "Last digits are changed to zeros when you type long numbers in cells").
 */
export function truncateDigits(raw: string): string {
  const [mant, exp] = raw.split(/[eE]/) as [string, string?];
  let seen = 0;
  let started = false;
  let out = '';
  for (const ch of mant) {
    if (ch < '0' || ch > '9') {
      out += ch;
      continue;
    }
    if (ch !== '0') started = true;
    if (started) seen++;
    out += seen > 15 ? '0' : ch;
  }
  return exp === undefined ? out : `${out}e${exp}`;
}

const WORD_START = /[A-Za-z_\\À-ÖØ-öø-ɏ]/;
const TWO_CHAR_OPS = ['<=', '>=', '<>'];
const ONE_CHAR_OPS = '+-*/^&=<>%:';

export function tokenize(text: string, locale: Locale): Token[] {
  const conv = CONVENTIONS[locale];
  const other = CONVENTIONS[otherLocale(locale)];
  const tokens: Token[] = [];
  let i = 0;

  const fail = (msg: string, hint?: string): never => {
    throw new FormulaError(msg, i, hint);
  };

  while (i < text.length) {
    const ch = text[i]!;
    const rest = text.slice(i);

    // Whitespace (kept, so formulas can be printed back exactly)
    const ws = /^[ \t\n\r\u00a0]+/.exec(rest);
    if (ws) {
      tokens.push({ t: 'ws', v: ws[0] });
      i += ws[0].length;
      continue;
    }

    // String literal, "" escapes a quote
    if (ch === '"') {
      let j = i + 1;
      let s = '';
      for (;;) {
        if (j >= text.length) fail('Il manque un guillemet fermant dans la formule.');
        if (text[j] === '"') {
          if (text[j + 1] === '"') {
            s += '"';
            j += 2;
            continue;
          }
          break;
        }
        s += text[j];
        j++;
      }
      tokens.push({ t: 'str', v: s });
      i = j + 1;
      continue;
    }

    // Spill reference operator: A1#
    if (ch === '#') {
      const prev = tokens[tokens.length - 1];
      if (prev && prev.t === 'ref' && prev.ref.kind === 'cell') {
        tokens.push({ t: 'op', v: '#' });
        i++;
        continue;
      }
      const upper = rest.toUpperCase();
      const lit = errorLiterals(locale).find((e) => upper.startsWith(e.text));
      if (lit) {
        tokens.push({ t: 'err', code: lit.code });
        i += lit.text.length;
        continue;
      }
      const otherLit = errorLiterals(otherLocale(locale)).find((e) => upper.startsWith(e.text));
      if (otherLit) {
        const mine = errorLiterals(locale).find((e) => e.code === otherLit.code)!;
        fail(
          'Il y a un problème avec cette formule.',
          `${modeLabel(locale)}, cette erreur s'écrit ${mine.text}.`,
        );
      }
      fail('Il y a un problème avec cette formule.');
    }

    // Row range 1:3, $1:$3
    const rows = /^(\$?)(\d{1,7}):(\$?)(\d{1,7})(?![\d.,A-Za-z_(])/.exec(rest);
    if (rows) {
      const r1 = Number(rows[2]) - 1;
      const r2 = Number(rows[4]) - 1;
      if (r1 >= 0 && r2 >= 0 && r1 < MAX_ROWS && r2 < MAX_ROWS) {
        pushRef(tokens, undefined, {
          kind: 'rows',
          r1: Math.min(r1, r2),
          r2: Math.max(r1, r2),
          abs1: rows[1] === '$',
          abs2: rows[3] === '$',
        });
        i += rows[0].length;
        continue;
      }
    }

    // Number with the locale decimal separator
    const dec = conv.decimalSeparator === '.' ? '\\.' : ',';
    const num = new RegExp(`^(\\d+(${dec}\\d*)?|${dec}\\d+)([eE][+-]?\\d+)?`).exec(rest);
    if (num) {
      const raw = truncateDigits(num[0].replace(',', '.'));
      const v = Number(raw);
      if (!Number.isFinite(v)) fail('Ce nombre est trop grand.');
      tokens.push({ t: 'num', v });
      i += num[0].length;
      // A decimal separator of the other locale right after a number: 2.5 in French mode
      if (locale === 'fr' && text[i] === '.' && /\d/.test(text[i + 1] ?? '')) {
        fail(
          'Il y a un problème avec cette formule.',
          "En mode français, les nombres décimaux s'écrivent avec une virgule : 2,5.",
        );
      }
      continue;
    }

    // Sheet prefix, references, names, functions and booleans
    if (ch === "'" || ch === '$' || WORD_START.test(ch)) {
      let sheet: string | undefined;
      let j = i;
      const quoted = /^'((?:[^']|'')+)'!/.exec(rest);
      const plain = /^([A-Za-z_À-ÖØ-öø-ɏ][A-Za-z0-9_.À-ÖØ-öø-ɏ]*)!/.exec(rest);
      if (quoted) {
        sheet = quoted[1]!.replace(/''/g, "'");
        j += quoted[0].length;
      } else if (plain) {
        sheet = plain[1];
        j += plain[0].length;
      } else if (ch === "'") {
        fail('Il y a un problème avec cette formule.');
      }
      const after = text.slice(j);
      // Feuil2!#REF!: what Excel writes when the cells of another sheet were deleted
      if (sheet !== undefined && after.toUpperCase().startsWith('#REF!')) {
        tokens.push({ t: 'err', code: 'REF', sheet });
        i = j + 5;
        continue;
      }

      const cols = /^(\$?)([A-Za-z]{1,3}):(\$?)([A-Za-z]{1,3})(?![A-Za-z0-9_.(])/.exec(after);
      if (cols) {
        const c1 = lettersToCol(cols[2]!);
        const c2 = lettersToCol(cols[4]!);
        if (c1 < MAX_COLS && c2 < MAX_COLS) {
          pushRef(tokens, sheet, {
            kind: 'cols',
            c1: Math.min(c1, c2),
            c2: Math.max(c1, c2),
            abs1: cols[1] === '$',
            abs2: cols[3] === '$',
          });
          i = j + cols[0].length;
          continue;
        }
      }

      const cell = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,7})(?![A-Za-z0-9_.(])/.exec(after);
      if (cell) {
        const col = lettersToCol(cell[2]!);
        const row = Number(cell[4]) - 1;
        if (isValidCell(row, col)) {
          pushRef(tokens, sheet, {
            kind: 'cell',
            row,
            col,
            colAbs: cell[1] === '$',
            rowAbs: cell[3] === '$',
          });
          i = j + cell[0].length;
          continue;
        }
      }

      if (sheet !== undefined)
        fail('Il y a un problème avec cette formule : référence de cellule attendue après « ! ».');

      const word = /^[A-Za-z_\\À-ÖØ-öø-ɏ][A-Za-z0-9_.À-ÖØ-öø-ɏ]*/.exec(rest);
      if (!word) fail('Il y a un problème avec cette formule.');
      const w = word![0];
      const isCall = text[i + w.length] === '(';
      if (isCall) {
        const found = lookupFunction(w, locale);
        if (found.status === 'supported') tokens.push({ t: 'func', name: found.en });
        else if (found.status === 'unsupported') {
          fail(
            `La fonction ${w.toUpperCase()} existe dans Excel mais n'est pas disponible dans ce simulateur.`,
          );
        } else {
          const inOther = lookupFunction(w, otherLocale(locale));
          if (inOther.status === 'supported') {
            const mine = localizeFunction(inOther.en, locale);
            fail(
              'Il y a un problème avec cette formule.',
              `${modeLabel(locale)}, la fonction s'appelle ${mine} et les arguments sont séparés par ${conv.argSeparator}`,
            );
          }
          tokens.push({ t: 'func', name: w.toUpperCase() });
        }
        i += w.length;
        continue;
      }
      if (text[i + w.length] === '[') {
        i += w.length;
        const spec = readSpecifier(text, i, fail);
        tokens.push({ t: 'sref', table: w, col: spec.col, row: spec.row });
        i += spec.length;
        continue;
      }
      const upper = w.toUpperCase();
      if (upper === conv.trueName || upper === conv.falseName) {
        tokens.push({ t: 'bool', v: upper === conv.trueName });
      } else {
        tokens.push({ t: 'name', v: w });
      }
      i += w.length;
      continue;
    }

    const two = rest.slice(0, 2);
    if (TWO_CHAR_OPS.includes(two)) {
      tokens.push({ t: 'op', v: two as Operator });
      i += 2;
      continue;
    }
    if (ONE_CHAR_OPS.includes(ch)) {
      tokens.push({ t: 'op', v: ch as Operator });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ t: 'open' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ t: 'close' });
      i++;
      continue;
    }
    if (ch === conv.argSeparator) {
      tokens.push({ t: 'sep' });
      i++;
      continue;
    }
    if (ch === other.argSeparator) {
      fail(
        'Il y a un problème avec cette formule.',
        `${modeLabel(locale)}, les arguments sont séparés par ${conv.argSeparator}`,
      );
    }
    if (ch === '[') {
      const spec = readSpecifier(text, i, fail);
      tokens.push({ t: 'sref', col: spec.col, row: spec.row });
      i += spec.length;
      continue;
    }
    if (ch === '{' || ch === '}') {
      fail('Les constantes matricielles { } ne sont pas prises en charge par ce simulateur.');
    }
    fail(`Le caractère « ${ch} » n'est pas valide dans une formule.`);
  }
  return tokens;
}

export const STRUCTURED_UNSUPPORTED =
  'Le simulateur prend en charge les références structurées Tableau1[Colonne], [Colonne] et [@Colonne] seulement.';

/**
 * A structured reference specifier at `start` ("[Montant]", "[@Montant]", "[@[Prix HT]]",
 * "[[Prix HT]]"). Special items (#Tout, #Données…), column ranges and escaped characters are
 * refused: the simulator does not take them in charge.
 */
function readSpecifier(
  text: string,
  start: number,
  fail: (msg: string, hint?: string) => never,
): { col: string; row: boolean; length: number } {
  const m =
    /^\[@\[([^[\]#'@:;,]+)\]\]/.exec(text.slice(start)) ??
    /^\[(@?)([^[\]#'@:;,]+)\]/.exec(text.slice(start)) ??
    /^\[\[([^[\]#'@:;,]+)\]\]/.exec(text.slice(start));
  if (!m) return fail(STRUCTURED_UNSUPPORTED);
  const s = m[0];
  if (s.startsWith('[@[')) return { col: m[1]!, row: true, length: s.length };
  if (s.startsWith('[[')) return { col: m[1]!, row: false, length: s.length };
  return { col: m[2]!, row: m[1] === '@', length: s.length };
}

function pushRef(tokens: Token[], sheet: string | undefined, ref: RefPart): void {
  tokens.push(sheet === undefined ? { t: 'ref', ref } : { t: 'ref', sheet, ref });
}

export const modeLabel = (locale: Locale): string =>
  locale === 'fr' ? 'En mode français' : 'En mode anglais';
