/**
 * Recursive-descent parser: canonical tokens → AST.
 * Precedence (Microsoft, "Calculation operators and precedence in Excel"), lowest to highest:
 *   comparison < & < + - < * / < ^ < % < unary - + < : (range)
 * Note that negation binds tighter than ^, so =-2^2 is (-2)^2 = 4.
 */
import type { Ast, BinaryOp } from './ast';
import { FormulaError, type Token } from './tokens';
import { MAX_COLS, MAX_ROWS } from './values';
import { getFunction } from './functions/registry';
import { CONVENTIONS, type Locale } from './locale/locale';
import { localizeFunction } from './locale/functions';
import { frToEnFormatCode } from './locale/formatCodes';
import { formatWithCode, UnsupportedFormatError } from './numberFormat';

/** Argument positions that must be references, per function. */
const RANGE_ARGS: Record<string, (k: number) => boolean> = {
  COUNTIF: (k) => k === 0,
  SUMIF: (k) => k === 0 || k === 2,
  AVERAGEIF: (k) => k === 0 || k === 2,
  COUNTIFS: (k) => k % 2 === 0,
  SUMIFS: (k) => k === 0 || k % 2 === 1,
  AVERAGEIFS: (k) => k === 0 || k % 2 === 1,
  MAXIFS: (k) => k === 0 || k % 2 === 1,
  MINIFS: (k) => k === 0 || k % 2 === 1,
  COUNTBLANK: (k) => k === 0,
};

/** Functions that can return a reference. */
const REFERENCE_FUNCTIONS = new Set(['INDEX', 'CHOOSE', 'IF', 'IFS', 'SWITCH', 'XLOOKUP']);

function isReference(a: Ast): boolean {
  return (
    a.type === 'cell' ||
    a.type === 'area' ||
    a.type === 'spill' ||
    a.type === 'name' ||
    a.type === 'sref' ||
    (a.type === 'call' && REFERENCE_FUNCTIONS.has(a.name))
  );
}

export function parseTokens(tokens: Token[], locale: Locale): Ast {
  // Indices of significant (non-whitespace) tokens
  const idx: number[] = [];
  tokens.forEach((t, k) => {
    if (t.t !== 'ws') idx.push(k);
  });
  let p = 0;
  const peek = (o = 0): Token | undefined => {
    const k = idx[p + o];
    return k === undefined ? undefined : tokens[k];
  };
  const next = (): Token => {
    const k = idx[p++];
    if (k === undefined) fail('La formule est incomplète.');
    return tokens[k!]!;
  };
  const fail = (msg: string, hint?: string): never => {
    throw new FormulaError(msg, p, hint);
  };
  const isOp = (t: Token | undefined, ...ops: string[]): boolean => !!t && t.t === 'op' && ops.includes(t.v);

  function binaryLevel(ops: BinaryOp[], sub: () => Ast): () => Ast {
    return () => {
      let left = sub();
      while (isOp(peek(), ...ops)) {
        const op = (next() as { v: BinaryOp }).v;
        left = { type: 'binary', op, left, right: sub() };
      }
      return left;
    };
  }

  const parseRange = (): Ast => {
    const left = parsePrimary();
    if (!isOp(peek(), ':')) return left;
    next();
    const right = parsePrimary();
    if (left.type !== 'cell' || right.type !== 'cell') {
      fail("L'opérateur de plage « : » n'est pris en charge qu'entre deux références de cellules.");
    }
    const l = left as Extract<Ast, { type: 'cell' }>;
    const r = right as Extract<Ast, { type: 'cell' }>;
    if (r.sheet !== undefined && r.sheet !== l.sheet) fail('Une plage doit être sur une seule feuille.');
    const area: Ast = {
      type: 'area',
      top: Math.min(l.row, r.row),
      left: Math.min(l.col, r.col),
      bottom: Math.max(l.row, r.row),
      right: Math.max(l.col, r.col),
    };
    if (l.sheet !== undefined) area.sheet = l.sheet;
    if (isOp(peek(), ':'))
      fail("L'opérateur de plage « : » n'est pris en charge qu'entre deux références de cellules.");
    return area;
  };

  const parseUnary = (): Ast => {
    if (isOp(peek(), '-', '+')) {
      const op = (next() as { v: '-' | '+' }).v;
      return { type: 'unary', op, arg: parseUnary() };
    }
    return parseRange();
  };

  const parsePercent = (): Ast => {
    let a = parseUnary();
    while (isOp(peek(), '%')) {
      next();
      a = { type: 'percent', arg: a };
    }
    return a;
  };

  const parsePower = binaryLevel(['^'], parsePercent);
  const parseMul = binaryLevel(['*', '/'], parsePower);
  const parseAdd = binaryLevel(['+', '-'], parseMul);
  const parseConcat = binaryLevel(['&'], parseAdd);
  const parseComparison = binaryLevel(['=', '<>', '<', '>', '<=', '>='], parseConcat);
  const parseExpr = parseComparison;

  function parsePrimary(): Ast {
    const t = peek();
    if (!t) return fail('La formule est incomplète.');
    switch (t.t) {
      case 'num':
        next();
        return { type: 'num', value: t.v };
      case 'str':
        next();
        return { type: 'str', value: t.v };
      case 'bool':
        next();
        return { type: 'bool', value: t.v };
      case 'err':
        next();
        return { type: 'err', code: t.code };
      case 'name':
        next();
        return { type: 'name', name: t.v };
      case 'sref':
        next();
        return t.table === undefined
          ? { type: 'sref', col: t.col, row: t.row }
          : { type: 'sref', table: t.table, col: t.col, row: t.row };
      case 'ref': {
        next();
        const sheet = t.sheet;
        const withSheet = <T extends Ast>(a: T): T => (sheet === undefined ? a : { ...a, sheet });
        const r = t.ref;
        if (r.kind === 'cell') {
          if (isOp(peek(), '#')) {
            next();
            return withSheet({ type: 'spill', row: r.row, col: r.col });
          }
          return withSheet({ type: 'cell', row: r.row, col: r.col });
        }
        if (r.kind === 'cols') {
          return withSheet({ type: 'area', top: 0, bottom: MAX_ROWS - 1, left: r.c1, right: r.c2 });
        }
        return withSheet({ type: 'area', top: r.r1, bottom: r.r2, left: 0, right: MAX_COLS - 1 });
      }
      case 'func':
        return parseCall();
      case 'open': {
        next();
        const e = parseExpr();
        const c = peek();
        if (c?.t === 'sep') fail("L'opérateur d'union n'est pas pris en charge par ce simulateur.");
        if (c?.t !== 'close') fail('Il manque une parenthèse fermante.');
        next();
        return e;
      }
      case 'close':
        return fail('Il y a une parenthèse fermante en trop.');
      case 'sep':
        return fail('Il y a un séparateur mal placé.');
      default:
        return fail('Il y a un problème avec cette formule.');
    }
  }

  function parseCall(): Ast {
    const t = next() as Extract<Token, { t: 'func' }>;
    const strTokenIndex: (number | undefined)[] = [];
    if (peek()?.t !== 'open') fail('Une parenthèse ouvrante est attendue après le nom de la fonction.');
    next();
    const args: (Ast | null)[] = [];
    if (peek()?.t === 'close') {
      next();
    } else {
      for (;;) {
        const nt = peek();
        if (nt?.t === 'sep' || nt?.t === 'close') {
          args.push(null); // missing argument
          strTokenIndex.push(undefined);
        } else {
          const before = p;
          args.push(parseExpr());
          strTokenIndex.push(p === before + 1 && nt?.t === 'str' ? idx[before] : undefined);
        }
        const c = peek();
        if (c?.t === 'sep') {
          next();
          continue;
        }
        if (c?.t === 'close') {
          next();
          break;
        }
        if (!c) fail('Il manque une parenthèse fermante.');
        fail('Il y a un problème avec cette formule.');
      }
    }
    const def = getFunction(t.name);
    if (def) {
      const name = localizeFunction(t.name, locale);
      if (args.length < def.minArgs) fail(`Tu as entré trop peu d'arguments pour la fonction ${name}.`);
      if (args.length > def.maxArgs) fail(`Tu as entré trop d'arguments pour la fonction ${name}.`);
      if (def.argStep && args.length > def.minArgs && (args.length - def.minArgs) % def.argStep !== 0) {
        fail(`Le nombre d'arguments de la fonction ${name} n'est pas correct.`);
      }
    }
    // The format argument of TEXT is a format code, written with the codes of the locale.
    if (t.name === 'TEXT' && strTokenIndex[1] !== undefined) {
      const tok = tokens[strTokenIndex[1]] as Extract<Token, { t: 'str' }>;
      if (!tok.fmt) {
        tok.fmt = true;
        if (locale === 'fr') {
          try {
            tok.v = frToEnFormatCode(tok.v);
          } catch (e) {
            if (e instanceof UnsupportedFormatError) fail(e.message);
            throw e;
          }
        }
      }
      const node = args[1] as Extract<Ast, { type: 'str' }>;
      node.value = tok.v;
      node.fmt = true;
    }
    if (t.name === 'TEXT' && args[1]?.type === 'str') {
      try {
        formatWithCode(0, args[1].value, 'en');
      } catch (e) {
        if (e instanceof UnsupportedFormatError) fail(e.message);
        throw e;
      }
    }
    // The range arguments of COUNTIF & co must be references (Excel refuses the formula otherwise)
    const rangeArgs = RANGE_ARGS[t.name];
    if (rangeArgs) {
      args.forEach((a, k) => {
        if (a && rangeArgs(k) && !isReference(a)) {
          fail(
            `Dans la fonction ${localizeFunction(t.name, locale)}, cet argument doit être une plage de cellules.`,
          );
        }
      });
    }
    if (t.name === 'DATEDIF' && args[2]?.type === 'str' && args[2].value.toUpperCase() === 'MD') {
      fail(
        'L\'unité "MD" de DATEDIF n\'est pas prise en charge par le simulateur (Microsoft la déconseille).',
      );
    }
    return { type: 'call', name: t.name, args };
  }

  if (!isOp(peek(), '=')) fail('Une formule doit commencer par =.');
  next();
  if (!peek()) fail('La formule est incomplète.');
  const ast = parseExpr();
  const extra = peek();
  if (extra) {
    if (extra.t === 'close') fail('Il y a une parenthèse fermante en trop.');
    if (extra.t === 'sep') {
      fail(
        "Il y a un séparateur en dehors des parenthèses d'une fonction.",
        `Le séparateur est ${CONVENTIONS[locale].argSeparator}`,
      );
    }
    fail(
      "Il y a un problème avec cette formule. (L'intersection de plages par un espace n'est pas prise en charge.)",
    );
  }
  return ast;
}
