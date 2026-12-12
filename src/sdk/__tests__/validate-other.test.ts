/** Manipulation, challenge and quiz exercises (docs/MODULE_SDK.md §6.3–6.5). */
import { describe, expect, test } from 'vitest';
import type { ChallengeExercise, ManipulationExercise, QuizExercise } from '../exercises/types';
import { validateChallengeTask, validateManipulation, validateQuiz } from '../exercises/validate';
import { createSheetStore } from '../sheet';
import { parseAddress, parseArea } from '../../engine/address';

const common = { hints: [], solution: { explanation: '' } };
const p = (a: string) => parseAddress(a)!;

function manip(checks: ManipulationExercise['checks'], cells: Record<string, string | number> = {}) {
  const e: ManipulationExercise = {
    ...common,
    type: 'manipulation',
    id: 'm',
    title: 'M',
    instructions: '',
    sheet: { rows: 10, cols: 5, cells },
    features: { sort: true, filter: true, formats: true },
    checks,
  };
  return { e, store: createSheetStore(e.sheet, { language: 'en', features: e.features }) };
}

describe('manipulation checks', () => {
  test('selection', () => {
    const { e, store } = manip([{ kind: 'selection', range: 'B2:C3' }]);
    expect(validateManipulation(e, store).ok).toBe(false);
    store.selectArea(parseArea('B2:C3')!);
    expect(validateManipulation(e, store).ok).toBe(true);
  });
  test('values (constants and canonical formulas)', () => {
    const { e, store } = manip([{ kind: 'values', cells: { A1: 5, A2: '=A1*2' } }]);
    store.selectCell(p('A1'));
    store.commit('5');
    store.selectCell(p('A2'));
    store.commit('10');
    expect(validateManipulation(e, store).ok).toBe(true);
    store.commit('11');
    const r = validateManipulation(e, store);
    expect(r.ok).toBe(false);
    expect(r.wrongCells).toEqual(['A2']);
  });
  test('formulaShape: a fill of the same formula', () => {
    const { e, store } = manip([{ kind: 'formulaShape', range: 'C1:C3', like: '=B1*$A$1' }], {
      A1: 2,
      B1: 1,
      B2: 2,
      B3: 3,
    });
    store.selectCell(p('C1'));
    store.commit('=B1*$A$1');
    store.fill(parseArea('C1:C3')!);
    expect(validateManipulation(e, store).ok).toBe(true);
    store.selectCell(p('C3'));
    store.commit('=B3*A3');
    expect(validateManipulation(e, store).ok).toBe(false);
  });
  test('format', () => {
    const { e, store } = manip([{ kind: 'format', range: 'A1:A2', format: 'percent' }], {
      A1: 0.5,
      A2: 0.25,
    });
    store.selectArea(parseArea('A1:A2')!);
    expect(validateManipulation(e, store).ok).toBe(false);
    store.setFormat('percent0');
    expect(validateManipulation(e, store).ok).toBe(true);
  });
  test('sorted', () => {
    const { e, store } = manip(
      [{ kind: 'sorted', range: 'A1:B4', by: [{ col: 'B', order: 'desc' }], header: true }],
      {
        A1: 'Nom',
        B1: 'Score',
        A2: 'a',
        B2: 1,
        A3: 'b',
        B3: 3,
        A4: 'c',
        B4: 2,
      },
    );
    expect(validateManipulation(e, store).ok).toBe(false);
    store.sort([{ col: 1, order: 'desc' }], { area: parseArea('A1:B4')!, header: true });
    expect(validateManipulation(e, store).ok).toBe(true);
  });
  test('filtered', () => {
    const { e, store } = manip([{ kind: 'filtered', range: 'A1:A4', visibleRows: [2, 4] }], {
      A1: 'Ville',
      A2: 'Lyon',
      A3: 'Paris',
      A4: 'Lyon',
    });
    store.selectCell(p('A1'));
    store.toggleFilter();
    expect(validateManipulation(e, store).ok).toBe(false);
    store.setColumnFilter(0, ['Lyon']);
    expect(validateManipulation(e, store).ok).toBe(true);
  });
  test('usedAction', () => {
    const { e, store } = manip([{ kind: 'usedAction', action: 'fillHandle' }], { A1: 1 });
    expect(validateManipulation(e, store).ok).toBe(false);
    store.selectCell(p('A1'));
    store.fill(parseArea('A1:A3')!);
    expect(validateManipulation(e, store).ok).toBe(true);
  });
  test('custom check and custom message', () => {
    const { e, store } = manip([
      { kind: 'custom', id: 'c', check: (s) => ({ ok: s.value('A1') === 3, message: 'A1 doit valoir 3.' }) },
    ]);
    const r = validateManipulation(e, store);
    expect(r.ok).toBe(false);
    expect(r.feedback[0]!.message).toBe('A1 doit valoir 3.');
  });
  test('every check must pass', () => {
    const { e, store } = manip([
      { kind: 'values', cells: { A1: 1 } },
      { kind: 'selection', range: 'A1' },
    ]);
    store.selectCell(p('A1'));
    store.commit('1');
    store.selectCell(p('B2'));
    expect(validateManipulation(e, store).ok).toBe(false);
  });
});

describe('challenge tasks', () => {
  const e: ChallengeExercise = {
    ...common,
    type: 'challenge',
    id: 'c',
    title: 'Défi',
    instructions: '',
    context: 'Tu es commercial·e.',
    sheet: { rows: 5, cols: 4, cells: { A1: 10, A2: 20 } },
    tasks: [
      {
        kind: 'formula',
        instructions: 'Total en B1',
        hints: [],
        target: 'B1',
        expected: { formula: '=SUM(A1:A2)' },
      },
      {
        kind: 'manipulation',
        instructions: 'Sélectionne A1:A2',
        hints: [],
        checks: [{ kind: 'selection', range: 'A1:A2' }],
      },
      { kind: 'answer', question: 'Quel est le total ?', answer: 30 },
      { kind: 'answer', question: 'Quelle région ?', answer: 'Nord' },
    ],
  };
  test('formula task', () => {
    const store = createSheetStore(e.sheet, { language: 'en' });
    store.selectCell(p('B1'));
    store.commit('=A1+A2');
    expect(validateChallengeTask(e, 0, store).ok).toBe(true);
  });
  test('manipulation task', () => {
    const store = createSheetStore(e.sheet, { language: 'en' });
    store.selectArea(parseArea('A1:A2')!);
    expect(validateChallengeTask(e, 1, store).ok).toBe(true);
  });
  test('answer task: numbers in the student language, text without case', () => {
    const store = createSheetStore(e.sheet, { language: 'fr' });
    expect(validateChallengeTask(e, 2, store, '30').ok).toBe(true);
    expect(validateChallengeTask(e, 2, store, '30,0').ok).toBe(true);
    expect(validateChallengeTask(e, 2, store, '31').ok).toBe(false);
    expect(validateChallengeTask(e, 3, store, ' nord ').ok).toBe(true);
  });
});

describe('quiz', () => {
  const q: QuizExercise = {
    ...common,
    type: 'quiz',
    id: 'q',
    title: 'Q',
    question: 'Que vaut =-2^2 ?',
    choices: [
      { id: 'a', label: '-4', feedback: 'Le signe moins passe avant la puissance.' },
      { id: 'b', label: '4' },
    ],
    correct: ['b'],
  };
  test('right answer', () => {
    expect(validateQuiz(q, ['b']).ok).toBe(true);
  });
  test('wrong answer shows the choice feedback', () => {
    const r = validateQuiz(q, ['a']);
    expect(r.ok).toBe(false);
    expect(r.feedback.map((f) => f.message)).toContain('Le signe moins passe avant la puissance.');
  });
  test('nothing selected', () => {
    expect(validateQuiz(q, []).feedback[0]!.message).toMatch(/Choisis/);
  });
  test('multiple answers must all be selected', () => {
    const m = { ...q, multiple: true, correct: ['a', 'b'] };
    expect(validateQuiz(m, ['a']).ok).toBe(false);
    expect(validateQuiz(m, ['b', 'a']).ok).toBe(true);
  });
});
