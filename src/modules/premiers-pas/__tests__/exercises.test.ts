import { describe, expect, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { validateModuleDefinition } from '@sdk/validateModule';
import manifest from '../manifest';
import definition from '../index';
import { quizEgal, totalVentes } from '../exercises';

describe('premiers-pas', () => {
  test('the definition is valid', () => {
    expect(validateModuleDefinition(definition, manifest.id)).toEqual([]);
  });
  test('total des ventes', () => {
    testExercise(totalVentes, {
      accepts: ['=SUM(B2:B4)', '=B2+B3+B4', { input: '=SOMME(B2:B4)', language: 'fr' }],
      rejects: [
        { input: '=75', diagnostic: 'hardcoded-value' },
        { input: '75', diagnostic: 'constant-not-formula' },
        { input: '=SUM(B2:B3)' },
        { input: '=B2+B3+30' },
      ],
    });
  });
  test('quiz', () => {
    testExercise(quizEgal, {
      accepts: [['b']],
      rejects: [{ input: ['a'], message: 'texte' }, { input: ['c'] }],
    });
  });
});
