import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import { adresseMail, codeArticle, competences, nomComplet, prixFormat, vides } from '../exercises';

describe('fiche CONCAT, JOINDRE.TEXTE, &', () => {
  test('&', () => {
    testExercise(nomComplet, {
      accepts: ['=B2&" "&A2', '=CONCAT(B2," ",A2)', '=CONCATENATE(B2," ",A2)', '=TEXTJOIN(" ",TRUE,B2,A2)'],
      rejects: [{ input: '=B2&A2', message: 'espace' }, { input: '=A2&" "&B2' }, { input: 'Léa Martin' }],
    });
  });
  test('CONCAT', () => {
    testExercise(codeArticle, {
      accepts: ['=CONCAT(A2,"-",B2,"-",C2)', '=A2&"-"&B2&"-"&C2', '=TEXTJOIN("-",TRUE,A2:C2)'],
      rejects: [{ input: '=CONCAT(A2:C2)' }, { input: '=A2&"-"&B2' }],
    });
  });
  test('JOINDRE.TEXTE', () => {
    testExercise(competences, {
      accepts: ['=TEXTJOIN(", ",TRUE,B2:E2)', { input: '=JOINDRE.TEXTE(", ";VRAI;B2:E2)', language: 'fr' }],
      rejects: [
        { input: '=TEXTJOIN(", ",FALSE,B2:E2)', message: 'true' },
        { input: '=TEXTJOIN(",",TRUE,B2:E2)', message: '", "' },
        { input: '=B2&", "&C2&", "&D2&", "&E2' },
      ],
    });
  });
  test('QCM', () => {
    testExercise(prixFormat, { accepts: [['b']], rejects: [{ input: ['a'], message: 'format' }] });
    testExercise(vides, { accepts: [['a']], rejects: [{ input: ['b'] }] });
  });
  test('the quiz facts match the engine', () => {
    const s = {
      rows: 2,
      cols: 3,
      cells: { A1: 'Ma', C1: 'tin', B2: { v: 12.5, format: 'currency' as const } },
    };
    expect(evaluateFormula(s, '=CONCAT(A1:C1)')).toBe('Matin');
    expect(evaluateFormula(s, '="Prix : "&B2')).toBe('Prix : 12.5');
    expect(evaluateFormula(s, '=TEXTJOIN(", ",FALSE,A1:C1)')).toBe('Ma, , tin');
  });
  test('cas réel', () => {
    testExercise(adresseMail, {
      task: 0,
      accepts: ['=B2&"."&A2&"@"&$F$1', '=CONCAT(B2,".",A2,"@",$F$1)'],
      rejects: [{ input: '=B2&"."&A2&"@exemple.fr"' }, { input: '=B2&"."&A2&"@"&F1' }],
    });
    testExercise(adresseMail, {
      task: 1,
      accepts: ['=TEXTJOIN("; ",TRUE,C2:C6)'],
      rejects: [{ input: '=TEXTJOIN(";",TRUE,C2:C6)' }, { input: '=CONCAT(C2:C6)' }],
    });
  });
});
