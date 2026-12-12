import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import { finDuMois, finFevrier, livraisons, nombreAffiche, renouvellement } from '../exercises';

describe('fiche MOIS.DECALER, FIN.MOIS, SERIE.JOUR.OUVRE', () => {
  test('MOIS.DECALER', () => {
    testExercise(renouvellement, {
      accepts: ['=EDATE(B2,C2)', { input: '=MOIS.DECALER(B2;C2)', language: 'fr' }],
      rejects: [{ input: '=B2+C2*30', message: '30 jours' }, { input: '=EDATE(B2,12)' }],
    });
  });
  test('FIN.MOIS', () => {
    testExercise(finDuMois, {
      accepts: ['=EOMONTH(B2,0)', { input: '=FIN.MOIS(B2;0)', language: 'fr' }],
      rejects: [{ input: '=EOMONTH(B2,1)', message: '0' }, { input: '=EOMONTH(B2,-1)' }],
    });
  });
  test('QCM', () => {
    testExercise(finFevrier, { accepts: [['b']], rejects: [{ input: ['a'] }] });
    testExercise(nombreAffiche, { accepts: [['b']], rejects: [{ input: ['a'] }] });
  });
  test('the facts match the engine', () => {
    const s = { rows: 1, cols: 1, cells: {} };
    expect(evaluateFormula(s, '=EDATE(DATE(2026,1,31),1)=DATE(2026,2,28)')).toBe(true);
    expect(evaluateFormula(s, '=EOMONTH(DATE(2026,2,3),0)')).toBe(46081);
    expect(evaluateFormula(s, '=EDATE(DATE(2025,8,31),6)=DATE(2026,2,28)')).toBe(true);
    expect(evaluateFormula(s, '=WORKDAY(DATE(2026,4,30),1,DATE(2026,5,1))=DATE(2026,5,4)')).toBe(true);
    expect(evaluateFormula(s, '=EOMONTH(DATE(2028,2,10),0)=DATE(2028,2,29)')).toBe(true);
  });
  test('cas réel', () => {
    testExercise(livraisons, {
      task: 0,
      accepts: ['=WORKDAY(B2,C2,$F$2:$F$3)', { input: '=SERIE.JOUR.OUVRE(B2;C2;$F$2:$F$3)', language: 'fr' }],
      rejects: [{ input: '=WORKDAY(B2,C2)' }, { input: '=B2+C2' }],
    });
    testExercise(livraisons, { task: 1, accepts: ['4'], rejects: [{ input: '1' }] });
  });
});
