/**
 * Test helpers for the reference suite.
 *
 * `excelCases` runs each case twice: once with the canonical (English) formula, and once after
 * printing it in French and parsing it back with French conventions. Both must give the
 * expected Excel result, which also exercises the FR/EN mapping table.
 */
import { expect, test } from 'vitest';
import { Workbook } from '../../workbook/workbook';
import { ExcelError, type ErrorCode, type Scalar } from '../values';
import { translateFormula } from '../formula';
import type { Locale } from '../locale/locale';

export type CellSpec = number | string | boolean | null | ExcelError;

export const E: Record<ErrorCode, ExcelError> = {
  DIV0: new ExcelError('DIV0'),
  NA: new ExcelError('NA'),
  NAME: new ExcelError('NAME'),
  VALUE: new ExcelError('VALUE'),
  REF: new ExcelError('REF'),
  NUM: new ExcelError('NUM'),
  NULL: new ExcelError('NULL'),
  SPILL: new ExcelError('SPILL'),
  CALC: new ExcelError('CALC'),
};

/** Fixed "today" for volatile functions: 2026-03-15 (serial 46096). */
export const TODAY_SERIAL = 46096;

/**
 * Builds a workbook from a cell map. Strings starting with "=" are canonical formulas,
 * other strings are stored as text constants (no input parsing), null leaves the cell empty.
 */
export function makeBook(cells: Record<string, CellSpec>, locale: Locale = 'en'): Workbook {
  const wb = new Workbook({ today: TODAY_SERIAL, locale });
  for (const [addr, v] of Object.entries(cells)) {
    if (v === null) continue;
    if (typeof v === 'string' && v.startsWith('=')) {
      const r = wb.setFormula('Sheet1', addr, v, 'en');
      if (!r.ok) throw new Error(`Invalid fixture formula ${v}: ${r.error.message}`);
    } else wb.setValue('Sheet1', addr, v);
  }
  return wb;
}

/** Evaluates a canonical formula in a fresh workbook and returns the value of the formula cell. */
export function calc(formula: string, cells: Record<string, CellSpec> = {}, locale: Locale = 'en'): Scalar {
  const wb = makeBook(cells, locale);
  const target = 'ZZ1000';
  const text = locale === 'en' ? formula : translateFormula(formula, 'en', locale);
  const r = wb.setFormula('Sheet1', target, text, locale);
  if (!r.ok) throw new Error(`Parse error for ${text}: ${r.error.message}`);
  return wb.getValue('Sheet1', target);
}

/** Compares numbers with 1e-9 relative tolerance, everything else strictly. */
export function expectExcel(actual: Scalar, expected: Scalar): void {
  if (typeof expected === 'number' && typeof actual === 'number') {
    if (expected === 0) expect(Math.abs(actual)).toBeLessThan(1e-12);
    else expect(Math.abs((actual - expected) / expected)).toBeLessThan(1e-9);
  } else {
    expect(actual).toEqual(expected);
  }
}

/** Expected result, or one result per locale when the text output depends on it (decimal comma, VRAI). */
export type Expected = Scalar | { en: Scalar; fr: Scalar };
/** [canonical formula, expected result, source or UNVERIFIED #n note] */
export type Case = [string, Expected, string?];

function pick(e: Expected, locale: Locale): Scalar {
  if (typeof e === 'object' && e !== null && 'en' in e && 'fr' in e) return e[locale];
  return e as Scalar;
}

export function excelCases(cells: Record<string, CellSpec>, cases: Case[]): void {
  for (const [formula, expected, note] of cases) {
    const label = note ? `${formula} → ${show(expected)}  (${note})` : `${formula} → ${show(expected)}`;
    test(`[en] ${label}`, () => expectExcel(calc(formula, cells, 'en'), pick(expected, 'en')));
    test(`[fr] ${label}`, () => expectExcel(calc(formula, cells, 'fr'), pick(expected, 'fr')));
  }
}

function show(e: Expected): string {
  const v = pick(e, 'en');
  if (v instanceof ExcelError) return `#${v.code}`;
  return JSON.stringify(v);
}
