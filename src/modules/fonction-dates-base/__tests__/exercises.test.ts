import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import { assembler, dateDeborde, dimancheDefaut, echeances, joursEcoules, weekEnd } from '../exercises';

describe('fiche AUJOURDHUI, DATE, ANNEE, MOIS, JOUR, JOURSEM', () => {
  test('DATE', () => {
    testExercise(assembler, {
      accepts: ['=DATE(C2,B2,A2)', { input: '=DATE(C2;B2;A2)', language: 'fr' }],
      rejects: [{ input: '=DATE(C2,A2,B2)', message: 'mois' }, { input: '=A2&"/"&B2&"/"&C2' }],
    });
  });
  test('AUJOURDHUI', () => {
    testExercise(joursEcoules, {
      accepts: ['=TODAY()-B2', { input: '=AUJOURDHUI()-B2', language: 'fr' }],
      rejects: [{ input: '=B2-TODAY()' }, { input: '=DATE(2026,3,15)-B2' }],
    });
  });
  test('JOURSEM', () => {
    testExercise(weekEnd, {
      accepts: [
        '=IF(WEEKDAY(A2,2)>5,"Week-end","Semaine")',
        '=IF(OR(WEEKDAY(A2)=1,WEEKDAY(A2)=7),"Week-end","Semaine")',
        { input: '=SI(JOURSEM(A2;2)>5;"Week-end";"Semaine")', language: 'fr' },
      ],
      rejects: [{ input: '=IF(WEEKDAY(A2)>5,"Week-end","Semaine")', message: 'dimanche' }],
    });
  });
  test('QCM', () => {
    testExercise(dateDeborde, { accepts: [['b']], rejects: [{ input: ['a'] }] });
    testExercise(dimancheDefaut, { accepts: [['b']], rejects: [{ input: ['a'], message: 'type 2' }] });
  });
  test('the facts match the engine', () => {
    const s = { rows: 1, cols: 1, cells: {} };
    expect(evaluateFormula(s, '=DATE(2026,14,1)=DATE(2027,2,1)')).toBe(true);
    expect(evaluateFormula(s, '=DATE(2026,3,0)=DATE(2026,2,28)')).toBe(true);
    expect(evaluateFormula(s, '=WEEKDAY(DATE(2026,3,15))')).toBe(1);
    expect(evaluateFormula(s, '=WEEKDAY(DATE(2026,3,15),2)')).toBe(7);
    expect(evaluateFormula(s, '=WEEKDAY(DATE(2026,3,15),3)')).toBe(6);
    expect(evaluateFormula(s, '=WEEKDAY(DATE(2026,3,14),2)')).toBe(6);
  });
  test('cas réel', () => {
    testExercise(echeances, {
      task: 0,
      accepts: ['=DATE(YEAR(B2),MONTH(B2)+2,0)', '=DATE(YEAR(B2),MONTH(B2)+2,1)-1'],
      rejects: [{ input: '=DATE(YEAR(B2),MONTH(B2)+1,0)', message: 'mois suivant' }, { input: '=B2+30' }],
    });
    testExercise(echeances, { task: 1, accepts: ['2027'], rejects: [{ input: '2026' }] });
  });
});
