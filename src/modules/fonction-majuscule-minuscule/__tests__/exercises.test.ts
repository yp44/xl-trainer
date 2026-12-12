import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import { apostrophe, codesMajuscules, comparaison, emailsMinuscules, nomsPropres } from '../exercises';

describe('fiche MAJUSCULE, MINUSCULE, NOMPROPRE', () => {
  test('MAJUSCULE, NOMPROPRE', () => {
    testExercise(codesMajuscules, {
      accepts: ['=UPPER(A2)', { input: '=MAJUSCULE(A2)', language: 'fr' }],
      rejects: [{ input: '=PROPER(A2)' }, { input: '=A2' }],
    });
    testExercise(nomsPropres, {
      accepts: ['=PROPER(A2)', { input: '=NOMPROPRE(A2)', language: 'fr' }],
      rejects: [{ input: '=LOWER(A2)' }, { input: '=UPPER(LEFT(A2,1))&LOWER(MID(A2,2,100))' }],
    });
  });
  test('QCM', () => {
    testExercise(apostrophe, { accepts: [['b']], rejects: [{ input: ['c'], message: 'français' }] });
    testExercise(comparaison, { accepts: [['a']], rejects: [{ input: ['b'] }] });
  });
  test('the facts match the engine', () => {
    const s = { rows: 1, cols: 2, cells: { A1: 'Paris', B1: 'PARIS' } };
    expect(evaluateFormula(s, '=PROPER("l\'atelier d\'art")')).toBe("L'Atelier D'Art");
    expect(evaluateFormula(s, '=PROPER("jean-paul durand")')).toBe('Jean-Paul Durand');
    expect(evaluateFormula(s, '=UPPER("été")')).toBe('ÉTÉ');
    expect(evaluateFormula(s, '=A1=B1')).toBe(true);
    expect(evaluateFormula(s, '=PROPER("2b")')).toBe('2B');
  });
  test('cas réel', () => {
    testExercise(emailsMinuscules, {
      task: 0,
      accepts: ['=LOWER(B2&"."&A2&"@exemple.fr")', '=LOWER(B2)&"."&LOWER(A2)&"@exemple.fr"'],
      rejects: [{ input: '=B2&"."&A2&"@exemple.fr"' }],
    });
  });
});
