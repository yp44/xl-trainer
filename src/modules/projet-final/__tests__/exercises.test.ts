import { describe, expect, test } from 'vitest';
import { area, testExercise, type SheetStore } from '@sdk/testing';
import { regionManquante, suiviCommercial } from '../exercises';

const format = (range: string, f: string) => (s: SheetStore) => {
  s.selectArea(area(range));
  expect(s.setFormat(f).ok).toBe(true);
};

describe('projet intermédiaire', () => {
  test('QCM', () => {
    testExercise(regionManquante, { accepts: [['b']], rejects: [{ input: ['a'], message: '4e argument' }] });
  });
  test('défi : noms et taux', () => {
    testExercise(suiviCommercial, {
      task: 0,
      accepts: ['=PROPER(TRIM(A2))', { input: '=NOMPROPRE(SUPPRESPACE(A2))', language: 'fr' }],
      rejects: [{ input: '=PROPER(A2)' }],
    });
    testExercise(suiviCommercial, {
      task: 1,
      accepts: [
        '=XLOOKUP(B2,$H$2:$H$5,$I$2:$I$5,0)',
        '=IFERROR(XLOOKUP(B2,$H$2:$H$5,$I$2:$I$5),0)',
        { input: '=RECHERCHEX(B2;$H$2:$H$5;$I$2:$I$5;0)', language: 'fr' },
      ],
      rejects: [{ input: '=XLOOKUP(B2,$H$2:$H$5,$I$2:$I$5)' }, { input: '=XLOOKUP(B2,H2:H5,I2:I5,0)' }],
    });
  });
  test('défi : commissions', () => {
    testExercise(suiviCommercial, {
      task: 2,
      accepts: ['=IF(C2>=10000,C2*E2,0)', '=IF(C2<10000,0,C2*E2)'],
      rejects: [{ input: '=IF(C2>10000,C2*E2,0)', message: '>=' }, { input: '=C2*E2' }],
    });
  });
  test('défi : synthèse dynamique', () => {
    testExercise(suiviCommercial, {
      task: 3,
      accepts: ['=SORT(UNIQUE(B2:B9))'],
      rejects: [{ input: '=UNIQUE(B2:B9)' }],
    });
    testExercise(suiviCommercial, {
      task: 4,
      accepts: ['=SUMIFS(C2:C9,B2:B9,K2#)', '=SUMIF(B2:B9,K2#,C2:C9)'],
      rejects: [{ input: '=SUMIFS(C2:C9,B2:B9,K2)' }],
    });
    testExercise(suiviCommercial, {
      task: 5,
      accepts: ['=FILTER(D2:D9,F2:F9>0)', '=FILTER(D2:D9,F2:F9<>0)'],
      rejects: [{ input: '=FILTER(D2:D9,C2:C9>=10000)' }],
    });
  });
  test('défi : formats et total', () => {
    testExercise(suiviCommercial, {
      task: 6,
      accepts: [(s) => [format('E2:E9', 'percent0'), format('F2:F9', 'currency')].forEach((f) => f(s))],
      rejects: [{ input: format('E2:E9', 'percent0') }, { input: format('F2:F9', 'currency') }],
    });
    testExercise(suiviCommercial, {
      task: 7,
      accepts: ['2465,5', '2 465,50 €', '2465.5'],
      rejects: [{ input: '2415,5' }],
    });
  });
});
