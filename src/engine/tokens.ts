import type { ErrorCode } from './values';

/** Reference part of a ref token. Rows/cols are 0-based. */
export type RefPart =
  | { kind: 'cell'; row: number; col: number; rowAbs: boolean; colAbs: boolean }
  | { kind: 'cols'; c1: number; c2: number; abs1: boolean; abs2: boolean }
  | { kind: 'rows'; r1: number; r2: number; abs1: boolean; abs2: boolean };

/**
 * Canonical tokens. A formula is stored as its token list, so that it can be printed again in
 * either language without losing anything (whitespace included).
 */
export type Token =
  | { t: 'num'; v: number }
  | { t: 'str'; v: string; fmt?: boolean } // fmt: format code argument of TEXT (translated FR/EN)
  | { t: 'bool'; v: boolean }
  | { t: 'err'; code: ErrorCode; sheet?: string } // sheet: Feuil2!#REF! after a deletion
  | { t: 'func'; name: string } // canonical English name (or the typed name when unknown)
  | { t: 'ref'; sheet?: string; ref: RefPart }
  | { t: 'name'; v: string }
  // Structured reference: Tableau1[Montant], [@Montant] (table omitted inside the table)
  | { t: 'sref'; table?: string; col: string; row: boolean }
  | { t: 'op'; v: Operator }
  | { t: 'open' }
  | { t: 'close' }
  | { t: 'sep' }
  | { t: 'ws'; v: string };

export type Operator =
  '+' | '-' | '*' | '/' | '^' | '&' | '=' | '<>' | '<' | '>' | '<=' | '>=' | ':' | '%' | '#';

export class FormulaError extends Error {
  constructor(
    message: string,
    readonly position: number,
    readonly hint?: string,
  ) {
    super(message);
  }
}
