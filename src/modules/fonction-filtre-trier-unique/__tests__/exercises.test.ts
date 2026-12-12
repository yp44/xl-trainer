import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import {
  deuxConditions,
  exactementUneFois,
  grossesVentes,
  listeTriee,
  sansResultat,
  triDefaut,
  vendeursParMontant,
} from '../exercises';

describe('fiche FILTRE, TRIER, TRIERPAR, UNIQUE', () => {
  test('FILTRE', () => {
    testExercise(deuxConditions, {
      accepts: [
        '=FILTER(A2:D11,(B2:B11="Sud")*(D2:D11>=800))',
        '=FILTER(A2:D11,(D2:D11>=800)*(B2:B11="Sud"))',
        { input: '=FILTRE(A2:D11;(B2:B11="Sud")*(D2:D11>=800))', language: 'fr' },
      ],
      rejects: [
        { input: '=FILTER(A2:D11,(B2:B11="Sud")+(D2:D11>=800))', message: 'OU' },
        { input: '=FILTER(A2:D11,(B2:B11="Sud")*(D2:D11>800))' },
        { input: '=FILTER(A2:D11,B2:B11="Sud")' },
      ],
    });
    testExercise(grossesVentes, {
      accepts: ['=FILTER(A2:A11,D2:D11>=F1,"Aucun")'],
      rejects: [
        { input: '=FILTER(A2:A11,D2:D11>=F1)' },
        { input: '=FILTER(A2:A11,D2:D11>=1500,"Aucun")' },
        { input: '=FILTER(A2:A11,D2:D11>F1,"Aucun")' },
      ],
    });
  });
  test('TRIERPAR, UNIQUE', () => {
    testExercise(vendeursParMontant, {
      accepts: ['=SORTBY(A2:A11,D2:D11,-1)', { input: '=TRIERPAR(A2:A11;D2:D11;-1)', language: 'fr' }],
      rejects: [{ input: '=SORTBY(A2:A11,D2:D11)', message: '-1' }, { input: '=SORT(A2:A11,1,-1)' }],
    });
    testExercise(exactementUneFois, {
      accepts: ['=UNIQUE(F2:F9,,TRUE)', '=UNIQUE(F2:F9,FALSE,TRUE)'],
      rejects: [{ input: '=UNIQUE(F2:F9)', message: 'une seule fois' }],
    });
  });
  test('QCM', () => {
    testExercise(sansResultat, { accepts: [['a']], rejects: [{ input: ['b'] }] });
    testExercise(triDefaut, { accepts: [['a']], rejects: [{ input: ['c'] }] });
  });
  test('the facts match the engine', () => {
    const s = { rows: 3, cols: 2, cells: { A1: 'Sud', A2: 'Nord', A3: 'Sud', B1: 900, B2: 500, B3: 700 } };
    expect(evaluateFormula(s, '=AND(A1:A3="Sud",B1:B3>=800)')).toBe(false);
    expect(evaluateFormula(s, '=INDEX(SORT(B1:B3),1)')).toBe(500);
  });
  test('cas réel', () => {
    testExercise(listeTriee, {
      task: 0,
      accepts: ['=SORT(UNIQUE(C2:C11))', '=UNIQUE(SORT(C2:C11))'],
      rejects: [{ input: '=UNIQUE(C2:C11)' }, { input: '=SORT(C2:C11)' }],
    });
    testExercise(listeTriee, {
      task: 1,
      accepts: ['=SORTBY(FILTER(A2:A11,B2:B11="Nord"),FILTER(D2:D11,B2:B11="Nord"),-1)'],
      rejects: [{ input: '=FILTER(A2:A11,B2:B11="Nord")' }],
    });
  });
});
