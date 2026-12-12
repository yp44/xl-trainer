import { describe, expect, test } from 'vitest';
import { createSheetStore } from '@sdk/sheet';
import { evaluateFormula, testExercise } from '@sdk/testing';
import {
  age,
  celluleDate,
  conges,
  construireDate,
  finDeMois,
  heuresTravaillees,
  joursOuvres,
  joursRestants,
  moisCommande,
} from '../exercises';

describe('dates et heures', () => {
  test('the facts the module states', () => {
    const empty = { rows: 2, cols: 2, cells: {} };
    expect(evaluateFormula(empty, '=DATE(2027,1,1)')).toBe(46388);
    expect(evaluateFormula(empty, '=DATE(2026,3,15)')).toBe(46096);
  });
  test('QCM', () => {
    testExercise(celluleDate, { accepts: [['b']], rejects: [{ input: ['c'], message: '1900' }] });
  });
  test('construire une date', () => {
    testExercise(construireDate, {
      accepts: ['=DATE(A2,B2,C2)', { input: '=DATE(A2;B2;C2)', language: 'fr' }],
      rejects: [{ input: '=DATE(A2,C2,B2)' }, { input: '=A2&"/"&B2&"/"&C2' }],
    });
  });
  test('mois', () => {
    testExercise(moisCommande, {
      accepts: ['=MONTH(A2)', { input: '=MOIS(A2)', language: 'fr' }],
      rejects: [{ input: '=DAY(A2)' }],
    });
  });
  test('jours restants', () => {
    testExercise(joursRestants, {
      accepts: ['=B2-TODAY()', { input: '=B2-AUJOURDHUI()', language: 'fr' }],
      rejects: [{ input: '=TODAY()-B2', message: 'inversés' }, { input: '=B2-46096' }],
    });
  });
  test('âge', () => {
    testExercise(age, {
      accepts: ['=DATEDIF(B2,TODAY(),"Y")', { input: '=DATEDIF(B2;AUJOURDHUI();"Y")', language: 'fr' }],
      rejects: [{ input: '=(TODAY()-B2)/365', message: '365' }, { input: '=YEAR(TODAY())-YEAR(B2)' }],
    });
  });
  test('jours ouvrés', () => {
    testExercise(joursOuvres, {
      accepts: [
        '=NETWORKDAYS(B2,C2,$G$2:$G$5)',
        { input: '=NB.JOURS.OUVRES(B2;C2;$G$2:$G$5)', language: 'fr' },
      ],
      rejects: [{ input: '=NETWORKDAYS(B2,C2)', message: 'fériés' }, { input: '=C2-B2' }],
    });
  });
  test('fin de mois', () => {
    testExercise(finDeMois, {
      accepts: ['=EOMONTH(A2,0)', { input: '=FIN.MOIS(A2;0)', language: 'fr' }],
      rejects: [{ input: '=EOMONTH(A2,1)' }, { input: '=EDATE(A2,0)' }],
    });
  });
  test('heures en nombre', () => {
    testExercise(heuresTravaillees, {
      accepts: ['=(C2-B2)*24', '=24*(C2-B2)', '=HOUR(C2-B2)+MINUTE(C2-B2)/60'],
      rejects: [{ input: '=C2-B2', message: '24' }, { input: '=C2*24-B2' }],
    });
  });
  test('défi : congés', () => {
    testExercise(conges, {
      task: 0,
      accepts: ['=C2-B2+1', '=DAYS(C2,B2)+1'],
      rejects: [{ input: '=C2-B2' }],
    });
    testExercise(conges, {
      task: 1,
      accepts: ['=NETWORKDAYS(B2,C2,$G$2:$G$6)'],
      rejects: [{ input: '=NETWORKDAYS(B2,C2)' }],
    });
    testExercise(conges, {
      task: 2,
      accepts: ['=WORKDAY(C2,1,$G$2:$G$6)'],
      rejects: [{ input: '=C2+1' }, { input: '=WORKDAY(C2,1)' }],
    });
    testExercise(conges, { task: 3, accepts: ['36'], rejects: [{ input: '40' }] });
    // The announced total is the sum of the working days the solution computes.
    if (conges.type !== 'challenge') throw new Error();
    const s = createSheetStore(conges.sheet, { language: 'en' });
    s.goTo('E2');
    s.commit('=NETWORKDAYS(B2,C2,$G$2:$G$6)');
    s.goTo('E2:E6');
    s.fillDown();
    s.goTo('E7');
    s.commit('=SUM(E2:E6)');
    expect(s.wb.getValue(s.sheet, 'E7')).toBe(36);
  });
});
