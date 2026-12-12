/**
 * Inserting and deleting rows and columns, renaming and moving sheets (docs/FONCTIONS.md §7.7):
 * reference adjustment in formulas and names, cells moved, formats of the row above.
 */
import { describe, expect, test } from 'vitest';
import { adjustCoord, adjustSpan, type StructureOp } from '../structure';
import { Workbook } from '../workbook';
import { ExcelError, MAX_ROWS } from '../../engine/values';

const S = 'Sheet1';
const insRows = (at: number, count = 1): StructureOp => ({ kind: 'insert', axis: 'row', at, count });
const delRows = (at: number, count = 1): StructureOp => ({ kind: 'delete', axis: 'row', at, count });
const insCols = (at: number, count = 1): StructureOp => ({ kind: 'insert', axis: 'col', at, count });
const delCols = (at: number, count = 1): StructureOp => ({ kind: 'delete', axis: 'col', at, count });

function products(): Workbook {
  const wb = new Workbook({ sheets: [S, 'Sheet2'] });
  ['Stylo', 'Cahier', 'Règle', 'Gomme'].forEach((p, i) => {
    wb.setValue(S, `A${i + 2}`, p);
    wb.setValue(S, `B${i + 2}`, (i + 1) * 10);
  });
  wb.setFormula(S, 'B6', '=SUM(B2:B5)', 'en');
  return wb;
}
const f = (wb: Workbook, a: string, sheet = S) => wb.getFormula(sheet, a, 'en');

describe('coordinates', () => {
  test('insertion moves what is at or after the position', () => {
    expect(adjustCoord(2, insRows(3))).toBe(2);
    expect(adjustCoord(3, insRows(3, 2))).toBe(5);
    expect(adjustSpan(1, 4, insRows(3))).toEqual([1, 5]); // grows
    expect(adjustSpan(3, 4, insRows(3))).toEqual([4, 5]); // inserted above: moves
    expect(adjustSpan(1, 2, insRows(3))).toEqual([1, 2]); // inserted below: unchanged
  });

  test('deletion removes, shrinks or moves', () => {
    expect(adjustCoord(4, delRows(4))).toBeNull();
    expect(adjustCoord(6, delRows(4, 2))).toBe(4);
    expect(adjustSpan(1, 5, delRows(2, 2))).toEqual([1, 3]);
    expect(adjustSpan(2, 3, delRows(2, 2))).toBeNull();
    expect(adjustSpan(3, 6, delRows(2, 2))).toEqual([2, 4]);
    expect(adjustSpan(0, 3, delRows(2, 4))).toEqual([0, 1]);
  });
});

describe('inserting rows', () => {
  test('a row inserted inside the range of a SUM extends it', () => {
    const wb = products();
    expect(wb.changeStructure(S, insRows(3)).ok).toBe(true); // before row 4
    expect(f(wb, 'B7')).toBe('=SUM(B2:B6)');
    expect(wb.getValue(S, 'A5')).toBe('Règle');
    expect(wb.getValue(S, 'A4')).toEqual({ kind: 'empty' });
    wb.setValue(S, 'B4', 5);
    expect(wb.getValue(S, 'B7')).toBe(105);
  });

  test('a row inserted at the first row of the range moves it', () => {
    const wb = products();
    wb.changeStructure(S, insRows(1));
    expect(f(wb, 'B7')).toBe('=SUM(B3:B6)');
  });

  test('a row inserted just below the range does not extend it', () => {
    const wb = products();
    wb.setFormula(S, 'D1', '=SUM(B2:B5)', 'en');
    wb.changeStructure(S, insRows(5)); // before row 6
    expect(f(wb, 'D1')).toBe('=SUM(B2:B5)');
    expect(f(wb, 'B7')).toBe('=SUM(B2:B5)');
  });

  test('$ signs play no part: absolute references follow their cell', () => {
    const wb = products();
    wb.setFormula(S, 'D1', '=$B$5*2+B$5+$B5', 'en');
    wb.changeStructure(S, insRows(2, 2));
    expect(f(wb, 'D1')).toBe('=$B$7*2+B$7+$B7');
    expect(wb.getValue(S, 'D1')).toBe(160);
  });

  test('references from another sheet follow, unqualified ones there do not', () => {
    const wb = products();
    wb.setFormula('Sheet2', 'A1', '=Sheet1!B5+B5', 'en');
    wb.setFormula('Sheet2', 'A2', '=SUM(Sheet1!B2:B5)', 'en');
    wb.changeStructure(S, insRows(0));
    expect(f(wb, 'A1', 'Sheet2')).toBe('=Sheet1!B6+B5');
    expect(f(wb, 'A2', 'Sheet2')).toBe('=SUM(Sheet1!B3:B6)');
  });

  test('a range on another sheet keeps both ends when this sheet changes', () => {
    const wb = products();
    wb.setFormula(S, 'D1', '=SUM(Sheet2!A1:A9)', 'en');
    wb.changeStructure(S, insRows(0));
    expect(f(wb, 'D2')).toBe('=SUM(Sheet2!A1:A9)');
  });

  test('whole rows move with rows, whole columns stay', () => {
    const wb = products();
    wb.setFormula(S, 'D1', '=SUM(B:B)-SUM(2:3)', 'en');
    wb.changeStructure(S, insRows(1));
    expect(f(wb, 'D1')).toBe('=SUM(B:B)-SUM(3:4)');
  });

  test('an inserted row takes the number formats of the row above', () => {
    const wb = products();
    wb.setFormat(S, 'B3', 'currency');
    wb.changeStructure(S, insRows(3));
    expect(wb.getFormat(S, 'B4')).toBe('currency');
    expect(wb.getFormat(S, 'B3')).toBe('currency');
    expect(wb.getFormat(S, 'A4')).toBe('general');
  });

  test('defined names follow', () => {
    const wb = products();
    wb.defineName('Ventes', S, 'B2:B5');
    wb.changeStructure(S, insRows(2));
    expect(wb.getName('Ventes')!.area).toEqual({ top: 1, left: 1, bottom: 5, right: 1 });
  });

  test('pushing a filled cell off the sheet is refused, nothing changes', () => {
    const wb = products();
    wb.setValue(S, `A${MAX_ROWS}`, 'fin');
    const r = wb.changeStructure(S, insRows(0));
    expect(r.ok).toBe(false);
    expect(wb.getValue(S, 'A2')).toBe('Stylo');
  });
});

describe('deleting rows', () => {
  test('a reference to a deleted cell becomes #REF!', () => {
    const wb = products();
    wb.setFormula(S, 'D1', '=B5*2', 'en');
    wb.changeStructure(S, delRows(4)); // row 5
    expect(f(wb, 'D1')).toBe('=#REF!*2');
    expect(wb.getValue(S, 'D1')).toEqual(new ExcelError('REF'));
  });

  test('a range shrinks; the total moves up', () => {
    const wb = products();
    wb.changeStructure(S, delRows(2)); // row 3
    expect(f(wb, 'B5')).toBe('=SUM(B2:B4)');
    expect(wb.getValue(S, 'B5')).toBe(80);
  });

  test('a range of deleted rows only becomes #REF!', () => {
    const wb = products();
    wb.setFormula(S, 'D1', '=SUM(B3:B4)', 'en');
    wb.changeStructure(S, delRows(2, 2));
    expect(f(wb, 'D1')).toBe('=SUM(#REF!)');
  });

  test('a spill reference whose anchor is deleted becomes #REF!', () => {
    const wb = products();
    wb.setFormula(S, 'D3', '=SEQUENCE(2)', 'en');
    wb.setFormula(S, 'E1', '=SUM(D3#)', 'en');
    wb.changeStructure(S, delRows(2));
    expect(f(wb, 'E1')).toBe('=SUM(#REF!)');
  });

  test('deleting every row of a defined name is refused', () => {
    const wb = products();
    wb.defineName('Ligne', S, 'A3:B3');
    expect(wb.changeStructure(S, delRows(2)).ok).toBe(false);
    expect(wb.getValue(S, 'A3')).toBe('Cahier');
  });
});

describe('columns', () => {
  test('inserting a column moves cells and references to the right', () => {
    const wb = products();
    wb.changeStructure(S, insCols(1)); // before B
    expect(wb.getValue(S, 'C2')).toBe(10);
    expect(f(wb, 'C6')).toBe('=SUM(C2:C5)');
  });

  test('whole columns grow, whole rows stay', () => {
    const wb = products();
    wb.setFormula(S, 'F1', '=COUNTA(A:B)+COUNTA(2:2)', 'en');
    wb.changeStructure(S, insCols(1));
    expect(f(wb, 'G1')).toBe('=COUNTA(A:C)+COUNTA(2:2)');
  });

  test('deleting a referenced column gives #REF!', () => {
    const wb = products();
    wb.setFormula(S, 'D1', '=A2&B2', 'en');
    wb.changeStructure(S, delCols(1));
    expect(f(wb, 'C1')).toBe('=A2&#REF!');
  });
});

describe('sheets', () => {
  test('renaming a sheet renames it in every formula', () => {
    const wb = products();
    wb.setFormula('Sheet2', 'A1', '=Sheet1!B6*2', 'en');
    wb.renameSheet(S, 'Mon budget');
    expect(wb.sheetNames()).toEqual(['Mon budget', 'Sheet2']);
    expect(f(wb, 'A1', 'Sheet2')).toBe("='Mon budget'!B6*2");
    expect(wb.getValue('Sheet2', 'A1')).toBe(200);
    expect(f(wb, 'B6', 'Mon budget')).toBe('=SUM(B2:B5)');
  });

  test('sheet names compare without case in references', () => {
    const wb = products();
    wb.setFormula('Sheet2', 'A1', '=sheet1!B2', 'en');
    wb.renameSheet(S, 'Janvier');
    expect(f(wb, 'A1', 'Sheet2')).toBe('=Janvier!B2');
  });

  test('defined names follow a renamed sheet', () => {
    const wb = products();
    wb.defineName('Total', S, 'B6');
    wb.renameSheet(S, 'Janvier');
    expect(wb.getName('Total')!.sheet).toBe('Janvier');
  });

  test('moving a sheet changes the tab order only', () => {
    const wb = new Workbook({ sheets: ['A', 'B', 'C'] });
    wb.moveSheet('C', 0);
    expect(wb.sheetNames()).toEqual(['C', 'A', 'B']);
    wb.moveSheet('C', 2);
    expect(wb.sheetNames()).toEqual(['A', 'B', 'C']);
  });
});

describe('cut and paste with a range on another sheet', () => {
  test('the end of Sheet2!A1:B2 is not moved with cells of this sheet', () => {
    const wb = new Workbook({ sheets: [S, 'Sheet2'] });
    wb.setFormula(S, 'D1', '=SUM(Sheet2!A1:B2)', 'en');
    wb.moveArea(S, { top: 1, left: 1, bottom: 1, right: 1 }, 5, 5); // B2 → F6
    expect(f(wb, 'D1')).toBe('=SUM(Sheet2!A1:B2)');
  });
});

describe('review additions', () => {
  test('a deleted cell of another sheet keeps its sheet name: =Sheet2!#REF!', () => {
    const wb = products();
    wb.setFormula(S, 'D1', '=Sheet2!B2+1', 'en');
    wb.setFormula(S, 'D2', '=SUM(Sheet2!B2:B3)', 'en');
    wb.changeStructure('Sheet2', delRows(1, 2));
    expect(f(wb, 'D1')).toBe('=Sheet2!#REF!+1');
    expect(f(wb, 'D2')).toBe('=SUM(Sheet2!#REF!)');
    expect(wb.getValue(S, 'D1')).toEqual(new ExcelError('REF'));
    // The text is typed back as is
    expect(wb.setFormula(S, 'D3', '=Sheet2!#REF!+1', 'en').ok).toBe(true);
  });

  test('renaming the sheet renames it in Sheet2!#REF! too', () => {
    const wb = products();
    wb.setFormula(S, 'D1', '=Sheet2!B2', 'en');
    wb.changeStructure('Sheet2', delRows(1));
    wb.renameSheet('Sheet2', 'Bilan');
    expect(f(wb, 'D1')).toBe('=Bilan!#REF!');
  });

  test('a row inserted above row 1 takes the formats of the row below', () => {
    const wb = products();
    wb.setFormat(S, 'B1', 'percent0');
    wb.changeStructure(S, insRows(0));
    expect(wb.getFormat(S, 'B1')).toBe('percent0');
  });

  test('references that would leave the sheet: refused with a simulator message', () => {
    const wb = products();
    wb.setFormula(S, 'D1', `=COUNT(B1:B${MAX_ROWS})`, 'en');
    const r = wb.changeStructure(S, insRows(0));
    expect(r).toEqual({ ok: false, message: expect.stringContaining('simulateur') });
  });

  test('a reversed range keeps its order; a spill reference moves with its anchor', () => {
    const wb = products();
    wb.setFormula(S, 'D1', '=SUM(B5:B3)', 'en');
    wb.setFormula(S, 'E5', '=SEQUENCE(2)', 'en');
    wb.setFormula(S, 'F1', '=SUM(E5#)', 'en');
    wb.changeStructure(S, insRows(3));
    expect(f(wb, 'D1')).toBe('=SUM(B6:B3)');
    expect(f(wb, 'F1')).toBe('=SUM(E6#)');
    expect(wb.getValue(S, 'F1')).toBe(3);
  });
});
