import { describe, expect, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { grossesVentes, joker, nbNord, nordMars, quizNonVide, tableauDeBord, totalNord } from '../exercises';

describe('calculs conditionnels', () => {
  test('nombre de ventes du Nord', () => {
    testExercise(nbNord, {
      accepts: [
        '=COUNTIF(A2:A13,"Nord")',
        '=COUNTIF(A2:A13,"nord")',
        { input: '=NB.SI(A2:A13;"Nord")', language: 'fr' },
      ],
      rejects: [{ input: '=3', diagnostic: 'hardcoded-value' }, { input: '=COUNTIF(A2:A12,"Nord")' }],
    });
  });
  test('total du Nord', () => {
    testExercise(totalNord, {
      accepts: ['=SUMIF(A2:A13,"Nord",D2:D13)', '=SUMIFS(D2:D13,A2:A13,"Nord")'],
      rejects: [{ input: '=SUMIF(D2:D13,"Nord",A2:A13)', message: 'inversé' }, { input: '=SUM(D2:D13)' }],
    });
  });
  test('ventes de plus de 1 000', () => {
    testExercise(grossesVentes, {
      accepts: ['=SUMIF(D2:D13,">1000")'],
      rejects: [{ input: '=SUMIF(D2:D13,">=1000")' }, { input: '=SUMIF(D2:D13,"<1000")' }],
    });
  });
  test('Nord en mars', () => {
    testExercise(nordMars, {
      accepts: ['=SUMIFS(D2:D13,A2:A13,"Nord",C2:C13,"Mars")', '=SUMIFS(D2:D13,C2:C13,"Mars",A2:A13,"Nord")'],
      rejects: [{ input: '=SUMIF(A2:A13,"Nord",D2:D13)' }, { input: '=SUMIFS(D2:D13,A2:A13,"Nord")' }],
    });
  });
  test('joker', () => {
    testExercise(joker, {
      accepts: ['=COUNTIF(A2:A11,"M*")'],
      rejects: [{ input: '=COUNTIF(A2:A11,"M")', message: 'joker' }],
    });
  });
  test('quiz', () => {
    testExercise(quizNonVide, {
      accepts: [['a']],
      rejects: [{ input: ['b'], message: 'vides' }, { input: ['c'] }],
    });
  });
  test('défi : tableau de bord', () => {
    testExercise(tableauDeBord, {
      task: 0,
      accepts: ['=SUMIF(A2:A13,"Sud",D2:D13)'],
      rejects: [{ input: '=SUM(D2:D13)' }],
    });
    testExercise(tableauDeBord, {
      task: 1,
      accepts: ['=COUNTIF(D2:D13,">1500")'],
      rejects: [{ input: '=COUNT(D2:D13)' }],
    });
    testExercise(tableauDeBord, {
      task: 2,
      accepts: ['=AVERAGEIF(A2:A13,"Est",D2:D13)'],
      rejects: [{ input: '=AVERAGE(D2:D13)' }],
    });
    const t = tableauDeBord.type === 'challenge' ? tableauDeBord.tasks[3]! : undefined;
    expect(t?.kind).toBe('answer');
    testExercise(tableauDeBord, {
      task: 3,
      accepts: [String(t?.kind === 'answer' ? t.answer : '')],
      rejects: [{ input: 'Lune' }],
    });
  });
});
