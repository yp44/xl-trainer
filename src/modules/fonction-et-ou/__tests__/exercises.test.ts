import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { encadrement, entreDeux, inscription, ouExclusif, remise } from '../exercises';

describe('fiche ET, OU, NON, OUX', () => {
  test('ET', () => {
    testExercise(entreDeux, {
      accepts: ['=AND(B2>=19,B2<=24)', { input: '=ET(B2>=19;B2<=24)', language: 'fr' }],
      rejects: [{ input: '=AND(B2>19,B2<24)', message: '>=' }, { input: '=19<=B2<=24' }],
    });
  });
  test('OU', () => {
    testExercise(remise, {
      accepts: [
        '=IF(OR(B2="Oui",C2>200),"Remise","Non")',
        { input: '=SI(OU(B2="Oui";C2>200);"Remise";"Non")', language: 'fr' },
      ],
      rejects: [
        { input: '=IF(AND(B2="Oui",C2>200),"Remise","Non")', message: 'OR' },
        { input: '=IF(OR(B2="Oui",C2>=200),"Remise","Non")' },
      ],
    });
  });
  test('QCM', () => {
    testExercise(encadrement, { accepts: [['b']], rejects: [{ input: ['a'], message: 'gauche à droite' }] });
    testExercise(ouExclusif, { accepts: [['b']], rejects: [{ input: ['a'] }] });
  });
  test('cas réel', () => {
    testExercise(inscription, {
      task: 0,
      accepts: [
        '=AND(B2>=16,NOT(C2))',
        '=AND(B2>=16,C2=FALSE)',
        { input: '=ET(B2>=16;NON(C2))', language: 'fr' },
      ],
      rejects: [{ input: '=AND(B2>16,NOT(C2))' }, { input: '=AND(B2>=16,C2)' }],
    });
    testExercise(inscription, { task: 1, accepts: ['3'], rejects: [{ input: '2' }] });
  });
});
