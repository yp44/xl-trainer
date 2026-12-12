/** Phase 3 review findings (PR 4): validators, module checks, sheet restore, decorations. */
import { describe, expect, test } from 'vitest';
import { parseArea } from '../../engine/address';
import { createSheetStore, restoreWorkbook, serializeWorkbook } from '../sheet';
import { validateFormula, validateManipulation } from '../exercises/validate';
import { validateModuleDefinition } from '../validateModule';
import { defineModule } from '../module';
import type { FormulaExercise, ManipulationExercise } from '../exercises/types';

const area = (a: string) => parseArea(a)!;

function typed(spec: FormulaExercise['sheet'], target: string, input: string, lang: 'fr' | 'en' = 'en') {
  const store = createSheetStore(spec, { language: lang });
  store.selectArea(area(target));
  const r = store.commit(input, { all: true });
  if (!r.ok) throw new Error(r.message);
  return store;
}

describe('drafts survive a function language change (finding 1)', () => {
  test('a French draft restores into an English store, on the visible sheet', () => {
    const spec = { rows: 4, cols: 2, cells: { A1: 1, A2: 2 } };
    const fr = createSheetStore(spec, { language: 'fr' });
    fr.wb.setInput(fr.sheet, 'A3', '=SOMME(A1:A2)', 'fr');
    const draft = serializeWorkbook(fr.wb);
    const en = createSheetStore(spec, { language: 'en' });
    expect(restoreWorkbook(en.wb, draft)).toBe(true);
    expect(en.wb.getValue(en.sheet, 'A1')).toBe(1);
    expect(en.wb.getValue(en.sheet, 'A3')).toBe(3);
    expect(en.wb.sheetNames()).toEqual(['Sheet1']);
  });
});

describe('formula validation', () => {
  const sheet = { rows: 6, cols: 3, cells: { A1: 100, A2: 50 } };
  test('a correct Excel error is accepted (finding 9)', () => {
    const s = { rows: 4, cols: 2, cells: { A1: 1, A2: 0 } };
    const task = { target: 'A3', expected: { formula: '=A1/A2' } };
    expect(validateFormula(task, typed(s, 'A3', '=A1/A2')).ok).toBe(true);
    expect(validateFormula(task, typed(s, 'A3', '=1/0')).feedback[0]!.code).toBe('hardcoded-value');
    expect(validateFormula(task, typed(s, 'A3', '=A1+A2')).ok).toBe(false);
  });
  test('a formula without references is a hardcoded value, even without perturbation (finding 10)', () => {
    const task = { target: 'A3', expected: { formula: '=A1+A2' } };
    const r = validateFormula(task, typed(sheet, 'A3', '=150'));
    expect(r.ok).toBe(false);
    expect(r.feedback.map((f) => f.code)).toContain('hardcoded-value');
  });
  test('changing the starting data is refused when the spec is given (finding 10)', () => {
    const task = { target: 'A3', expected: { formula: '=A1+A2' } };
    const store = typed(sheet, 'A3', '=A1+A2');
    store.wb.setValue(store.sheet, 'A1', 0);
    expect(validateFormula(task, store).ok).toBe(true);
    const r = validateFormula(task, store, { spec: sheet });
    expect(r.ok).toBe(false);
    expect(r.wrongCells).toEqual(['A1']);
  });
  test('expected values with a date spec (finding 7)', () => {
    const s = { rows: 3, cols: 2, cells: { A1: { v: '2024-01-01', format: 'date' as const } } };
    const task = { target: 'A2', expected: { values: { A2: { v: '2024-01-02', format: 'date' as const } } } };
    expect(validateFormula(task, typed(s, 'A2', '=A1+1')).ok).toBe(true);
  });
  test('a lone word typed as text is not "missing =" (finding 20)', () => {
    const task = { target: 'A3', expected: { formula: '=A1+A2' } };
    const r = validateFormula(task, typed(sheet, 'A3', 'Total'));
    expect(r.feedback[0]!.code).toBe('constant-not-formula');
    const r2 = validateFormula(task, typed(sheet, 'A3', 'A1+A2'));
    expect(r2.feedback[0]!.code).toBe('missing-equals');
  });
});

describe('manipulation checks', () => {
  const sheet = {
    rows: 6,
    cols: 2,
    cells: { A1: 'Nom', B1: 'Âge', A2: 'Zoé', B2: 30, A3: 'Ali', B3: 20, A4: 'Max', B4: 25 },
  };
  const ex: ManipulationExercise = {
    type: 'manipulation',
    id: 'tri',
    title: 'Trier',
    hints: [],
    solution: { explanation: '' },
    sheet,
    features: { sort: true },
    checks: [{ kind: 'sorted', range: 'A1:B4', by: [{ col: 'A', order: 'asc' }], header: true }],
  };
  test('a real sort passes', () => {
    const store = createSheetStore(sheet, { language: 'fr', features: { sort: true } });
    expect(store.sort([{ col: 0, order: 'asc' }], { area: area('A1:B4'), header: true }).ok).toBe(true);
    expect(validateManipulation(ex, store).ok).toBe(true);
  });
  test('sorting one column alone (rows broken) fails (finding 8)', () => {
    const store = createSheetStore(sheet, { language: 'fr', features: { sort: true } });
    store.sort([{ col: 0, order: 'asc' }], { area: area('A1:A4'), header: true });
    expect(validateManipulation(ex, store).ok).toBe(false);
  });
  test('emptying the range fails (finding 8)', () => {
    const store = createSheetStore(sheet, { language: 'fr' });
    store.selectArea(area('A2:B4'));
    store.clearSelection();
    expect(validateManipulation(ex, store).ok).toBe(false);
  });
});

describe('module definition checks', () => {
  const Expl = () => null;
  const withTarget = (target: string, expected: FormulaExercise['expected']) =>
    defineModule({
      id: 'm',
      steps: [
        { kind: 'explanation', id: 'e', title: 'E', Component: Expl },
        {
          kind: 'exercise',
          id: 'x',
          exercise: {
            type: 'formula',
            id: 'x',
            title: 'X',
            hints: [],
            solution: { explanation: '' },
            sheet: { rows: 5, cols: 2, cells: { A1: 1, A2: 2 } },
            target,
            expected,
          },
        },
      ],
    });
  test('a range target is valid (finding 2)', () => {
    expect(validateModuleDefinition(withTarget('B1:B2', { formula: '=A1*2' }), 'm')).toEqual([]);
  });
  test('expected values must cover the target exactly (finding 6)', () => {
    expect(validateModuleDefinition(withTarget('B1:B2', { values: { B1: 2 } }), 'm').join(' ')).toMatch(/B2/);
    expect(validateModuleDefinition(withTarget('B1:B2', { values: { B1: 2, B2: 4 } }), 'm')).toEqual([]);
  });
});

describe('decorated cells (findings 16 and 17)', () => {
  const sheet = {
    rows: 6,
    cols: 2,
    cells: {
      A1: { v: 'Nom', bold: true },
      B1: { v: 'Âge', bold: true },
      A2: 'Zoé',
      B2: 30,
      A3: 'Ali',
      B3: 20,
    },
    locked: ['A1:B1'],
  };
  test('sorting below a locked header works', () => {
    const store = createSheetStore(sheet, { language: 'fr', features: { sort: true } });
    expect(store.sort([{ col: 0, order: 'asc' }], { area: area('A1:B3'), header: true }).ok).toBe(true);
    expect(store.wb.getValue(store.sheet, 'A2')).toBe('Ali');
    expect(store.decoration({ row: 0, col: 0 })?.bold).toBe(true);
  });
  test('copying, filling or pasting over bold cells is refused rather than losing the bold', () => {
    const bold = { ...sheet, cells: { ...sheet.cells, A4: { v: 'Total', bold: true } }, locked: [] };
    const store = createSheetStore(bold, { language: 'fr' });
    store.selectArea(area('A4'));
    expect(store.copy().ok).toBe(false);
    store.selectArea(area('A2'));
    expect(store.copy().ok).toBe(true);
    store.selectArea(area('A4'));
    expect(store.paste().ok).toBe(false);
    store.selectArea(area('A3'));
    expect(store.fill(area('A3:A4')).ok).toBe(false);
    expect(store.wb.getValue(store.sheet, 'A4')).toBe('Total');
  });
});
