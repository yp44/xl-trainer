import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import { aucuneLigne, caParRegion, grosMontants, notesFrais, ordreArguments, regionMois } from '../exercises';

describe('fiche SOMME.SI, SOMME.SI.ENS', () => {
  test('SOMME.SI', () => {
    testExercise(caParRegion, {
      accepts: [
        '=SUMIF($A$2:$A$10,E2,$C$2:$C$10)',
        { input: '=SOMME.SI($A$2:$A$10;E2;$C$2:$C$10)', language: 'fr' },
      ],
      rejects: [
        { input: '=SUMIF($C$2:$C$10,E2,$A$2:$A$10)', message: 'plage testée' },
        { input: '=SUMIF(A2:A10,E2,C2:C10)' },
        { input: '=SUMIFS($C$2:$C$10,$A$2:$A$10,E2)', message: 'SUMIF' },
        { input: '=SUMIF($A$2:$A$10,"Nord",$C$2:$C$10)' },
      ],
    });
    testExercise(grosMontants, {
      accepts: ['=SUMIF(C2:C10,">1000")', '=SUMIF(C2:C10,">1000",C2:C10)'],
      rejects: [{ input: '=SUMIF(C2:C10,">=1000")' }, { input: '=7580' }],
    });
  });
  test('SOMME.SI.ENS', () => {
    testExercise(regionMois, {
      accepts: [
        '=SUMIFS(C2:C10,A2:A10,F1,B2:B10,F2)',
        '=SUMIFS(C2:C10,B2:B10,F2,A2:A10,F1)',
        { input: '=SOMME.SI.ENS(C2:C10;A2:A10;F1;B2:B10;F2)', language: 'fr' },
      ],
      rejects: [
        { input: '=SUMIFS(C2:C10,A2:A10,"Nord",B2:B10,"Janvier")' },
        { input: '=SUMIF(A2:A10,F1,C2:C10)' },
      ],
    });
  });
  test('QCM', () => {
    testExercise(aucuneLigne, { accepts: [['a']], rejects: [{ input: ['b'] }] });
    testExercise(ordreArguments, {
      accepts: [['a', 'b']],
      rejects: [{ input: ['a'] }, { input: ['c'], message: 'premier' }],
    });
  });
  test('the quiz facts match the engine', () => {
    const s = { rows: 2, cols: 2, cells: { A1: 'Nord', A2: 'Sud', B1: 5, B2: 7 } };
    expect(evaluateFormula(s, '=SUMIF(A1:A2,"Ouest",B1:B2)')).toBe(0);
    expect(evaluateFormula(s, '=SUMIFS(B1:B2,A1:A2,"Nord")')).toBe(5);
    expect(evaluateFormula(s, '=SUMIFS(B1:B2,A1:A1,"Nord")')).toEqual({ code: 'VALUE' });
  });
  test('cas réel', () => {
    testExercise(notesFrais, {
      task: 0,
      accepts: [
        '=SUMIFS($C$2:$C$9,$A$2:$A$9,F2,$D$2:$D$9,"Validé")',
        '=SUMIFS($C$2:$C$9,$D$2:$D$9,"validé",$A$2:$A$9,F2)',
      ],
      rejects: [{ input: '=SUMIF($A$2:$A$9,F2,$C$2:$C$9)' }],
    });
    testExercise(notesFrais, { task: 1, accepts: ['59,5', '59.50'], rejects: [{ input: '145,5' }] });
  });
});
