/** SDK additions for the fourth batch of modules (I3, I4, I11, I12). */
import { describe, expect, test } from 'vitest';
import { testExercise } from '../testing';
import { applyCells, createSheetStore } from '../sheet';
import type { FormulaExercise } from '../exercises/types';

const regions: FormulaExercise = {
  type: 'formula',
  id: 'regions',
  title: 'Régions',
  instructions: 'Liste des régions sans doublon en D2.',
  sheet: {
    rows: 8,
    cols: 5,
    cells: { A1: 'Région', A2: 'Nord', A3: 'Sud', A4: 'Nord', A5: 'Est', A6: 'Sud' },
  },
  target: 'D2',
  expected: { formula: '=UNIQUE(A2:A6)' },
  hints: ['h'],
  solution: { explanation: 'e', apply: [{ set: { D2: '=UNIQUE(A2:A6)' } }] },
};

describe('a dynamic array result is compared on its whole spill range', () => {
  test('the same first value is not enough', () => {
    testExercise(regions, {
      accepts: ['=UNIQUE(A2:A6)', '=UNIQUE(A2:A6,FALSE,FALSE)'],
      rejects: [
        { input: '=A2' }, // only the first value
        { input: '=A2:A6' }, // duplicates kept: longer spill
      ],
    });
  });
  test('a spill with a wrong value further down is rejected', () => {
    testExercise(regions, {
      rejects: [{ input: '=SORT(UNIQUE(A2:A6))' }, { input: '=UNIQUE(A2:A6,FALSE,TRUE)' }],
    });
  });
});

describe('a formula cell can carry a date or time format', () => {
  test('the formula is kept and the format applied', () => {
    const s = createSheetStore(
      {
        rows: 3,
        cols: 3,
        cells: {
          A1: { v: '2026-01-12', format: 'date' },
          B1: { v: '=EOMONTH(A1,0)', format: 'date' },
          C1: { v: '=A1-INT(A1)+0.5', format: 'time' },
        },
      },
      { language: 'fr' },
    );
    expect(s.wb.getDisplay(s.sheet, 'B1', 'fr')).toBe('31/01/2026');
    expect(s.wb.getValue(s.sheet, 'C1')).toBe(0.5);
  });
});

describe('an empty string in a cell spec clears the cell', () => {
  test('a spill blocked by a cell is freed by a solution that empties it', () => {
    const s = createSheetStore(
      { rows: 4, cols: 2, cells: { A1: '=SEQUENCE(3)', A2: 'x' } },
      { language: 'fr' },
    );
    expect(s.wb.getDisplay(s.sheet, 'A1', 'fr')).toBe('#PROPAGATION!');
    applyCells(s.wb, s.sheet, { A2: '' });
    expect(s.wb.getValue(s.sheet, 'A3')).toBe(3);
  });
});
