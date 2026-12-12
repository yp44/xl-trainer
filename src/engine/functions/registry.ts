/**
 * Function registry. Each function is described once, with its canonical English name.
 * French names live in locale/functions.ts.
 */
import type { EvalContext } from '../context';
import type { Value } from '../values';

export type Thunk = () => Value;

interface BaseDef {
  name: string;
  minArgs: number;
  maxArgs: number;
  /** For variadic pairs (IFS, COUNTIFS…): extra arguments come by groups of argStep. */
  argStep?: number;
  /**
   * Arguments (by index, or 'all') that are scalars: when they receive an array or a multi-cell
   * range, the function is applied element by element and returns an array (dynamic arrays).
   */
  lift?: number[] | 'all';
  volatile?: boolean;
  /** Documentation used as the reference for this implementation. */
  source?: string;
}

export interface EagerDef extends BaseDef {
  lazy?: false;
  impl: (args: Value[], ctx: EvalContext) => Value;
}

export interface LazyDef extends BaseDef {
  lazy: true;
  impl: (args: Thunk[], ctx: EvalContext) => Value;
}

export type FunctionDef = EagerDef | LazyDef;

import { MATH } from './math';
import { LOGICAL } from './logical';
import { CONDITIONAL } from './conditional';
import { LOOKUP } from './lookup';
import { TEXT } from './text';
import { DATE } from './date';
import { INFO } from './info';
import { DYNAMIC } from './dynamic';

const registry = new Map<string, FunctionDef>();
for (const def of [...MATH, ...LOGICAL, ...CONDITIONAL, ...LOOKUP, ...TEXT, ...DATE, ...INFO, ...DYNAMIC]) {
  if (registry.has(def.name)) throw new Error(`Duplicate function ${def.name}`);
  registry.set(def.name, def);
}

export const getFunction = (name: string): FunctionDef | undefined => registry.get(name);
export const listFunctions = (): string[] => [...registry.keys()];
