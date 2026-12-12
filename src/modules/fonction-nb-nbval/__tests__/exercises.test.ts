import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { inscrits, notes, sansNote, sondage, texteVide } from '../exercises';

describe('fiche NB, NBVAL, NB.VIDE', () => {
  test('NB', () => {
    testExercise(notes, {
      accepts: ['=COUNT(B2:B9)', { input: '=NB(B2:B9)', language: 'fr' }],
      rejects: [{ input: '=COUNTA(B2:B9)', message: 'absent' }, { input: '5' }],
    });
  });
  test('NBVAL', () => {
    testExercise(inscrits, {
      accepts: ['=COUNTA(A2:A9)', { input: '=NBVAL(A2:A9)', language: 'fr' }],
      rejects: [{ input: '=COUNT(A2:A9)' }, { input: '=COUNTA(B2:B9)' }],
    });
  });
  test('NB.VIDE', () => {
    testExercise(sansNote, {
      accepts: ['=COUNTBLANK(B2:B9)', { input: '=NB.VIDE(B2:B9)', language: 'fr' }],
      rejects: [{ input: '=COUNTBLANK(A2:A9)' }, { input: '1' }],
    });
  });
  test('QCM', () => {
    testExercise(texteVide, { accepts: [['b']], rejects: [{ input: ['a'], message: 'formule' }] });
  });
  test('cas réel', () => {
    testExercise(sondage, {
      task: 0,
      accepts: ['=COUNT(B2:B10)'],
      rejects: [{ input: '=COUNTA(B2:B10)' }, { input: '=COUNT(B2:B9)' }],
    });
    testExercise(sondage, {
      task: 1,
      accepts: ['=COUNTBLANK(B2:B10)'],
      rejects: [{ input: '=COUNTBLANK(B2:B9)' }, { input: '=COUNTBLANK(B5:B10)' }],
    });
    testExercise(sondage, { task: 2, accepts: ['2'], rejects: [{ input: '4' }] });
  });
});
