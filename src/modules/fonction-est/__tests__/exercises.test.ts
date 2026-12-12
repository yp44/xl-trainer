import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import { aSaisir, controleImport, nombreTexte, videOuPas, verifierType } from '../exercises';

describe('fiche ESTVIDE, ESTNUM, ESTTEXTE, ESTERREUR, ESTNA', () => {
  test('ESTVIDE', () => {
    testExercise(aSaisir, {
      accepts: [
        '=IF(ISBLANK(C2),"À saisir","OK")',
        { input: '=SI(ESTVIDE(C2);"À saisir";"OK")', language: 'fr' },
      ],
      rejects: [{ input: '=IF(C2=0,"À saisir","OK")' }, { input: '=IF(ISBLANK(C2),"OK","À saisir")' }],
    });
  });
  test('ESTNUM, ESTTEXTE', () => {
    testExercise(verifierType, {
      accepts: [
        '=IF(ISNUMBER(A2),"Nombre",IF(ISTEXT(A2),"Texte","Autre"))',
        '=IF(ISTEXT(A2),"Texte",IF(ISNUMBER(A2),"Nombre","Autre"))',
      ],
      rejects: [{ input: '=IF(ISNUMBER(A2),"Nombre","Texte")' }],
    });
  });
  test('QCM', () => {
    testExercise(videOuPas, { accepts: [['b']], rejects: [{ input: ['a'], message: 'formule' }] });
    testExercise(nombreTexte, { accepts: [['b']], rejects: [{ input: ['a'] }] });
  });
  test('the facts match the engine', () => {
    const s = {
      rows: 2,
      cols: 2,
      cells: { A1: 5, B1: '=IF(A1>9,A1,"")', A2: { v: '8', format: 'text' as const } },
    };
    expect(evaluateFormula(s, '=ISBLANK(B1)')).toBe(false);
    expect(evaluateFormula(s, '=B1=""')).toBe(true);
    expect(evaluateFormula(s, '=ISNUMBER(A2)')).toBe(false);
    expect(evaluateFormula(s, '=ISNA(1/0)')).toBe(false);
    expect(evaluateFormula(s, '=ISERROR(1/0)')).toBe(true);
    expect(evaluateFormula(s, '=ISNUMBER(DATE(2026,3,15))')).toBe(true);
  });
  test('cas réel', () => {
    testExercise(controleImport, {
      task: 0,
      accepts: [
        '=IF(ISNA(XLOOKUP(A2,$E$2:$E$5,$E$2:$E$5)),"Inconnu","OK")',
        '=IF(ISNA(MATCH(A2,$E$2:$E$5,0)),"Inconnu","OK")',
      ],
      rejects: [
        { input: '=IF(ISNA(MATCH(A2,E2:E5,0)),"Inconnu","OK")' },
        { input: '=IF(COUNTIF($E$2:$E$5,A2)=0,"Inconnu","OK")' },
      ],
    });
    testExercise(controleImport, {
      task: 1,
      accepts: ['=SUMPRODUCT(--ISNUMBER(B2:B6))'],
      rejects: [{ input: '=COUNTA(B2:B6)' }, { input: '=COUNT(B2:B6)' }],
    });
  });
});
