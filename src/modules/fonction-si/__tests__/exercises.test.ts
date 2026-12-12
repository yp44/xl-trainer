import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { fraisPort, guillemets, sansSinon, stock } from '../exercises';

describe('fiche SI', () => {
  test('frais de port', () => {
    testExercise(fraisPort, {
      accepts: [
        '=IF(B2>=$F$2,0,$F$1)',
        '=IF(B2<$F$2,$F$1,0)',

        { input: '=SI(B2>=$F$2;0;$F$1)', language: 'fr' },
      ],
      rejects: [
        { input: '=IF(B2>$F$2,0,$F$1)', message: '>=' },
        { input: '=IF(B2>=$F$2,0,4.9)' },
        { input: '=IF(B2>=50,0,$F$1)' },
      ],
    });
  });
  test('QCM', () => {
    testExercise(sansSinon, { accepts: [['b']], rejects: [{ input: ['a'], message: '""' }] });
    testExercise(guillemets, { accepts: [['b']], rejects: [{ input: ['a'] }] });
  });
  test('cas réel', () => {
    testExercise(stock, {
      task: 0,
      accepts: ['=IF(B2<C2,"Commander","")', '=IF(B2>=C2,"","Commander")'],
      rejects: [{ input: '=IF(B2<=C2,"Commander","")' }, { input: '=IF(B2<C2,"Commander")' }],
    });
    testExercise(stock, { task: 1, accepts: ['2'], rejects: [{ input: '3' }] });
  });
});
