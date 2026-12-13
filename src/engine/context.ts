import type { Locale } from './locale/locale';
import type { ExcelError, RangeValue, Scalar } from './values';

/** What the evaluator needs from the workbook. */
export interface EvalContext {
  locale: Locale;
  /** Serial number of today (fixed in exercises). */
  today: number;
  /** Serial number of now (date + time). */
  now: number;
  /** Sheet of the formula being evaluated. */
  sheet: string;
  sheetExists(sheet: string): boolean;
  /** Value of a cell, spilled values included. EMPTY for an empty cell. */
  getCell(sheet: string, row: number, col: number): Scalar;
  /** Number of used rows/cols of a sheet, to limit whole-column ranges. */
  usedSize(sheet: string): { rows: number; cols: number };
  resolveName(name: string): RangeValue | undefined;
  /** Cell of the formula being evaluated, when it is a stored formula ([@Colonne]). */
  row?: number;
  col?: number;
  /**
   * Cells of a structured reference (Tableau1[Montant], [@Montant]) for the formula's cell, or an
   * error (#REF! for an unknown table or column, #VALUE! for [@…] outside the table's rows).
   */
  resolveStructured?(ref: { table?: string; col: string; row: boolean }): RangeValue | ExcelError;
  /** Current spill range of an anchor, or undefined when the cell does not spill. */
  spillRange(sheet: string, row: number, col: number): RangeValue | undefined;
}
