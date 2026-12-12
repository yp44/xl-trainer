import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { codePostal, domaine, identifiant, longueur, nettoyerNoms, separer } from '../exercises';

describe('travailler avec du texte', () => {
  test('code postal', () => {
    testExercise(codePostal, {
      accepts: ['=LEFT(A2,5)', '=MID(A2,1,5)', { input: '=GAUCHE(A2;5)', language: 'fr' }],
      rejects: [{ input: '=LEFT(A2,4)' }, { input: '=RIGHT(A2,5)' }, { input: '44000' }],
    });
  });
  test('QCM NBCAR', () => {
    testExercise(longueur, { accepts: [['b']], rejects: [{ input: ['a'], message: 'espaces' }] });
  });
  test('nettoyer des noms', () => {
    testExercise(nettoyerNoms, {
      accepts: [
        '=PROPER(TRIM(A2))',
        '=TRIM(PROPER(A2))',
        { input: '=NOMPROPRE(SUPPRESPACE(A2))', language: 'fr' },
      ],
      rejects: [
        { input: '=PROPER(A2)', message: 'TRIM' },
        { input: '=TRIM(A2)', message: 'PROPER' },
        { input: '=UPPER(TRIM(A2))' },
      ],
    });
  });
  test('domaine', () => {
    testExercise(domaine, {
      accepts: [
        '=RIGHT(A2,LEN(A2)-FIND("@",A2))',
        '=MID(A2,FIND("@",A2)+1,100)',
        '=MID(A2,SEARCH("@",A2)+1,LEN(A2))',
        { input: '=DROITE(A2;NBCAR(A2)-TROUVE("@";A2))', language: 'fr' },
      ],
      rejects: [{ input: '=RIGHT(A2,10)' }, { input: '=MID(A2,FIND("@",A2),100)' }],
    });
  });
  test('identifiant', () => {
    testExercise(identifiant, {
      accepts: ['=UPPER(LEFT(A2,3))&B2', '=CONCAT(UPPER(LEFT(A2,3)),B2)', '=LEFT(UPPER(A2),3)&B2'],
      rejects: [{ input: '=LEFT(A2,3)&B2' }, { input: '=UPPER(LEFT(A2,3))' }],
    });
  });
  test('défi : séparer prénom et nom', () => {
    testExercise(separer, {
      task: 0,
      accepts: ['=LEFT(A2,FIND(" ",A2)-1)', '=LEFT(A2,SEARCH(" ",A2)-1)'],
      rejects: [{ input: '=LEFT(A2,FIND(" ",A2))' }, { input: '=LEFT(A2,6)' }],
    });
    testExercise(separer, {
      task: 1,
      accepts: ['=MID(A2,FIND(" ",A2)+1,LEN(A2))', '=RIGHT(A2,LEN(A2)-FIND(" ",A2))'],
      rejects: [{ input: '=MID(A2,FIND(" ",A2),LEN(A2))' }],
    });
    testExercise(separer, {
      task: 2,
      accepts: ['=TEXTJOIN(", ",TRUE,C2:C6)', '=C2&", "&C3&", "&C4&", "&C5&", "&C6'],
      rejects: [{ input: '=TEXTJOIN(",",TRUE,C2:C6)' }, { input: '=CONCAT(C2:C6)' }],
    });
  });
});
