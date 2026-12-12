import { describe, expect, test } from 'vitest';
import { area, testExercise, type SheetStore } from '@sdk/testing';
import { VENTES } from '../data';
import {
  challengeClassement,
  filtreMasque,
  filtreSud,
  triDecroissant,
  triDeuxCles,
  uneColonne,
} from '../exercises';

type Key = { col: number; order: 'asc' | 'desc' };
const sort =
  (...keys: Key[]) =>
  (s: SheetStore) => {
    s.goTo('B3');
    const a = s.sortArea();
    if (!a.ok) throw new Error(a.message);
    expect(s.guessHeader(a.area)).toBe(true);
    expect(s.sort(keys, { area: a.area, header: true }).ok).toBe(true);
  };
const filter = (col: number, labels: string[]) => (s: SheetStore) => {
  s.goTo('A1');
  if (!s.filter) expect(s.toggleFilter().ok).toBe(true);
  expect(s.setColumnFilter(col, labels).ok).toBe(true);
};
const all =
  (...steps: ((s: SheetStore) => void)[]) =>
  (s: SheetStore) =>
    steps.forEach((f) => f(s));

describe('trier et filtrer', () => {
  test('tri décroissant', () => {
    testExercise(triDecroissant, {
      accepts: [sort({ col: 3, order: 'desc' })],
      rejects: [
        { input: sort({ col: 3, order: 'asc' }), message: 'décroissant' },
        {
          input: (s) => {
            // Typing the amounts in order without moving the rows is not a sort.
            const sorted = VENTES.map((v) => v[3]).sort((a, b) => b - a);
            sorted.forEach((m, i) => {
              s.goTo(`D${i + 2}`);
              s.commit(String(m));
            });
          },
        },
      ],
    });
  });
  test('tri sur deux colonnes', () => {
    testExercise(triDeuxCles, {
      accepts: [
        sort({ col: 1, order: 'asc' }, { col: 0, order: 'asc' }),
        // Two stable sorts, the second key first, give the same order.
        all(sort({ col: 0, order: 'asc' }), sort({ col: 1, order: 'asc' })),
      ],
      rejects: [{ input: sort({ col: 1, order: 'asc' }), message: 'vendeurs' }],
    });
  });
  test('QCM une seule colonne', () => {
    testExercise(uneColonne, { accepts: [['b']], rejects: [{ input: ['a'] }] });
  });
  test('le tri partiel est refusé par le simulateur', () => {
    testExercise(triDecroissant, {
      rejects: [
        {
          input: (s) => {
            s.selectArea(area('D2:D11'));
            expect(s.sortArea().ok).toBe(false);
          },
        },
      ],
    });
  });
  test('filtre Sud', () => {
    testExercise(filtreSud, {
      accepts: [filter(1, ['Sud'])],
      rejects: [{ input: filter(1, ['Sud', 'Nord']) }, { input: filter(0, ['Lucas']) }],
    });
  });
  test('QCM filtre et somme', () => {
    testExercise(filtreMasque, { accepts: [['b']], rejects: [{ input: ['a'], message: 'SOMME' }] });
  });
  test('défi : classement du Nord', () => {
    testExercise(challengeClassement, { task: 0, accepts: [sort({ col: 3, order: 'desc' })] });
    testExercise(challengeClassement, {
      task: 1,
      accepts: [all(sort({ col: 3, order: 'desc' }), filter(1, ['Nord']))],
      rejects: [{ input: filter(1, ['Nord']), message: 'ordre' }],
    });
    testExercise(challengeClassement, { task: 2, accepts: ['Léa', 'léa'], rejects: [{ input: 'Camille' }] });
  });
});
