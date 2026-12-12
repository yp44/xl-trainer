import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { codeAnglais, etiquette, jourSemaine, livraison, moisAnnee, sommeTextes } from '../exercises';

describe('fonction TEXTE', () => {
  test('étiquette de prix', () => {
    testExercise(etiquette, {
      accepts: [
        '=A2&" : "&TEXT(B2,"0.00")&" €"',
        '=CONCAT(A2," : ",TEXT(B2,"#0.00")," €")',
        '=A2&" : "&TEXT(B2,"0.00 €")',
      ],
      rejects: [
        { input: '=A2&" : "&B2&" €"', message: 'décimales' },
        { input: '=A2&" : "&TEXT(B2,"0.0")&" €"' },
        // Right today, without TEXT
        { input: '=A2&" : "&FIXED(B2,2)&" €"' },
        { input: '=A2&": "&TEXT(B2,"0.00")&" €"' },
      ],
    });
  });

  test('livraison', () => {
    testExercise(livraison, {
      accepts: ['="Livraison le "&TEXT(B2,"dd/mm/yyyy")', '=CONCAT("Livraison le ",TEXT(B2,"dd/mm/yyyy"))'],
      rejects: [
        { input: '="Livraison le "&B2', message: 'numéro de série' },
        { input: '="Livraison le "&TEXT(B2,"d/m/yyyy")' },
        { input: '="Livraison le "&TEXT(B2,"dd/mm/yy")' },
        { input: '="Livraison le "&TEXT(B2,"mm/dd/yyyy")' },
      ],
    });
  });

  test('jour et mois', () => {
    testExercise(jourSemaine, {
      accepts: ['=TEXT(B2,"dddd")'],
      rejects: [{ input: '=TEXT(B2,"ddd")' }, { input: '=TEXT(B2,"dd")' }],
    });
    testExercise(moisAnnee, {
      accepts: ['=TEXT(B2,"mmmm yyyy")', '=TEXT(B2,"mmmm")&" "&TEXT(B2,"yyyy")'],
      rejects: [{ input: '=TEXT(B2,"mmm yyyy")' }, { input: '=TEXT(B2,"mm yyyy")' }],
    });
  });

  test('quiz', () => {
    testExercise(codeAnglais, { accepts: [['b']], rejects: [{ input: ['a'] }, { input: ['c'] }] });
    testExercise(sommeTextes, { accepts: [['b']], rejects: [{ input: ['a'] }, { input: ['c'] }] });
  });
});
