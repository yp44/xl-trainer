import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import { anciennete, bornesIncluses, debutApresFin, dureeProjets, magasin, moisRestants } from '../exercises';

describe('fiche DATEDIF, NB.JOURS.OUVRES', () => {
  test('DATEDIF', () => {
    testExercise(anciennete, {
      accepts: ['=DATEDIF(B2,$F$1,"Y")', { input: '=DATEDIF(B2;$F$1;"Y")', language: 'fr' }],
      rejects: [
        { input: '=DATEDIF(B2,F1,"Y")' },
        { input: '=DATEDIF(B2,$F$1,"M")', message: 'années complètes' },
        { input: '=INT(($F$1-B2)/365)' },
      ],
    });
    testExercise(moisRestants, {
      accepts: ['=DATEDIF(B2,$F$1,"YM")'],
      rejects: [{ input: '=DATEDIF(B2,$F$1,"M")', message: 'YM' }, { input: '=DATEDIF(B2,$F$1,"Y")' }],
    });
  });
  test('NB.JOURS.OUVRES', () => {
    testExercise(dureeProjets, {
      accepts: [
        '=NETWORKDAYS(B2,C2,$F$2:$F$4)',
        { input: '=NB.JOURS.OUVRES(B2;C2;$F$2:$F$4)', language: 'fr' },
      ],
      rejects: [
        { input: '=NETWORKDAYS(B2,C2)', message: 'fériés' },
        { input: '=NETWORKDAYS(B2,C2,F2:F4)' },
        { input: '=C2-B2' },
      ],
    });
  });
  test('QCM', () => {
    testExercise(debutApresFin, { accepts: [['c']], rejects: [{ input: ['a'] }] });
    testExercise(bornesIncluses, { accepts: [['b']], rejects: [{ input: ['a'], message: 'bornes' }] });
  });
  test('the facts match the engine', () => {
    const s = { rows: 1, cols: 1, cells: {} };
    expect(evaluateFormula(s, '=DATEDIF(DATE(2026,5,4),DATE(2026,2,15),"D")')).toEqual({ code: 'NUM' });
    expect(evaluateFormula(s, '=NETWORKDAYS(DATE(2026,3,2),DATE(2026,3,6))')).toBe(5);
    expect(evaluateFormula(s, '=WEEKDAY(DATE(2026,7,14),2)')).toBe(2);
    expect(evaluateFormula(s, '=WEEKDAY(DATE(2026,8,15),2)')).toBe(6);
    expect(evaluateFormula(s, '=DATEDIF(DATE(2019,9,2),DATE(2026,3,15),"YM")')).toBe(6);
    expect(evaluateFormula(s, '=NETWORKDAYS.INTL(DATE(2026,7,1),DATE(2026,7,31),11,DATE(2026,7,14))')).toBe(
      26,
    );
    expect(evaluateFormula(s, '=NETWORKDAYS(DATE(2026,3,30),DATE(2026,4,10),DATE(2026,4,6))')).toBe(9);
  });
  test('cas réel', () => {
    testExercise(magasin, {
      task: 0,
      accepts: ['=NETWORKDAYS.INTL(B2,C2,11,$F$2:$F$3)', '=NETWORKDAYS.INTL(B2,C2,"0000001",$F$2:$F$3)'],
      rejects: [{ input: '=NETWORKDAYS.INTL(B2,C2,1,$F$2:$F$3)' }, { input: '=NETWORKDAYS.INTL(B2,C2,11)' }],
    });
    testExercise(magasin, { task: 1, accepts: ['26'], rejects: [{ input: '27' }] });
  });
});
