import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import type { SheetStore } from '@sdk/testing';
import { conversionDevises, corrigerAvecF4, prixTtc, quizMixte, tableMultiplication } from '../exercises';

const typeAll = (s: SheetStore, range: string, formula: string) => {
  s.goTo(range);
  s.commit(formula, { all: true });
};

describe('références relatives et absolues', () => {
  test('prix TTC', () => {
    testExercise(prixTtc, {
      accepts: ['=A4*(1+$B$1)', '=A4+A4*$B$1', '=A4*(1+B$1)', { input: '=A4*(1+$B$1)', language: 'fr' }],
      rejects: [
        { input: '=A4*(1+B1)', diagnostic: 'relative-should-be-absolute' },
        { input: '=A4*1.2', diagnostic: 'hardcoded-value' },
        { input: '=A4*(1+$B$1)+0' },
        { input: '=A4*$B$1' },
      ],
    });
  });
  test('corriger avec F4', () => {
    testExercise(corrigerAvecF4, {
      accepts: [
        (s) => {
          s.recordAction('f4');
          typeAll(s, 'B4:B8', '=A4*(1-$B$1)');
        },
      ],
      rejects: [
        { input: (s) => typeAll(s, 'B4:B8', '=A4*(1-$B$1)'), message: 'F4' },
        {
          input: (s) => {
            s.recordAction('f4');
            typeAll(s, 'B4:B8', '=A4*(1-B1)');
          },
        },
      ],
    });
  });
  test('table de multiplication', () => {
    testExercise(tableMultiplication, {
      accepts: ['=$A2*B$1', '=B$1*$A2'],
      rejects: [
        { input: '=A2*B1', diagnostic: 'custom', message: 'un seul $' },
        { input: '=$A$2*$B$1', diagnostic: 'custom', message: 'un seul $' },
        { input: '=$A2*$B1' },
      ],
    });
  });
  test('quiz', () => {
    testExercise(quizMixte, {
      accepts: [['b']],
      rejects: [{ input: ['a'], message: 'ligne' }, { input: ['c'] }],
    });
  });
  test('défi : conversion de devises', () => {
    testExercise(conversionDevises, {
      task: 0,
      accepts: ['=B5*$B$1', '=$B$1*B5'],
      rejects: [{ input: '=B5*B1', diagnostic: 'relative-should-be-absolute' }],
    });
    testExercise(conversionDevises, {
      task: 1,
      accepts: ['=B5*$B$2'],
      rejects: [{ input: '=B5*$B$1' }],
    });
    testExercise(conversionDevises, { task: 2, accepts: ['38,25', '38.25'], rejects: [{ input: '45' }] });
  });
});
