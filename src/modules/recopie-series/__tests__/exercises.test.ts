import { describe, test } from 'vitest';
import { area, testExercise, type SheetStore } from '@sdk/testing';
import { formuleEnD5, jours, mois, nombreSeul, planning, recopierFormule, seriePas } from '../exercises';

const fill = (from: string, to: string) => (s: SheetStore) => {
  s.goTo(from);
  s.fill(area(to));
};
const typeAll = (range: string, text: string) => (s: SheetStore) => {
  s.goTo(range);
  s.commit(text, { all: true });
};

describe('recopier des formules et créer des séries', () => {
  test('recopier une formule', () => {
    testExercise(recopierFormule, {
      accepts: [
        fill('D2', 'D2:D10'),
        (s) => {
          s.goTo('D2');
          s.fillDoubleClick();
        },
      ],
      rejects: [{ input: typeAll('D3:D10', '=B3*C3'), message: 'poignée' }, { input: fill('D2', 'D2:D6') }],
    });
  });
  test('QCM formule en D5', () => {
    testExercise(formuleEnD5, { accepts: [['b']], rejects: [{ input: ['a'], message: 'décal' }] });
  });
  test('les mois', () => {
    testExercise(mois, {
      accepts: [fill('A2', 'A2:A13'), { input: fill('A2', 'A2:A13'), language: 'fr' }],
      rejects: [{ input: fill('A2', 'A2:A12'), message: 'douzième' }],
    });
  });
  test('série à pas constant', () => {
    testExercise(seriePas, {
      accepts: [fill('B2:B3', 'B2:B11')],
      rejects: [{ input: fill('B3', 'B3:B11') }],
    });
  });
  test('QCM nombre seul', () => {
    testExercise(nombreSeul, { accepts: [['a']], rejects: [{ input: ['b'], message: 'Ctrl' }] });
  });
  test('les jours vers la droite', () => {
    testExercise(jours, {
      accepts: [fill('B1', 'B1:H1'), { input: fill('B1', 'B1:H1'), language: 'fr' }],
      rejects: [{ input: fill('B1', 'B1:F1') }],
    });
  });
  test('défi : planning', () => {
    testExercise(planning, {
      task: 0,
      accepts: [fill('A2', 'A2:A6'), { input: fill('A2', 'A2:A6'), language: 'fr' }],
      rejects: [{ input: fill('A2', 'A2:A4') }],
    });
    testExercise(planning, {
      task: 1,
      accepts: ['=B2*C2'],
      rejects: [{ input: '=B2*C$2' }],
    });
    testExercise(planning, { task: 2, accepts: ['1 160', '1160', '1160 €'], rejects: [{ input: '232' }] });
  });
});
