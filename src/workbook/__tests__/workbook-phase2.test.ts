/** Workbook support for the simulator: typed errors, snapshots, batches, moves. */
import { describe, expect, test } from 'vitest';
import { Workbook } from '../workbook';
import { parseInput } from '../input';
import { ExcelError } from '../../engine/values';

const S = 'Sheet1';

describe('typed error values', () => {
  test.each([
    ['#N/A', 'en', 'NA'],
    ['#DIV/0!', 'fr', 'DIV0'],
    ['#VALEUR!', 'fr', 'VALUE'],
    ['#value!', 'en', 'VALUE'],
  ] as const)('%s (%s)', (raw, l, code) => {
    const p = parseInput(raw, l, 0);
    expect(p.kind === 'constant' && p.value instanceof ExcelError && p.value.code).toBe(code);
  });
  test('#SPILL! typed stays text', () => {
    expect(parseInput('#SPILL!', 'en', 0)).toEqual({ kind: 'constant', value: '#SPILL!' });
  });
  test('an error typed in a cell propagates', () => {
    const wb = new Workbook({ locale: 'en' });
    wb.setInput(S, 'A1', '#N/A', 'en');
    wb.setInput(S, 'A2', '=A1+1', 'en');
    expect((wb.getValue(S, 'A2') as ExcelError).code).toBe('NA');
  });
});

describe('snapshots and batches', () => {
  test('exportState / importState restore cells and names', () => {
    const wb = new Workbook({ locale: 'en' });
    wb.setInput(S, 'A1', '1', 'en');
    wb.defineName('X', S, 'A1');
    const state = wb.exportState();
    wb.setInput(S, 'A1', '5', 'en');
    wb.setInput(S, 'B1', '=X*2', 'en');
    wb.importState(state);
    expect(wb.getValue(S, 'A1')).toBe(1);
    expect(wb.getData(S, 'B1')).toBeUndefined();
    expect(wb.getName('x')).toBeDefined();
  });
  test('batch recalculates once', () => {
    const wb = new Workbook({ locale: 'en' });
    let notified = 0;
    wb.subscribe(() => notified++);
    wb.batch(() => {
      wb.setInput(S, 'A1', '1', 'en');
      wb.setInput(S, 'A2', '=A1+1', 'en');
    });
    expect(notified).toBe(1);
    expect(wb.getValue(S, 'A2')).toBe(2);
  });
  test('usedArea', () => {
    const wb = new Workbook({ locale: 'en' });
    expect(wb.usedArea(S)).toBeNull();
    wb.setInput(S, 'B2', '=SEQUENCE(2,2)', 'en');
    expect(wb.usedArea(S)).toEqual({ top: 1, left: 1, bottom: 2, right: 2 });
  });
});

describe('moveArea', () => {
  test('defined names follow the moved cells', () => {
    const wb = new Workbook({ locale: 'en' });
    wb.setInput(S, 'A1', '3', 'en');
    wb.defineName('Rate', S, 'A1');
    wb.setInput(S, 'B1', '=Rate*2', 'en');
    expect(wb.moveArea(S, { top: 0, left: 0, bottom: 0, right: 0 }, 4, 3).ok).toBe(true);
    expect(wb.getName('Rate')!.area).toEqual({ top: 4, left: 3, bottom: 4, right: 3 });
    expect(wb.getValue(S, 'B1')).toBe(6);
  });
  test('references from other sheets follow too', () => {
    const wb = new Workbook({ locale: 'en', sheets: ['Sheet1', 'Data'] });
    wb.setInput('Data', 'A1', '7', 'en');
    wb.setInput(S, 'A1', '=Data!A1', 'en');
    wb.moveArea('Data', { top: 0, left: 0, bottom: 0, right: 0 }, 2, 2);
    expect(wb.getFormula(S, 'A1', 'en')).toBe('=Data!C3');
  });
  test('spill references follow their anchor', () => {
    const wb = new Workbook({ locale: 'en' });
    wb.setInput(S, 'A1', '=SEQUENCE(2)', 'en');
    wb.setInput(S, 'C1', '=SUM(A1#)', 'en');
    wb.moveArea(S, { top: 0, left: 0, bottom: 0, right: 0 }, 0, 1);
    expect(wb.getFormula(S, 'C1', 'en')).toBe('=SUM(B1#)');
    expect(wb.getValue(S, 'C1')).toBe(3);
  });
  test('moving part of a spill range is refused', () => {
    const wb = new Workbook({ locale: 'en' });
    wb.setInput(S, 'A1', '=SEQUENCE(3)', 'en');
    expect(wb.moveArea(S, { top: 1, left: 0, bottom: 1, right: 0 }, 5, 5).ok).toBe(false);
  });
});
