import type { ErrorCode } from './values';

export type Ast =
  | { type: 'num'; value: number }
  | { type: 'str'; value: string; fmt?: boolean } // fmt: literal format code of TEXT, stored in English
  | { type: 'bool'; value: boolean }
  | { type: 'err'; code: ErrorCode }
  | { type: 'cell'; sheet?: string; row: number; col: number }
  | { type: 'area'; sheet?: string; top: number; left: number; bottom: number; right: number }
  | { type: 'spill'; sheet?: string; row: number; col: number }
  | { type: 'name'; name: string }
  | { type: 'sref'; table?: string; col: string; row: boolean }
  | { type: 'unary'; op: '-' | '+'; arg: Ast }
  | { type: 'percent'; arg: Ast }
  | { type: 'binary'; op: BinaryOp; left: Ast; right: Ast }
  | { type: 'call'; name: string; args: (Ast | null)[] };

export type BinaryOp = '+' | '-' | '*' | '/' | '^' | '&' | '=' | '<>' | '<' | '>' | '<=' | '>=';

/** Walks every node of an AST. */
export function walk(ast: Ast, visit: (n: Ast) => void): void {
  visit(ast);
  switch (ast.type) {
    case 'unary':
    case 'percent':
      walk(ast.arg, visit);
      break;
    case 'binary':
      walk(ast.left, visit);
      walk(ast.right, visit);
      break;
    case 'call':
      for (const a of ast.args) if (a) walk(a, visit);
      break;
    default:
      break;
  }
}
