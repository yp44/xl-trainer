import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { texteDansPlage, totalFaux, totalGeneral, totalMagasin } from '../exercises';

describe('fiche SOMME', () => {
  test('total du magasin', () => {
    testExercise(totalMagasin, {
      accepts: ['=SUM(B2:B7)', { input: '=SOMME(B2:B7)', language: 'fr' }],
      rejects: [{ input: '=SUM(B2:B6)' }, { input: '=B2+B3+B4+B5+B6+B7' }, { input: '7575' }],
    });
  });
  test('deux plages', () => {
    testExercise(totalGeneral, {
      accepts: ['=SUM(B2:C7)', '=SUM(B2:B7,C2:C7)', '=SUM(B2:B7)+SUM(C2:C7)'],
      rejects: [{ input: '=SUM(B2:B7)' }, { input: '=SUM(B2:C6)' }],
    });
  });
  test('QCM', () => {
    testExercise(texteDansPlage, { accepts: [['b']], rejects: [{ input: ['a'], message: 'ignoré' }] });
  });
  test('cas réel', () => {
    testExercise(totalFaux, {
      task: 0,
      accepts: [
        (s) => {
          s.goTo('B4');
          s.commit('64');
        },
      ],
      rejects: [
        {
          input: (s) => {
            s.goTo('B4');
            s.commit("'64");
          },
        },
      ],
    });
    testExercise(totalFaux, { task: 1, accepts: ['311'], rejects: [{ input: '247' }] });
  });
});
