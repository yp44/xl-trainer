/** More workbook behaviours: formula bar text, display, sheets, whole-column ranges, copies. */
import { describe, expect, test } from 'vitest';
import { Workbook } from '../workbook';
import { shiftTokens } from '../refAdjust';
import { parseFormula, printFormula } from '../../engine/formula';
import { ExcelError } from '../../engine/values';

const S = 'Sheet1';

describe('formula bar text (getEditText)', () => {
  const wb = new Workbook({ today: 46096 });
  wb.setInput(S, 'A1', '1,5', 'fr');
  wb.setInput(S, 'A2', '15/03/2026', 'fr');
  wb.setInput(S, 'A3', '15%', 'fr');
  wb.setInput(S, 'A4', "'123", 'fr');
  wb.setInput(S, 'A5', 'VRAI', 'fr');
  wb.setInput(S, 'A6', '14:30', 'fr');
  wb.setInput(S, 'A7', '=A1*2', 'fr');
  wb.setInput(S, 'A8', 'abc', 'fr');
  wb.setInput(S, 'A9', "'=x", 'fr');
  test.each([
    ['A1', '1,5'],
    ['A2', '15/03/2026'],
    ['A3', '15%'],
    ['A4', "'123"],
    ['A5', 'VRAI'],
    ['A6', '14:30:00'],
    ['A7', '=A1*2'],
    ['A8', 'abc'],
    ['A9', "'=x"],
    ['B1', ''],
  ])('%s → %s', (a, t) => expect(wb.getEditText(S, a, 'fr')).toBe(t));
  test('English edit text', () => {
    expect(wb.getEditText(S, 'A2', 'en')).toBe('3/15/2026');
    expect(wb.getEditText(S, 'A1', 'en')).toBe('1.5');
  });
});

describe('display', () => {
  test('automatic date format for TODAY and DATE', () => {
    const wb = new Workbook({ today: 46096 });
    wb.setFormula(S, 'A1', '=TODAY()', 'en');
    wb.setFormula(S, 'A2', '=DATE(2026,1,1)', 'en');
    expect(wb.getFormat(S, 'A1')).toBe('shortDate');
    expect(wb.getDisplay(S, 'A1', 'fr')).toBe('15/03/2026');
    expect(wb.getDisplay(S, 'A2', 'en')).toBe('1/1/2026');
  });
  test('an invalid stored format falls back to General', () => {
    const wb = new Workbook();
    wb.setValue(S, 'A1', 2);
    wb.setFormat(S, 'A1', '[Red]0');
    expect(wb.getDisplay(S, 'A1', 'en')).toBe('2');
  });
  test('setting General on an empty cell keeps it empty', () => {
    const wb = new Workbook();
    wb.setFormat(S, 'A1', 'general');
    expect(wb.getData(S, 'A1')).toBeUndefined();
  });
  test('errors and booleans', () => {
    const wb = new Workbook();
    wb.setFormula(S, 'A1', '=1/0', 'en');
    wb.setValue(S, 'A2', true);
    expect(wb.getDisplay(S, 'A1', 'fr')).toBe('#DIV/0!');
    expect(wb.getDisplay(S, 'A2', 'fr')).toBe('VRAI');
  });
});

describe('sheets and names', () => {
  test('sheet names are case-insensitive', () => {
    const wb = new Workbook({ sheets: ['Feuil1', 'Data'] });
    wb.setValue('data', 'A1', 3);
    wb.setFormula('Feuil1', 'A1', '=DATA!A1+1', 'en');
    expect(wb.getValue('Feuil1', 'A1')).toBe(4);
    expect(wb.sheetNames()).toEqual(['Feuil1', 'Data']);
    expect(wb.hasSheet('feuil1')).toBe(true);
    expect(() => wb.setValue('Nope', 'A1', 1)).toThrow();
    expect(() => wb.getValue('Feuil1', 'ZZZZ1')).toThrow();
  });
  test('unknown name gives #NAME?, invalid name reference throws', () => {
    const wb = new Workbook();
    wb.setFormula(S, 'A1', '=Taux*2', 'en');
    expect(wb.getValue(S, 'A1')).toEqual(new ExcelError('NAME'));
    expect(() => wb.defineName('X', S, 'nope')).toThrow();
  });
  test('whole-column ranges', () => {
    const wb = new Workbook();
    wb.setValue(S, 'B1', 1);
    wb.setValue(S, 'B5', 4);
    wb.setFormula(S, 'D1', '=SUM(B:B)', 'en');
    wb.setFormula(S, 'D2', '=SUM(1:1)', 'en');
    expect(wb.getValue(S, 'D1')).toBe(5);
    expect(wb.getValue(S, 'D2')).toBe(6); // B1 + D1 (row 1)
  });
  test('copying an empty cell clears the target', () => {
    const wb = new Workbook();
    wb.setValue(S, 'B1', 1);
    wb.copyCell(S, 'A1', S, 'B1');
    expect(wb.getData(S, 'B1')).toBeUndefined();
  });
  test('subscribe is notified on every change', () => {
    const wb = new Workbook();
    let n = 0;
    const off = wb.subscribe(() => n++);
    wb.setValue(S, 'A1', 1);
    wb.setFormat(S, 'A1', 'number2');
    off();
    wb.setValue(S, 'A1', 2);
    expect(n).toBe(2);
    expect(wb.getVersion()).toBeGreaterThan(0);
  });
  test('engine never shows an internal error as a value', () => {
    const wb = new Workbook({ locale: 'en' });
    wb.setInput(S, 'A1', '+', 'en');
    expect(wb.getValue(S, 'A1')).toBe('+');
  });
});

describe('reference adjustment of whole rows and columns', () => {
  const shift = (f: string, dr: number, dc: number) => {
    const r = parseFormula(f, 'en');
    if (!r.ok) throw new Error(r.error.message);
    return printFormula(shiftTokens(r.tokens, dr, dc), 'en');
  };
  test.each([
    ['=SUM(B:C)', 0, 1, '=SUM(C:D)'],
    ['=SUM($B:C)', 0, 1, '=SUM($B:D)'],
    ['=SUM(2:3)', 1, 0, '=SUM(3:4)'],
    ['=SUM(2:$3)', 2, 0, '=SUM($3:4)'],
    ['=SUM(A:A)', 0, -1, '=SUM(#REF!)'],
    ['=SUM(1:1)', -1, 0, '=SUM(#REF!)'],
    ['=SUM(A1:B2)', -1, 0, '=SUM(#REF!)'],
    ['="a"&A1', 1, 0, '="a"&A2'],
  ])('%s shifted by (%d,%d) → %s', (f, dr, dc, out) => expect(shift(f, dr, dc)).toBe(out));
});
