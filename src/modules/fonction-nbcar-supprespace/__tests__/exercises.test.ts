import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import {
  espacesEnTrop,
  longueurNombre,
  longueurs,
  nettoyer,
  resultatTrim,
  telephoneValide,
} from '../exercises';

describe('fiche NBCAR, SUPPRESPACE', () => {
  test('NBCAR', () => {
    testExercise(longueurs, {
      accepts: ['=LEN(A2)', { input: '=NBCAR(A2)', language: 'fr' }],
      rejects: [{ input: '=LEN(A2)-1' }, { input: '=LEN(TRIM(A2))' }],
    });
    testExercise(telephoneValide, {
      accepts: ['=IF(LEN(A2)=10,"OK","À vérifier")', '=IF(LEN(A2)<>10,"À vérifier","OK")'],
      rejects: [{ input: '=IF(LEN(A2)>=10,"OK","À vérifier")' }, { input: '=IF(LEN(A2)=10,"OK","")' }],
    });
  });
  test('SUPPRESPACE', () => {
    testExercise(nettoyer, {
      accepts: ['=TRIM(A2)', { input: '=SUPPRESPACE(A2)', language: 'fr' }],
      rejects: [{ input: '=A2' }, { input: '=SUBSTITUTE(A2," ","")' }],
    });
  });
  test('QCM', () => {
    testExercise(longueurNombre, { accepts: [['a']], rejects: [{ input: ['b'], message: 'affichage' }] });
    testExercise(resultatTrim, { accepts: [['c']], rejects: [{ input: ['a'] }] });
  });
  test('the facts match the engine', () => {
    const s = {
      rows: 2,
      cols: 1,
      cells: { A1: ' Jean   Dupont ', A2: { v: 12.5, format: 'currency' as const } },
    };
    expect(evaluateFormula(s, '=TRIM(A1)')).toBe('Jean Dupont');
    expect(evaluateFormula(s, '=LEN(A2)')).toBe(4);
    expect(evaluateFormula(s, '=LEN("Le Mans")')).toBe(7);
    expect(evaluateFormula(s, '=LEN("Cahier grand format 96 pages")')).toBe(28);
  });
  test('cas réel', () => {
    testExercise(espacesEnTrop, {
      task: 0,
      accepts: ['=LEN(A2)-LEN(TRIM(A2))'],
      rejects: [{ input: '=LEN(TRIM(A2))' }, { input: '=LEN(A2)-LEN(SUBSTITUTE(A2," ",""))' }],
    });
    testExercise(espacesEnTrop, { task: 1, accepts: ['=SUM(B2:B6)'], rejects: [{ input: '=5' }] });
  });
});
