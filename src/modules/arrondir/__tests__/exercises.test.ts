import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import {
  arrondiNegatif,
  cartons,
  centaines,
  entNegatif,
  facture,
  multipleDe5,
  prixAuCentime,
} from '../exercises';

describe('arrondir', () => {
  test('the Excel facts the module teaches', () => {
    const empty = { rows: 2, cols: 2, cells: {} };
    expect(evaluateFormula(empty, '=ROUND(-2.5,0)')).toBe(-3);
    expect(evaluateFormula(empty, '=ROUND(2.5,0)')).toBe(3);
    expect(evaluateFormula(empty, '=INT(-2.5)')).toBe(-3);
    expect(evaluateFormula(empty, '=ROUNDDOWN(-2.5,0)')).toBe(-2);
    expect(evaluateFormula(empty, '=ROUND(1234,-2)')).toBe(1200);
    expect(evaluateFormula(empty, '=MROUND(57.5,5)')).toBe(60);
    expect(evaluateFormula(empty, '=ROUNDUP(250/24,0)')).toBe(11);
  });
  test('prix au centime', () => {
    testExercise(prixAuCentime, {
      accepts: ['=ROUND(B2*C2,2)', '=ROUND(C2*B2,2)', { input: '=ARRONDI(B2*C2;2)', language: 'fr' }],
      rejects: [
        { input: '=B2*C2', message: 'ROUND' },
        { input: '=ROUNDUP(B2*C2,2)' },
        { input: '=ROUND(B2*C2,1)' },
      ],
    });
  });
  test('QCM', () => {
    testExercise(arrondiNegatif, { accepts: [['b']], rejects: [{ input: ['a'], message: 'zéro' }] });
    testExercise(entNegatif, { accepts: [['b']], rejects: [{ input: ['a'], message: 'ROUNDDOWN' }] });
  });
  test('cartons', () => {
    testExercise(cartons, {
      accepts: ['=ROUNDUP(B2/C2,0)', { input: '=ARRONDI.SUP(B2/C2;0)', language: 'fr' }],
      rejects: [
        { input: '=ROUND(B2/C2,0)', message: 'manque' },
        { input: '=INT(B2/C2)+1' },
        { input: '=B2/C2' },
      ],
    });
  });
  test('multiple de 5', () => {
    testExercise(multipleDe5, {
      accepts: ['=MROUND(B2,5)', { input: '=ARRONDI.AU.MULTIPLE(B2;5)', language: 'fr' }],
      rejects: [{ input: '=ROUND(B2,0)' }, { input: '=ROUND(B2/5,0)*5' }],
    });
  });
  test('centaines', () => {
    testExercise(centaines, {
      accepts: ['=ROUND(B2,-2)'],
      rejects: [{ input: '=ROUND(B2,2)' }, { input: '=ROUNDDOWN(B2,-2)' }],
    });
  });
  test('défi : facture', () => {
    testExercise(facture, { task: 0, accepts: ['=ROUND(B2*C2,2)'], rejects: [{ input: '=B2*C2' }] });
    testExercise(facture, { task: 1, accepts: ['=SUM(D2:D6)'], rejects: [{ input: '=SUM(D2:D5)' }] });
    testExercise(facture, { task: 2, accepts: ['37,61', '37.61', '37,61 €'], rejects: [{ input: '37,60' }] });
  });
});
