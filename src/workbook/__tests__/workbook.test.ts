/** Workbook model: recalculation, dependency graph, circular references and reference adjustment. */
import { describe, expect, test } from 'vitest';
import { Workbook } from '../workbook';
import { ExcelError } from '../../engine/values';

const S = 'Sheet1';

describe('recalculation', () => {
  test('dependent cells are recalculated after a change', () => {
    const wb = new Workbook();
    wb.setValue(S, 'A1', 2);
    wb.setFormula(S, 'B1', '=A1*10', 'en');
    wb.setFormula(S, 'C1', '=B1+1', 'en');
    expect(wb.getValue(S, 'C1')).toBe(21);
    wb.setValue(S, 'A1', 5);
    expect(wb.getValue(S, 'B1')).toBe(50);
    expect(wb.getValue(S, 'C1')).toBe(51);
  });

  test('formulas can be entered before their precedents', () => {
    const wb = new Workbook();
    wb.setFormula(S, 'C1', '=SUM(A1:B1)', 'en');
    wb.setValue(S, 'A1', 1);
    wb.setValue(S, 'B1', 2);
    expect(wb.getValue(S, 'C1')).toBe(3);
  });

  test('reference to an empty cell gives 0', () => {
    const wb = new Workbook();
    wb.setFormula(S, 'A1', '=B1', 'en');
    expect(wb.getValue(S, 'A1')).toBe(0);
  });

  test('clearing a cell', () => {
    const wb = new Workbook();
    wb.setValue(S, 'A1', 4);
    wb.setFormula(S, 'B1', '=A1*2', 'en');
    wb.clear(S, 'A1');
    expect(wb.getValue(S, 'B1')).toBe(0);
    expect(wb.getValue(S, 'A1')).toEqual({ kind: 'empty' });
  });

  test('precedents and dependents are exposed', () => {
    const wb = new Workbook();
    wb.setFormula(S, 'C1', '=A1+B1', 'en');
    wb.setFormula(S, 'D1', '=C1*2', 'en');
    expect(wb.dependentsOf(S, 'A1')).toEqual(['Sheet1!C1', 'Sheet1!D1']);
  });

  test('cross-sheet references', () => {
    const wb = new Workbook();
    wb.addSheet('Ventes 2026');
    wb.setValue('Ventes 2026', 'B2', 7);
    wb.setFormula(S, 'A1', "='Ventes 2026'!B2*2", 'en');
    expect(wb.getValue(S, 'A1')).toBe(14);
    wb.setFormula(S, 'A2', '=Missing!B2', 'en');
    expect(wb.getValue(S, 'A2')).toEqual(new ExcelError('REF'));
  });

  test('defined names', () => {
    const wb = new Workbook();
    wb.setValue(S, 'B1', 0.2);
    wb.defineName('TauxTVA', S, '$B$1');
    wb.setFormula(S, 'A1', '=100*(1+TauxTVA)', 'en');
    expect(wb.getValue(S, 'A1')).toBe(120);
  });

  test('formula text is displayed in the requested language', () => {
    const wb = new Workbook();
    wb.setFormula(S, 'A1', '=SOMME(B1:B3;2,5)', 'fr');
    expect(wb.getFormula(S, 'A1', 'en')).toBe('=SUM(B1:B3,2.5)');
    expect(wb.getFormula(S, 'A1', 'fr')).toBe('=SOMME(B1:B3;2,5)');
  });

  test('parse errors leave the cell unchanged', () => {
    const wb = new Workbook();
    wb.setValue(S, 'A1', 1);
    const r = wb.setFormula(S, 'A1', '=SUM(', 'en');
    expect(r.ok).toBe(false);
    expect(wb.getValue(S, 'A1')).toBe(1);
  });

  test('changing the locale changes text conversions', () => {
    const wb = new Workbook({ locale: 'en' });
    wb.setFormula(S, 'A1', '=1.5&""', 'en');
    expect(wb.getValue(S, 'A1')).toBe('1.5');
    wb.setLocale('fr');
    expect(wb.getValue(S, 'A1')).toBe('1,5');
  });
});

describe('circular references', () => {
  test('direct cycle gives 0 and is reported', () => {
    const wb = new Workbook();
    wb.setFormula(S, 'A1', '=B1+1', 'en');
    wb.setFormula(S, 'B1', '=A1+1', 'en');
    expect(wb.getValue(S, 'A1')).toBe(0);
    expect(wb.getValue(S, 'B1')).toBe(0);
    expect(wb.circularCells().sort()).toEqual(['Sheet1!A1', 'Sheet1!B1']);
  });

  test('self reference', () => {
    const wb = new Workbook();
    wb.setFormula(S, 'A1', '=SUM(A1:A3)', 'en');
    expect(wb.getValue(S, 'A1')).toBe(0);
    expect(wb.circularCells()).toEqual(['Sheet1!A1']);
  });

  test('breaking the cycle recovers', () => {
    const wb = new Workbook();
    wb.setFormula(S, 'A1', '=B1+1', 'en');
    wb.setFormula(S, 'B1', '=A1+1', 'en');
    wb.setValue(S, 'B1', 10);
    expect(wb.getValue(S, 'A1')).toBe(11);
    expect(wb.circularCells()).toEqual([]);
  });

  test('cells depending on a cycle are computed from 0', () => {
    const wb = new Workbook();
    wb.setFormula(S, 'A1', '=A1+1', 'en');
    wb.setFormula(S, 'C1', '=A1+5', 'en');
    expect(wb.getValue(S, 'C1')).toBe(5);
  });
});

describe('copying formulas (reference adjustment)', () => {
  test('relative references shift, absolute ones stay', () => {
    const wb = new Workbook();
    wb.setFormula(S, 'C2', '=B2*$B$1+A$1+$A2', 'en');
    wb.copyCell(S, 'C2', S, 'D4');
    expect(wb.getFormula(S, 'D4', 'en')).toBe('=C4*$B$1+B$1+$A4');
  });

  test('ranges shift as a whole', () => {
    const wb = new Workbook();
    wb.setFormula(S, 'B10', '=SUM(B2:B9)', 'en');
    wb.copyCell(S, 'B10', S, 'C10');
    expect(wb.getFormula(S, 'C10', 'en')).toBe('=SUM(C2:C9)');
  });

  test('a reference pushed off the sheet becomes #REF!', () => {
    const wb = new Workbook();
    wb.setFormula(S, 'B2', '=A1+1', 'en');
    wb.copyCell(S, 'B2', S, 'A1');
    expect(wb.getFormula(S, 'A1', 'en')).toBe('=#REF!+1');
    expect(wb.getValue(S, 'A1')).toEqual(new ExcelError('REF'));
  });

  test('copying a constant copies the value and its format', () => {
    const wb = new Workbook();
    wb.setValue(S, 'A1', 0.5);
    wb.setFormat(S, 'A1', 'percent0');
    wb.copyCell(S, 'A1', S, 'B1');
    expect(wb.getValue(S, 'B1')).toBe(0.5);
    expect(wb.getFormat(S, 'B1')).toBe('percent0');
  });
});

describe('cell input in a locale', () => {
  test('setInput parses constants and formulas', () => {
    const wb = new Workbook({ today: 46096 });
    expect(wb.setInput(S, 'A1', '1,5', 'fr').ok).toBe(true);
    expect(wb.getValue(S, 'A1')).toBe(1.5);
    wb.setInput(S, 'A2', '15/03/2026', 'fr');
    expect(wb.getValue(S, 'A2')).toBe(46096);
    expect(wb.getFormat(S, 'A2')).toBe('shortDate');
    wb.setInput(S, 'A3', '=A1*2', 'fr');
    expect(wb.getValue(S, 'A3')).toBe(3);
    expect(wb.getDisplay(S, 'A2', 'fr')).toBe('15/03/2026');
    expect(wb.getDisplay(S, 'A1', 'fr')).toBe('1,5');
  });

  test('text format typed before entry keeps the input as text', () => {
    const wb = new Workbook();
    wb.setFormat(S, 'A1', 'text');
    wb.setInput(S, 'A1', '00123', 'en');
    expect(wb.getValue(S, 'A1')).toBe('00123');
  });

  test('a formula typed in a text cell is kept as text, as in Excel', () => {
    const wb = new Workbook();
    wb.setInput(S, 'B1', '4', 'en');
    wb.setFormat(S, 'A1', 'text');
    wb.setInput(S, 'A1', '=B1*2', 'en');
    expect(wb.getValue(S, 'A1')).toBe('=B1*2');
    expect(wb.getFormula(S, 'A1', 'en')).toBeUndefined();
  });

  test('automatic percent entry: a number typed in a percent cell is read as a percentage', () => {
    const wb = new Workbook();
    for (const a of ['A1', 'A2', 'A3', 'A4', 'A5']) wb.setFormat(S, a, 'percent0');
    wb.setInput(S, 'A1', '20', 'fr');
    expect(wb.getValue(S, 'A1')).toBe(0.2);
    expect(wb.getDisplay(S, 'A1', 'fr')).toBe('20%');
    wb.setInput(S, 'A2', '0,5', 'fr'); // below 1: kept as is, shown 50%
    expect(wb.getValue(S, 'A2')).toBe(0.5);
    wb.setInput(S, 'A3', '1', 'fr');
    expect(wb.getValue(S, 'A3')).toBe(0.01);
    wb.setInput(S, 'A4', '13%', 'fr');
    expect(wb.getValue(S, 'A4')).toBe(0.13);
    wb.setInput(S, 'A5', '-20', 'fr'); // UNVERIFIED #56
    expect(wb.getValue(S, 'A5')).toBe(-0.2);
    wb.setFormat(S, 'B1', 'percent2');
    wb.setInput(S, 'B1', '12,5', 'fr');
    expect(wb.getValue(S, 'B1')).toBe(0.125);
  });
});
