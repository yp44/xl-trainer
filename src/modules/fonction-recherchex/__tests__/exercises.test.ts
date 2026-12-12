import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import {
  derniereCommande,
  modeSuperieur,
  nomParMatricule,
  taillesDifferentes,
  tarifPoids,
} from '../exercises';

describe('fiche RECHERCHEX', () => {
  test('valeur si absent', () => {
    testExercise(nomParMatricule, {
      accepts: [
        '=XLOOKUP(E2,$C$2:$C$7,$A$2:$A$7,"Inconnu")',
        '=IFNA(XLOOKUP(E2,$C$2:$C$7,$A$2:$A$7),"Inconnu")',
        { input: '=RECHERCHEX(E2;$C$2:$C$7;$A$2:$A$7;"Inconnu")', language: 'fr' },
      ],
      rejects: [
        { input: '=XLOOKUP(E2,$C$2:$C$7,$A$2:$A$7)' },
        { input: '=XLOOKUP(E2,C2:C7,A2:A7,"Inconnu")' },
        { input: '=XLOOKUP(E2,$C$2:$C$7,$B$2:$B$7,"Inconnu")' },
      ],
    });
  });
  test('mode de correspondance', () => {
    testExercise(tarifPoids, {
      accepts: ['=XLOOKUP(B2,$E$2:$E$6,$F$2:$F$6,,-1)', '=XLOOKUP(B2,$E$2:$E$6,$F$2:$F$6,"",-1)'],
      rejects: [
        { input: '=XLOOKUP(B2,$E$2:$E$6,$F$2:$F$6,,1)', message: 'mode -1' },
        { input: '=XLOOKUP(B2,$E$2:$E$6,$F$2:$F$6)' },
      ],
    });
  });
  test('QCM', () => {
    testExercise(taillesDifferentes, { accepts: [['b']], rejects: [{ input: ['c'] }] });
    testExercise(modeSuperieur, { accepts: [['b']], rejects: [{ input: ['a'], message: '-1' }] });
  });
  test('the quiz facts match the engine', () => {
    const s = { rows: 3, cols: 2, cells: { A1: 10, A2: 20, A3: 30, B1: 'a', B2: 'b' } };
    expect(evaluateFormula(s, '=XLOOKUP(25,A1:A3,A1:A3,,1)')).toBe(30);
    expect(evaluateFormula(s, '=XLOOKUP(25,A1:A3,A1:A3,,-1)')).toBe(20);
    expect(evaluateFormula(s, '=XLOOKUP(20,A1:A3,B1:B2)')).toEqual({ code: 'VALUE' });
  });
  test('cas réel', () => {
    testExercise(derniereCommande, {
      task: 0,
      accepts: ['=XLOOKUP(E2,$B$2:$B$8,$C$2:$C$8,,0,-1)', '=XLOOKUP(E2,$B$2:$B$8,$C$2:$C$8,,,-1)'],
      rejects: [{ input: '=XLOOKUP(E2,$B$2:$B$8,$C$2:$C$8)' }, { input: '=XLOOKUP(E2,B2:B8,C2:C8,,0,-1)' }],
    });
    testExercise(derniereCommande, { task: 1, accepts: ['640'], rejects: [{ input: '420' }] });
  });
});
