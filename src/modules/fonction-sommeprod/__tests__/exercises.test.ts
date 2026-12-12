import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import { booleensSeuls, caNord, moyennePonderee, tailles, totalFacture, ventesCiblees } from '../exercises';

describe('fiche SOMMEPROD', () => {
  test('produits', () => {
    testExercise(totalFacture, {
      accepts: [
        '=SUMPRODUCT(B2:B6,C2:C6)',
        '=SUMPRODUCT(B2:B6*C2:C6)',
        { input: '=SOMMEPROD(B2:B6;C2:C6)', language: 'fr' },
      ],
      rejects: [{ input: '=SUM(B2:B6)*SUM(C2:C6)' }, { input: '=82.9' }],
    });
    testExercise(moyennePonderee, {
      accepts: ['=SUMPRODUCT(B2:B6,C2:C6)/SUM(C2:C6)'],
      rejects: [
        { input: '=AVERAGE(B2:B6)', message: 'coefficients' },
        { input: '=SUMPRODUCT(B2:B6,C2:C6)/5' },
      ],
    });
  });
  test('conditions', () => {
    testExercise(caNord, {
      accepts: [
        '=SUMPRODUCT((A2:A9=G1)*C2:C9*D2:D9)',
        '=SUMPRODUCT((A2:A9=G1)*C2:C9,D2:D9)',
        '=SUMPRODUCT(--(A2:A9=G1),C2:C9,D2:D9)',
      ],
      rejects: [
        { input: '=SUMPRODUCT((A2:A9="Nord")*C2:C9*D2:D9)' },
        { input: '=SUMPRODUCT(C2:C9,D2:D9)' },
        { input: '=SUMPRODUCT((A2:A9=G1),C2:C9,D2:D9)', message: 'virgules' },
      ],
    });
  });
  test('QCM', () => {
    testExercise(tailles, { accepts: [['b']], rejects: [{ input: ['a'] }] });
    testExercise(booleensSeuls, { accepts: [['b']], rejects: [{ input: ['a'], message: 'convertit' }] });
  });
  test('the facts match the engine', () => {
    const s = { rows: 3, cols: 2, cells: { A1: 'Nord', A2: 'Sud', A3: 'Nord', B1: 1, B2: 2 } };
    expect(evaluateFormula(s, '=SUMPRODUCT((A1:A3="Nord"))')).toBe(0);
    expect(evaluateFormula(s, '=SUMPRODUCT(--(A1:A3="Nord"))')).toBe(2);
    expect(evaluateFormula(s, '=SUMPRODUCT(B1:B2,B1:B3)')).toEqual({ code: 'VALUE' });
    expect(evaluateFormula(s, '=SUMPRODUCT(A1:A2,B1:B2)')).toBe(0);
  });
  test('cas réel', () => {
    testExercise(ventesCiblees, {
      task: 0,
      accepts: [
        '=SUMPRODUCT((A2:A9=G1)*(B2:B9=G2)*C2:C9*D2:D9)',
        '=SUMPRODUCT((A2:A9=G1)*(B2:B9=G2),C2:C9,D2:D9)',
      ],
      rejects: [
        { input: '=SUMPRODUCT((A2:A9=G1)*C2:C9*D2:D9)' },
        { input: '=SUMPRODUCT((A2:A9=G1),(B2:B9=G2),C2:C9,D2:D9)', message: 'virgules' },
      ],
    });
    testExercise(ventesCiblees, { task: 1, accepts: ['425'], rejects: [{ input: '300' }] });
  });
});
