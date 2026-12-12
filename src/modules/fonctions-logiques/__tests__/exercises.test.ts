import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { admis, commissions, mention, prime, quizCasse, sierreur } from '../exercises';

describe('fonctions logiques', () => {
  test('admis', () => {
    testExercise(admis, {
      accepts: [
        '=IF(B2>=10,"Admis","Refusé")',
        '=IF(B2<10,"Refusé","Admis")',
        { input: '=SI(B2>=10;"Admis";"Refusé")', language: 'fr' },
      ],
      rejects: [
        { input: '=IF(B2>10,"Admis","Refusé")', message: '>=' },
        { input: '="Admis"' },
        { input: '=IF(B2>=10,"Admis")' },
      ],
    });
  });
  test('prime', () => {
    testExercise(prime, {
      accepts: ['=IF(AND(B2>10000,C2>=2),"Oui","Non")', '=IF(B2>10000,IF(C2>=2,"Oui","Non"),"Non")'],
      rejects: [{ input: '=IF(OR(B2>10000,C2>=2),"Oui","Non")', message: 'AND' }],
    });
  });
  test('mention', () => {
    testExercise(mention, {
      accepts: [
        '=IFS(B2>=16,"Très bien",B2>=14,"Bien",B2>=12,"Assez bien",TRUE,"Sans mention")',
        '=IF(B2>=16,"Très bien",IF(B2>=14,"Bien",IF(B2>=12,"Assez bien","Sans mention")))',
      ],
      rejects: [
        {
          input: '=IF(B2>=12,"Assez bien",IF(B2>=14,"Bien",IF(B2>=16,"Très bien","Sans mention")))',
          message: 'ordre',
        },
        { input: '=IFS(B2>=16,"Très bien",B2>=14,"Bien",B2>=12,"Assez bien")', diagnostic: 'error-value' },
      ],
    });
  });
  test('SIERREUR', () => {
    testExercise(sierreur, {
      accepts: ['=IFERROR(B2/C2,"Pas de vente")', '=IF(C2=0,"Pas de vente",B2/C2)'],
      rejects: [{ input: '=B2/C2', diagnostic: 'error-value' }],
    });
  });
  test('quiz', () => {
    testExercise(quizCasse, {
      accepts: [['a']],
      rejects: [{ input: ['b'], message: 'majuscules' }, { input: ['c'] }],
    });
  });
  test('défi : commissions', () => {
    testExercise(commissions, {
      task: 0,
      accepts: ['=IF(B6>=$B$1,$B$3,$B$2)'],
      rejects: [{ input: '=IF(B6>=B1,B3,B2)', diagnostic: 'relative-should-be-absolute' }],
    });
    testExercise(commissions, { task: 1, accepts: ['=B6*C6'], rejects: [{ input: '=B6*$C$6' }] });
  });
});
