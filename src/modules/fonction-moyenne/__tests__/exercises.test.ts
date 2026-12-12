import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { aucunNombre, bulletin, moyenneClasse, videOuZero } from '../exercises';

describe('fiche MOYENNE', () => {
  test('moyenne de la classe', () => {
    testExercise(moyenneClasse, {
      accepts: ['=AVERAGE(B2:B8)', { input: '=MOYENNE(B2:B8)', language: 'fr' }],
      rejects: [{ input: '=SUM(B2:B8)/7', message: 'absent' }, { input: '=AVERAGE(B2:B7)' }],
    });
  });
  test('QCM', () => {
    testExercise(videOuZero, { accepts: [['b']], rejects: [{ input: ['a'], message: 'vide' }] });
    testExercise(aucunNombre, { accepts: [['c']], rejects: [{ input: ['a'] }] });
  });
  test('cas réel', () => {
    testExercise(bulletin, { task: 0, accepts: ['=AVERAGE(B2:D2)'], rejects: [{ input: '=SUM(B2:D2)/3' }] });
    testExercise(bulletin, { task: 1, accepts: ['9,5', '9.5'], rejects: [{ input: '6,33' }] });
  });
});
