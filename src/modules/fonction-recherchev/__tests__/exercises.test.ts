import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import {
  colonneTropGrande,
  defautApproche,
  fraisZone,
  remiseTranche,
  tarifProduit,
  versLaGauche,
} from '../exercises';

describe('fiche RECHERCHEV, RECHERCHEH', () => {
  test('RECHERCHEV', () => {
    testExercise(tarifProduit, {
      accepts: [
        '=VLOOKUP(A2,$E$2:$G$7,3,FALSE)',
        '=VLOOKUP(A2,$E$2:$G$7,3,0)',
        { input: '=RECHERCHEV(A2;$E$2:$G$7;3;FAUX)', language: 'fr' },
      ],
      rejects: [
        { input: '=VLOOKUP(A2,$E$2:$G$7,3)' },
        { input: '=VLOOKUP(A2,E2:G7,3,FALSE)' },
        { input: '=VLOOKUP(A2,$E$2:$G$7,2,FALSE)' },
        { input: '=XLOOKUP(A2,$E$2:$E$7,$G$2:$G$7)' },
      ],
    });
  });
  test('RECHERCHEH', () => {
    testExercise(fraisZone, {
      accepts: [
        '=HLOOKUP(B2,$E$1:$H$2,2,FALSE)',
        { input: '=RECHERCHEH(B2;$E$1:$H$2;2;FAUX)', language: 'fr' },
      ],
      rejects: [{ input: '=HLOOKUP(B2,E1:H2,2,FALSE)' }, { input: '=HLOOKUP(B2,$E$1:$H$2,1,FALSE)' }],
    });
  });
  test('QCM', () => {
    testExercise(defautApproche, { accepts: [['b']], rejects: [{ input: ['a'], message: 'true' }] });
    testExercise(versLaGauche, { accepts: [['b']], rejects: [{ input: ['a'] }] });
    testExercise(colonneTropGrande, { accepts: [['b']], rejects: [{ input: ['a'] }] });
  });
  test('the quiz facts match the engine', () => {
    const s = { rows: 2, cols: 3, cells: { A1: 'R-12', B1: 'x', C1: 3.5, A2: 'R-13', B2: 'y', C2: 4 } };
    expect(evaluateFormula(s, '=VLOOKUP("R-12",A1:C2,4,FALSE)')).toEqual({ code: 'REF' });
    expect(evaluateFormula(s, '=VLOOKUP("R-12",A1:C2,0,FALSE)')).toEqual({ code: 'VALUE' });
    expect(evaluateFormula(s, '=VLOOKUP("R-12",A1:C2,-1,FALSE)')).toEqual({ code: 'VALUE' });
  });
  test('cas réel', () => {
    testExercise(remiseTranche, {
      task: 0,
      accepts: ['=VLOOKUP(B2,$E$2:$F$5,2,TRUE)', '=VLOOKUP(B2,$E$2:$F$5,2)'],
      rejects: [{ input: '=VLOOKUP(B2,$E$2:$F$5,2,FALSE)' }, { input: '=VLOOKUP(B2,E2:F5,2,TRUE)' }],
    });
    testExercise(remiseTranche, { task: 1, accepts: ['8'], rejects: [{ input: '12' }] });
  });
});
