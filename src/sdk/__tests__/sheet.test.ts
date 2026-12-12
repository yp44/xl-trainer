/** SheetSpec → workbook store, and sheet state serialization (drafts, sandbox). */
import { describe, expect, test } from 'vitest';
import { createSheetStore, isoToSerial, serializeWorkbook, restoreWorkbook } from '../sheet';
import { ExcelError } from '../../engine/values';

describe('createSheetStore', () => {
  const store = createSheetStore(
    {
      rows: 10,
      cols: 5,
      today: '2026-03-15',
      cells: {
        A1: 'Taux',
        B1: { v: 0.2, format: 'percent' },
        A2: 12,
        A3: true,
        B2: '=A2*(1+$B$1)',
        C1: { v: '2026-03-12', format: 'date' },
        C2: '=TODAY()',
        D1: { v: 'Total', bold: true, note: 'En-tête' },
        D2: '=Taux*100',
        E1: '12',
      },
      names: { Taux: 'Feuil1!$B$1' },
      locked: ['A1:A3'],
    },
    { language: 'fr' },
  );
  const wb = store.wb;
  const s = store.sheet;
  test('default sheet name and size', () => {
    expect(s).toBe('Feuil1');
    expect(store.rows).toBe(10);
    expect(store.cols).toBe(5);
  });
  test('values, canonical formulas, formats', () => {
    expect(wb.getValue(s, 'A2')).toBe(12);
    expect(wb.getValue(s, 'A3')).toBe(true);
    expect(wb.getValue(s, 'B2')).toBeCloseTo(14.4);
    expect(wb.getFormula(s, 'B2', 'fr')).toBe('=A2*(1+$B$1)');
    expect(store.cellInfo({ row: 0, col: 1 }).display).toBe('20%');
  });
  test('strings that are not formulas stay text', () => {
    expect(wb.getValue(s, 'E1')).toBe('12');
  });
  test('ISO dates become serial numbers with a date format', () => {
    expect(wb.getValue(s, 'C1')).toBe(isoToSerial('2026-03-12'));
    expect(store.cellInfo({ row: 0, col: 2 }).display).toBe('12/03/2026');
  });
  test('fixed today', () => {
    expect(wb.getValue(s, 'C2')).toBe(46096);
  });
  test('defined names', () => {
    expect(wb.getValue(s, 'D2')).toBeCloseTo(20);
  });
  test('bold and notes are decorations', () => {
    expect(store.decoration({ row: 0, col: 3 })).toEqual({ bold: true, note: 'En-tête' });
  });
  test('locked cells refuse edits', () => {
    store.selectCell({ row: 0, col: 0 });
    expect(store.commit('x').ok).toBe(false);
    store.selectCell({ row: 4, col: 0 });
    expect(store.commit('x').ok).toBe(true);
  });
  test('an invalid canonical formula throws (module error)', () => {
    expect(() => createSheetStore({ rows: 2, cols: 2, cells: { A1: '=SUM(' } }, { language: 'fr' })).toThrow(
      /A1/,
    );
  });
  test('extra sheets', () => {
    const st = createSheetStore(
      {
        rows: 3,
        cols: 3,
        cells: { A1: '=Data!A1*2' },
        extraSheets: [{ name: 'Data', rows: 3, cols: 3, cells: { A1: 4 } }],
      },
      { language: 'en' },
    );
    expect(st.wb.getValue(st.sheet, 'A1')).toBe(8);
    expect(st.sheet).toBe('Sheet1');
  });
});

describe('serialization', () => {
  test('round trip keeps formulas, values, errors and formats', () => {
    const st = createSheetStore(
      { rows: 5, cols: 3, cells: { A1: 1, A2: '=A1*2', A3: { v: 0.5, format: 'percent' }, B1: 'x' } },
      { language: 'en' },
    );
    st.wb.setInput(st.sheet, 'B2', '#N/A', 'en');
    const json = JSON.parse(JSON.stringify(serializeWorkbook(st.wb)));
    const other = createSheetStore({ rows: 5, cols: 3, cells: {} }, { language: 'en' });
    restoreWorkbook(other.wb, json);
    expect(other.wb.getValue(other.sheet, 'A2')).toBe(2);
    expect(other.wb.getFormula(other.sheet, 'A2', 'en')).toBe('=A1*2');
    expect(other.wb.getFormat(other.sheet, 'A3')).toBe('percent0');
    expect((other.wb.getValue(other.sheet, 'B2') as ExcelError).code).toBe('NA');
    expect(other.wb.getValue(other.sheet, 'B1')).toBe('x');
  });
  test('a corrupt draft is ignored', () => {
    const st = createSheetStore({ rows: 2, cols: 2, cells: { A1: 1 } }, { language: 'en' });
    expect(restoreWorkbook(st.wb, { nonsense: true })).toBe(false);
    expect(st.wb.getValue(st.sheet, 'A1')).toBe(1);
  });
});
