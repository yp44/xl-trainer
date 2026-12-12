/** Public entry points of the formula language: parse, print, translate. */
import type { Ast } from './ast';
import type { Locale } from './locale/locale';
import { tokenize } from './tokenizer';
import { parseTokens } from './parser';
import { printTokens } from './printer';
import { FormulaError, type Token } from './tokens';

export type ParseResult =
  | { ok: true; tokens: Token[]; ast: Ast }
  | { ok: false; error: { message: string; hint?: string; position: number } };

/** Parses formula text ("=…") written with the conventions of `locale`. */
export function parseFormula(text: string, locale: Locale): ParseResult {
  try {
    const tokens = tokenize(text, locale);
    const ast = parseTokens(tokens, locale);
    return { ok: true, tokens, ast };
  } catch (e) {
    if (e instanceof FormulaError) {
      const error: { message: string; hint?: string; position: number } = {
        message: e.message,
        position: e.position,
      };
      if (e.hint !== undefined) error.hint = e.hint;
      return { ok: false, error };
    }
    throw e;
  }
}

/** Re-parses canonical tokens (after a reference adjustment, for example). */
export function parseCanonicalTokens(tokens: Token[]): Ast {
  return parseTokens(tokens, 'en');
}

export const printFormula = (tokens: Token[], locale: Locale): string => printTokens(tokens, locale);

/** Converts formula text from one locale to another. Throws on a syntax error. */
export function translateFormula(text: string, from: Locale, to: Locale): string {
  const r = parseFormula(text, from);
  if (!r.ok) throw new Error(`${r.error.message}${r.error.hint ? ` (${r.error.hint})` : ''}`);
  return printTokens(r.tokens, to);
}

export { FormulaError };
