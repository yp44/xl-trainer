import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import {
  critereCellule,
  grossesVentes,
  majuscules,
  tailleDifferente,
  ticketsOuverts,
  ventesParVille,
  ventesVilleMontant,
} from '../exercises';

describe('fiche NB.SI, NB.SI.ENS', () => {
  test('NB.SI', () => {
    testExercise(ventesParVille, {
      accepts: [
        '=COUNTIF($B$2:$B$11,E2)',
        '=COUNTIF(B$2:B$11,E2)',
        { input: '=NB.SI($B$2:$B$11;E2)', language: 'fr' },
      ],
      rejects: [{ input: '=COUNTIF(B2:B11,E2)' }, { input: '=COUNTIF($B$2:$B$11,"Paris")' }],
    });
    testExercise(grossesVentes, {
      accepts: ['=COUNTIF(C2:C11,">=100")', { input: '=NB.SI(C2:C11;">=100")', language: 'fr' }],
      rejects: [
        { input: '=COUNTIF(C2:C11,">100")', message: '">=100"' },
        { input: '=6' },
        { input: '=COUNTIFS(C2:C11,">=100")', message: 'COUNTIF' },
      ],
    });
    testExercise(critereCellule, {
      accepts: ['=COUNTIF(C2:C11,">="&F1)', '=COUNTIF(C2:C11,">="&$F$1)'],
      rejects: [
        { input: '=COUNTIF(C2:C11,">=F1")', message: '&' },
        { input: '=COUNTIF(C2:C11,">=150")' },
        { input: '=COUNTIF(C2:C11,">"&F1)' },
      ],
    });
  });
  test('NB.SI.ENS', () => {
    testExercise(ventesVilleMontant, {
      accepts: [
        '=COUNTIFS(B2:B11,F1,C2:C11,">=100")',
        '=COUNTIFS(C2:C11,">=100",B2:B11,F1)',
        { input: '=NB.SI.ENS(B2:B11;F1;C2:C11;">=100")', language: 'fr' },
      ],
      rejects: [{ input: '=COUNTIFS(B2:B11,"Lyon",C2:C11,">=100")' }, { input: '=COUNTIF(B2:B11,F1)' }],
    });
  });
  test('QCM', () => {
    testExercise(majuscules, { accepts: [['c']], rejects: [{ input: ['a'], message: 'majuscules' }] });
    testExercise(tailleDifferente, { accepts: [['b']], rejects: [{ input: ['a'] }] });
  });
  test('the quiz facts match the engine', () => {
    const s = { rows: 3, cols: 1, cells: { A1: 'Paris', A2: 'PARIS', A3: 'Lyon' } };
    expect(evaluateFormula(s, '=COUNTIF(A1:A3,"paris")')).toBe(2);
    expect(evaluateFormula(s, '=COUNTIFS(A1:A3,"Lyon",A1:A2,"x")')).toEqual({ code: 'VALUE' });
    const t = { rows: 3, cols: 1, cells: { A1: 'a*b', A2: 'ab', A3: '*' } };
    expect(evaluateFormula(t, '=COUNTIF(A1:A3,"*~**")')).toBe(2);
    expect(evaluateFormula(t, '=COUNTIF(A1:A3,"~*")')).toBe(1);
  });
  test('cas réel', () => {
    testExercise(ticketsOuverts, {
      task: 0,
      accepts: ['=COUNTIF(B2:B9,"Ouvert")', '=COUNTIF(B2:B9,"ouvert")'],
      rejects: [{ input: '=5' }, { input: '=COUNTIF(B2:B9,"Fermé")' }],
    });
    testExercise(ticketsOuverts, {
      task: 1,
      accepts: ['=COUNTIFS(B2:B9,"Ouvert",C2:C9,"Haute")'],
      rejects: [{ input: '=COUNTIF(C2:C9,"Haute")' }],
    });
    testExercise(ticketsOuverts, {
      task: 2,
      accepts: ['=COUNTIF(C2:C9,"<>Haute")', '=COUNTA(C2:C9)-COUNTIF(C2:C9,"Haute")'],
      rejects: [{ input: '=COUNTIF(C2:C9,"Basse")' }],
    });
  });
});
