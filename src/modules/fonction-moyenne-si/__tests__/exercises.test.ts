import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import {
  aucuneEquipe,
  delaisLivraison,
  maxSansLigne,
  meilleureNote,
  moyenneEquipe,
  moyenneEquipeNiveau,
} from '../exercises';

describe('fiche MOYENNE.SI, MAX.SI.ENS, MIN.SI.ENS', () => {
  test('MOYENNE.SI', () => {
    testExercise(moyenneEquipe, {
      accepts: [
        '=AVERAGEIF($B$2:$B$9,F2,$D$2:$D$9)',
        { input: '=MOYENNE.SI($B$2:$B$9;F2;$D$2:$D$9)', language: 'fr' },
      ],
      rejects: [
        { input: '=AVERAGEIF($D$2:$D$9,F2,$B$2:$B$9)', message: 'DIV/0' },
        { input: '=AVERAGEIF(B2:B9,F2,D2:D9)' },
        { input: '=AVERAGEIFS($D$2:$D$9,$B$2:$B$9,F2)', message: 'AVERAGEIF' },
      ],
    });
  });
  test('MOYENNE.SI.ENS', () => {
    testExercise(moyenneEquipeNiveau, {
      accepts: [
        '=AVERAGEIFS(D2:D9,B2:B9,G1,C2:C9,G2)',
        { input: '=MOYENNE.SI.ENS(D2:D9;C2:C9;G2;B2:B9;G1)', language: 'fr' },
      ],
      rejects: [
        { input: '=AVERAGEIFS(D2:D9,B2:B9,"Bleue",C2:C9,"Junior")' },
        { input: '=AVERAGEIF(B2:B9,G1,D2:D9)' },
      ],
    });
  });
  test('MAX.SI.ENS, MIN.SI.ENS', () => {
    testExercise(meilleureNote, {
      task: 0,
      accepts: [
        '=MAXIFS($D$2:$D$9,$B$2:$B$9,F2)',
        { input: '=MAX.SI.ENS($D$2:$D$9;$B$2:$B$9;F2)', language: 'fr' },
      ],
      rejects: [{ input: '=MAXIFS(D2:D9,B2:B9,F2)' }, { input: '=MAX($D$2:$D$9)' }],
    });
    testExercise(meilleureNote, {
      task: 1,
      accepts: [
        '=MINIFS($D$2:$D$9,$B$2:$B$9,F2)',
        { input: '=MIN.SI.ENS($D$2:$D$9;$B$2:$B$9;F2)', language: 'fr' },
      ],
      rejects: [{ input: '=MAXIFS($D$2:$D$9,$B$2:$B$9,F2)' }],
    });
  });
  test('QCM', () => {
    testExercise(aucuneEquipe, { accepts: [['b']], rejects: [{ input: ['a'], message: 'moyenne' }] });
    testExercise(maxSansLigne, { accepts: [['a']], rejects: [{ input: ['c'] }] });
  });
  test('the quiz facts match the engine', () => {
    const s = { rows: 2, cols: 2, cells: { A1: 'Bleue', A2: 'Rouge', B1: 5, B2: 7 } };
    expect(evaluateFormula(s, '=AVERAGEIF(A1:A2,"Jaune",B1:B2)')).toEqual({ code: 'DIV0' });
    expect(evaluateFormula(s, '=MAXIFS(B1:B2,A1:A2,"Jaune")')).toBe(0);
    expect(evaluateFormula(s, '=MINIFS(B1:B2,A1:A2,"Jaune")')).toBe(0);
  });
  test('cas réel', () => {
    testExercise(delaisLivraison, {
      task: 0,
      accepts: [
        '=IFERROR(AVERAGEIF($B$2:$B$9,E2,$C$2:$C$9),"-")',
        '=IFERROR(AVERAGEIFS($C$2:$C$9,$B$2:$B$9,E2),"-")',
      ],
      rejects: [{ input: '=AVERAGEIF($B$2:$B$9,E2,$C$2:$C$9)' }],
    });
    testExercise(delaisLivraison, {
      task: 1,
      accepts: ['=MAXIFS($C$2:$C$9,$B$2:$B$9,E2)'],
      rejects: [{ input: '=MAX($C$2:$C$9)' }, { input: '=MINIFS($C$2:$C$9,$B$2:$B$9,E2)' }],
    });
  });
});
