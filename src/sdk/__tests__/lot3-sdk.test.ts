/** SDK additions for the third batch of modules (D8, D10, D11, D12, I6). */
import { describe, expect, test } from 'vitest';
import { applySolution } from '../exercises/solution';
import { createSheetStore } from '../sheet';
import { parseArea } from '../../engine/address';
import { validateModuleDefinition } from '../validateModule';
import type { ManipulationExercise } from '../exercises/types';

const sheet = {
  rows: 6,
  cols: 3,
  cells: { A1: 'Ville', B1: 'Ventes', A2: 'Lyon', B2: 3, A3: 'Paris', B3: 5, A4: 'Lyon', B4: 1 },
};

describe('a solution can show a filter', () => {
  test('filter: keeps the listed values of a column', () => {
    const store = createSheetStore(sheet, { language: 'fr', features: { filter: true } });
    applySolution(store, [{ filter: { range: 'A1:B4', column: 'A', show: ['Lyon'] } }]);
    expect([2, 3, 4].map((r) => store.isRowHidden(r - 1))).toEqual([false, true, false]);
  });
  test('works when the exercise already has a filter, and with set and select', () => {
    const store = createSheetStore(sheet, { language: 'fr', features: { filter: true } });
    store.goTo('A1');
    store.toggleFilter();
    store.setColumnFilter(0, ['Paris']);
    applySolution(store, [
      { set: { C1: 'ok' } },
      { filter: { range: 'A1:B4', column: 'A', show: ['Lyon'] } },
      { select: 'B2' },
    ]);
    expect(store.isRowHidden(2)).toBe(true);
    expect(store.isRowHidden(1)).toBe(false);
    expect(store.activeAddress()).toBe('B2');
    expect(store.wb.getValue(store.sheet, 'C1')).toBe('ok');
  });
  test('a filter the student set on another column is replaced, not combined', () => {
    const store = createSheetStore(sheet, { language: 'fr', features: { filter: true } });
    store.goTo('A1');
    store.toggleFilter();
    store.setColumnFilter(1, ['5']);
    applySolution(store, [{ filter: { range: 'A1:B4', column: 'A', show: ['Lyon'] } }]);
    expect([1, 2, 3].map((r) => store.isRowHidden(r))).toEqual([false, true, false]);
  });
  test('a filter on another range is rebuilt on the solution range', () => {
    const store = createSheetStore(sheet, { language: 'fr', features: { filter: true } });
    store.selectArea(parseArea('B1:B4')!);
    store.toggleFilter();
    applySolution(store, [{ filter: { range: 'A1:B4', column: 'A', show: ['Lyon'] } }]);
    expect(store.filter?.area).toEqual(parseArea('A1:B4'));
    expect([1, 2, 3].map((r) => store.isRowHidden(r))).toEqual([false, true, false]);
  });
  test('validateModule checks the range and the column', () => {
    const ex = (filter: unknown): ManipulationExercise =>
      ({
        type: 'manipulation',
        id: 'f',
        title: 'F',
        sheet,
        features: { filter: true },
        checks: [{ kind: 'usedAction', action: 'filter' }],
        hints: ['h'],
        solution: { explanation: 'e', apply: [{ filter } as never] },
      }) as ManipulationExercise;
    const def = (e: ManipulationExercise) => ({
      id: 'm',
      steps: [{ kind: 'exercise', id: 'f', exercise: e }],
    });
    expect(validateModuleDefinition(def(ex({ range: 'A1:B4', column: 'A', show: ['Lyon'] })), 'm')).toEqual(
      [],
    );
    expect(
      validateModuleDefinition(def(ex({ range: 'A1:B4', column: 'C', show: ['Lyon'] })), 'm').join(),
    ).toMatch(/colonne/);
    expect(validateModuleDefinition(def(ex({ range: 'X', column: 'A', show: [] })), 'm').join()).toMatch(
      /plage/,
    );
  });
});
