import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import { affichageSeul, cartons, entNegatif, factureArrondie, prixTtc, tempsFacture } from '../exercises';

describe('fiche ARRONDI, ENT, ARRONDI.AU.MULTIPLE', () => {
  test('ARRONDI', () => {
    testExercise(prixTtc, {
      accepts: [
        '=ROUND(B2*(1+$F$1),2)',
        '=ROUND(B2+B2*$F$1,2)',
        { input: '=ARRONDI(B2*(1+$F$1);2)', language: 'fr' },
      ],
      rejects: [
        { input: '=B2*(1+$F$1)' },
        { input: '=ROUND(B2*1.2,2)' },
        { input: '=ROUNDUP(B2*(1+$F$1),2)' },
      ],
    });
  });
  test('ARRONDI.SUP', () => {
    testExercise(cartons, {
      accepts: ['=ROUNDUP(B2/$F$1,0)', { input: '=ARRONDI.SUP(B2/$F$1;0)', language: 'fr' }],
      rejects: [
        { input: '=ROUND(B2/$F$1,0)', message: 'vers le haut' },
        { input: '=INT(B2/$F$1)+1' },
        { input: '=ROUNDUP(B2/6,0)' },
      ],
    });
  });
  test('ARRONDI.AU.MULTIPLE', () => {
    testExercise(tempsFacture, {
      accepts: ['=MROUND(B2,$F$1)', { input: '=ARRONDI.AU.MULTIPLE(B2;$F$1)', language: 'fr' }],
      rejects: [{ input: '=MROUND(B2,15)' }, { input: '=ROUND(B2,$F$1)' }],
    });
  });
  test('QCM', () => {
    testExercise(entNegatif, { accepts: [['b']], rejects: [{ input: ['a'], message: 'zéro' }] });
    testExercise(affichageSeul, { accepts: [['b']], rejects: [{ input: ['a'] }] });
  });
  test('the facts match the engine', () => {
    const s = { rows: 1, cols: 1, cells: {} };
    expect(evaluateFormula(s, '=INT(-2.5)')).toBe(-3);
    expect(evaluateFormula(s, '=ROUNDDOWN(-2.5,0)')).toBe(-2);
    expect(evaluateFormula(s, '=ROUND(1234.567,-2)')).toBe(1200);
    expect(evaluateFormula(s, '=MROUND(52,15)')).toBe(45);
    expect(evaluateFormula(s, '=MROUND(5,-2)')).toEqual({ code: 'NUM' });
    expect(evaluateFormula(s, '=ROUND(24.99*1.2,2)')).toBe(29.99);
  });
  test('cas réel', () => {
    testExercise(factureArrondie, {
      task: 0,
      accepts: ['=ROUND(B2*C2,2)'],
      rejects: [{ input: '=B2*C2' }, { input: '=ROUND(B2*C2,0)' }],
    });
    testExercise(factureArrondie, {
      task: 1,
      accepts: ['=ROUNDDOWN(SUM(D2:D5),-1)', '=INT(SUM(D2:D5)/10)*10'],
      rejects: [{ input: '=ROUND(SUM(D2:D5),-1)' }, { input: '=SUM(D2:D5)' }],
    });
  });
});
