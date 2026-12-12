import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { moyenneNotes, nbEleves, nbNotes, quizMoyenneVide, sommeAuto, totalVentes } from '../exercises';

describe('fonctions de base', () => {
  test('total des ventes', () => {
    testExercise(totalVentes, {
      accepts: ['=SUM(B2:B7)', { input: '=SOMME(B2:B7)', language: 'fr' }],
      rejects: [
        { input: '=B2+B3+B4+B5+B6+B7', diagnostic: 'function-missing' },
        { input: '=SUM(B2:B6)', diagnostic: 'shifted-range' },
        { input: '=SUM(B3:B7)', diagnostic: 'shifted-range' },
        { input: '7950', diagnostic: 'constant-not-formula' },
        { input: 'SUM(B2:B7)', diagnostic: 'missing-equals' },
      ],
    });
  });
  test('moyenne avec un absent', () => {
    testExercise(moyenneNotes, {
      accepts: ['=AVERAGE(B2:B7)'],
      rejects: [
        { input: '=SUM(B2:B7)/6', message: 'absent' },
        { input: '=SUM(B2:B7)/5', diagnostic: 'function-missing' },
      ],
    });
  });
  test('NB et NBVAL', () => {
    testExercise(nbNotes, {
      accepts: ['=COUNT(B2:B7)'],
      rejects: [{ input: '=COUNTA(B2:B7)', message: 'texte' }],
    });
    testExercise(nbEleves, {
      accepts: ['=COUNTA(A2:A7)'],
      rejects: [{ input: '=COUNT(A2:A7)', message: 'nombres' }],
    });
  });
  test('somme automatique', () => {
    testExercise(sommeAuto, {
      accepts: [
        (s) => {
          s.goTo('B8');
          s.commit(s.autosumText(), { action: 'autosum' });
        },
      ],
      rejects: [
        {
          input: (s) => {
            s.goTo('B8');
            s.commit('=SUM(B2:B7)');
          },
          message: 'Somme automatique',
        },
      ],
    });
  });
  test('quiz', () => {
    testExercise(quizMoyenneVide, {
      accepts: [['a']],
      rejects: [{ input: ['b'], message: 'ignore' }, { input: ['c'] }],
    });
  });
});
