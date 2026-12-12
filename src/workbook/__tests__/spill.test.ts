/** Dynamic arrays: spilling and #SPILL! (docs/FONCTIONS.md §6, FILTER/SORT/UNIQUE). */
import { describe, expect, test } from 'vitest';
import { Workbook } from '../workbook';
import { ExcelError } from '../../engine/values';

const S = 'Sheet1';

function book(): Workbook {
  const wb = new Workbook();
  const rows: [string, number][] = [
    ['Nord', 100],
    ['Sud', 250],
    ['Nord', 300],
  ];
  rows.forEach(([r, v], i) => {
    wb.setValue(S, `A${i + 1}`, r);
    wb.setValue(S, `B${i + 1}`, v);
  });
  return wb;
}

describe('spilling', () => {
  test('an array result spills into neighbouring cells', () => {
    const wb = book();
    wb.setFormula(S, 'D1', '=UNIQUE(A1:A3)', 'en');
    expect(wb.getValue(S, 'D1')).toBe('Nord');
    expect(wb.getValue(S, 'D2')).toBe('Sud');
    expect(wb.getValue(S, 'D3')).toEqual({ kind: 'empty' });
    expect(wb.spillRange(S, 'D1')).toBe('D1:D2');
    expect(wb.spillAnchorOf(S, 'D2')).toBe('D1');
  });

  test('a range reference spills too', () => {
    const wb = book();
    wb.setFormula(S, 'D1', '=B1:B3*2', 'en');
    expect(wb.getValue(S, 'D3')).toBe(600);
  });

  test('blocked spill range gives #SPILL! and writes nothing', () => {
    const wb = book();
    wb.setValue(S, 'D2', 'x');
    wb.setFormula(S, 'D1', '=UNIQUE(A1:A3)', 'en');
    expect(wb.getValue(S, 'D1')).toEqual(new ExcelError('SPILL'));
    expect(wb.getValue(S, 'D2')).toBe('x');
    wb.clear(S, 'D2');
    expect(wb.getValue(S, 'D2')).toBe('Sud');
  });

  test('typing into a spilled cell blocks the spill', () => {
    const wb = book();
    wb.setFormula(S, 'D1', '=SORT(B1:B3)', 'en');
    expect(wb.getValue(S, 'D3')).toBe(300);
    wb.setValue(S, 'D3', 1);
    expect(wb.getValue(S, 'D1')).toEqual(new ExcelError('SPILL'));
  });

  test('spill range reference with #', () => {
    const wb = book();
    wb.setFormula(S, 'D1', '=UNIQUE(A1:A3)', 'en');
    wb.setFormula(S, 'E1', '=SUMIF(A1:A3,D1#,B1:B3)', 'en');
    expect(wb.getValue(S, 'E1')).toBe(400);
    expect(wb.getValue(S, 'E2')).toBe(250);
    wb.setFormula(S, 'F1', '=ROWS(D1#)', 'en');
    expect(wb.getValue(S, 'F1')).toBe(2);
  });

  test('# on a cell that does not spill gives #REF!', () => {
    const wb = book();
    wb.setFormula(S, 'F1', '=SUM(A1#)', 'en');
    expect(wb.getValue(S, 'F1')).toEqual(new ExcelError('REF'));
  });

  test('formulas reading spilled cells are updated when the source changes', () => {
    const wb = book();
    wb.setFormula(S, 'D1', '=SORT(B1:B3,1,-1)', 'en');
    wb.setFormula(S, 'F1', '=D2*10', 'en');
    expect(wb.getValue(S, 'F1')).toBe(2500);
    wb.setValue(S, 'B2', 50);
    expect(wb.getValue(S, 'F1')).toBe(1000);
  });

  test('two spills that collide', () => {
    const wb = book();
    wb.setFormula(S, 'D1', '=SEQUENCE(3)', 'en');
    wb.setFormula(S, 'D2', '=SEQUENCE(2)', 'en');
    // D2 has an input, so D1 cannot spill over it
    expect(wb.getValue(S, 'D1')).toEqual(new ExcelError('SPILL'));
    expect(wb.getValue(S, 'D3')).toBe(2);
  });

  test('1x1 array result is a plain value', () => {
    const wb = book();
    wb.setFormula(S, 'D1', '=FILTER(B1:B3,B1:B3>200,0)*1', 'en');
    expect(wb.getValue(S, 'D1')).toBe(250);
    expect(wb.getValue(S, 'D2')).toBe(300);
    wb.setFormula(S, 'E1', '=SORT(B2)', 'en');
    expect(wb.spillRange(S, 'E1')).toBeNull();
  });
});
