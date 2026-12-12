import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import {
  facture,
  nonTrouve,
  prixRechercheV,
  prixRechercheX,
  quizRechercheV,
  rechercheGauche,
  remiseBareme,
} from '../exercises';

describe('fonctions de recherche', () => {
  test('prix avec RECHERCHEX', () => {
    testExercise(prixRechercheX, {
      accepts: ['=XLOOKUP(F2,A2:A9,C2:C9)', { input: '=RECHERCHEX(F2;A2:A9;C2:C9)', language: 'fr' }],
      rejects: [
        { input: '=XLOOKUP("P-104",A2:A9,C2:C9)' },
        { input: '=12.5', diagnostic: 'hardcoded-value' },
        { input: '=XLOOKUP(F2,A2:A9,B2:B9)' },
      ],
    });
  });
  test('valeur introuvable', () => {
    testExercise(nonTrouve, {
      accepts: ['=XLOOKUP(F2,A2:A9,C2:C9,"Introuvable")', '=IFERROR(XLOOKUP(F2,A2:A9,C2:C9),"Introuvable")'],
      rejects: [{ input: '=XLOOKUP(F2,A2:A9,C2:C9)', diagnostic: 'error-value' }],
    });
  });
  test('prix avec RECHERCHEV', () => {
    testExercise(prixRechercheV, {
      accepts: ['=VLOOKUP(F2,A2:C9,3,FALSE)', '=VLOOKUP(F2,A2:C9,3,0)'],
      rejects: [
        { input: '=VLOOKUP(F2,A2:C9,3)', message: 'approximative' },
        { input: '=VLOOKUP(F2,A2:C9,2,FALSE)' },
      ],
    });
  });
  test('barème de remise', () => {
    testExercise(remiseBareme, {
      accepts: [
        '=VLOOKUP(A2,$E$2:$F$5,2,TRUE)',
        '=XLOOKUP(A2,$E$2:$E$5,$F$2:$F$5,,-1)',
        '=VLOOKUP(A2,$E$2:$F$5,2)',
      ],
      rejects: [
        {
          input: '=VLOOKUP(A2,E2:F5,2,TRUE)',
          diagnostic: 'relative-should-be-absolute',
          message: '{cell:E2:F5}',
        },
        { input: '=VLOOKUP(A2,$E$2:$F$5,2,FALSE)' },
      ],
    });
  });
  test('recherche à gauche', () => {
    testExercise(rechercheGauche, {
      accepts: ['=INDEX(A2:A9,MATCH(F2,B2:B9,0))'],
      rejects: [
        { input: '=XLOOKUP(F2,B2:B9,A2:A9)', diagnostic: 'function-missing' },
        { input: '=INDEX(A2:A9,MATCH(F2,B2:B9))' },
      ],
    });
  });
  test('quiz', () => {
    testExercise(quizRechercheV, {
      accepts: [['a']],
      rejects: [{ input: ['b'], message: '#REF!' }, { input: ['c'] }],
    });
  });
  test('défi : facture', () => {
    testExercise(facture, {
      task: 0,
      accepts: ['=XLOOKUP(E2,$A$2:$A$9,$B$2:$B$9)', '=VLOOKUP(E2,$A$2:$C$9,2,FALSE)'],
      rejects: [{ input: '=XLOOKUP(E2,A2:A9,B2:B9)', diagnostic: 'relative-should-be-absolute' }],
    });
    testExercise(facture, {
      task: 1,
      accepts: ['=G2*XLOOKUP(E2,$A$2:$A$9,$C$2:$C$9)'],
      rejects: [{ input: '=G2' }],
    });
  });
});
