import { describe, expect, test } from 'vitest';
import { area, testExercise, type SheetStore } from '@sdk/testing';
import { budgetTrimestre, pourquoiAbsolue } from '../exercises';

const sortByName = (s: SheetStore) => {
  s.goTo('B3');
  const a = s.sortArea();
  if (!a.ok) throw new Error(a.message);
  expect(a.area).toEqual(area('A1:F7'));
  expect(s.sort([{ col: 0, order: 'asc' }], { area: a.area, header: true }).ok).toBe(true);
};
const format = (range: string, f: string) => (s: SheetStore) => {
  s.selectArea(area(range));
  expect(s.setFormat(f).ok).toBe(true);
};
const all =
  (...steps: ((s: SheetStore) => void)[]) =>
  (s: SheetStore) =>
    steps.forEach((f) => f(s));

describe('projet débutant', () => {
  test('QCM référence absolue', () => {
    testExercise(pourquoiAbsolue, { accepts: [['b']], rejects: [{ input: ['a'], message: 'E10' }] });
  });
  test('défi : tri', () => {
    testExercise(budgetTrimestre, {
      task: 0,
      accepts: [sortByName],
      rejects: [
        {
          input: (s) => {
            s.goTo('B3');
            s.sort([{ col: 0, order: 'desc' }], { header: true });
          },
        },
      ],
    });
  });
  test('défi : formules', () => {
    testExercise(budgetTrimestre, {
      task: 1,
      accepts: ['=SUM(B2:D2)', { input: '=SOMME(B2:D2)', language: 'fr' }],
      rejects: [{ input: '=B2+C2+D2' }, { input: '=SUM(B$2:D$2)' }],
    });
    testExercise(budgetTrimestre, { task: 2, accepts: ['=SUM(B2:B7)'], rejects: [{ input: '=SUM(B2:B6)' }] });
    testExercise(budgetTrimestre, {
      task: 3,
      accepts: ['=E2/$E$9', '=E2/E$9'],
      rejects: [{ input: '=E2/E9' }, { input: '=E2/4410' }],
    });
  });
  test('défi : formats et réponse', () => {
    testExercise(budgetTrimestre, {
      task: 4,
      accepts: [all(format('B2:E9', 'currency'), format('F2:F7', 'percent0'))],
      rejects: [{ input: format('F2:F7', 'percent0') }, { input: format('B2:E9', 'currency') }],
    });
    testExercise(budgetTrimestre, { task: 5, accepts: ['325', '325 €'], rejects: [{ input: '4410' }] });
  });
  test('after the formulas, sorting is refused with an explanation', () => {
    testExercise(budgetTrimestre, {
      task: 0,
      rejects: [
        {
          input: (s) => {
            s.goTo('E2');
            s.commit('=SUM(B2:D2)');
            s.goTo('B3');
            const r = s.sort([{ col: 0, order: 'asc' }], { header: true });
            expect(r).toMatchObject({ ok: false, message: expect.stringMatching(/formules/) });
          },
        },
      ],
    });
  });
});
