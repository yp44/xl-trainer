import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { deuxieme, meilleurTemps, podium, sansNombre } from '../exercises';

describe('fiche MIN, MAX, GRANDE.VALEUR, PETITE.VALEUR', () => {
  test('MIN', () => {
    testExercise(meilleurTemps, {
      accepts: ['=MIN(B2:B9)', '=SMALL(B2:B9,1)', { input: '=MIN(B2:B9)', language: 'fr' }],
      rejects: [{ input: '=MAX(B2:B9)', message: 'minimum' }, { input: '11.5' }],
    });
  });
  test('PETITE.VALEUR', () => {
    testExercise(deuxieme, {
      accepts: ['=SMALL(B2:B9,2)', { input: '=PETITE.VALEUR(B2:B9;2)', language: 'fr' }],
      rejects: [{ input: '=LARGE(B2:B9,2)', message: 'SMALL' }, { input: '=SMALL(B2:B9,3)' }],
    });
  });
  test('QCM', () => {
    testExercise(sansNombre, { accepts: [['a']], rejects: [{ input: ['b'] }] });
  });
  test('cas réel', () => {
    testExercise(podium, {
      task: 0,
      accepts: ['=SMALL($B$2:$B$9,D2)'],
      rejects: [{ input: '=SMALL(B2:B9,D2)' }, { input: '=SMALL($B$2:$B$9,1)' }],
    });
    testExercise(podium, {
      task: 1,
      accepts: ['=MAX(B2:B9)-MIN(B2:B9)', '=LARGE(B2:B9,1)-SMALL(B2:B9,1)'],
      rejects: [{ input: '=MAX(B2:B9)' }, { input: '=B7-B8' }],
    });
  });
});
