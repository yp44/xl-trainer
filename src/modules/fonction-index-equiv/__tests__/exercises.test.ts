import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import { equivDefaut, grilleTarifs, indexHorsPlage, nieme, positionClient, prixParNom } from '../exercises';

describe('fiche INDEX, EQUIV, EQUIVX', () => {
  test('INDEX', () => {
    testExercise(nieme, {
      accepts: ['=INDEX(A2:A7,E1)', '=INDEX(A2:B7,E1,1)', { input: '=INDEX(A2:A7;E1)', language: 'fr' }],
      rejects: [{ input: '=INDEX(A1:A7,E1)', message: 'A2' }, { input: '=INDEX(A2:A7,3)' }, { input: '=A4' }],
    });
  });
  test('EQUIV, EQUIVX', () => {
    testExercise(positionClient, {
      accepts: [
        '=MATCH(E1,A2:A7,0)',
        '=XMATCH(E1,A2:A7)',
        { input: '=EQUIV(E1;A2:A7;0)', language: 'fr' },
        { input: '=EQUIVX(E1;A2:A7)', language: 'fr' },
      ],
      rejects: [{ input: '=MATCH(E1,A2:A7)' }, { input: '=MATCH(E1,A1:A7,0)' }, { input: '=4' }],
    });
  });
  test('INDEX et EQUIV', () => {
    testExercise(prixParNom, {
      accepts: [
        '=INDEX($C$2:$C$6,MATCH(E2,$A$2:$A$6,0))',
        '=INDEX($A$2:$C$6,MATCH(E2,$A$2:$A$6,0),3)',
        { input: '=INDEX($C$2:$C$6;EQUIV(E2;$A$2:$A$6;0))', language: 'fr' },
      ],
      rejects: [
        { input: '=INDEX(C2:C6,MATCH(E2,A2:A6,0))' },
        { input: '=INDEX($C$2:$C$6,MATCH(E2,$A$1:$A$6,0))' },
        { input: '=XLOOKUP(E2,$A$2:$A$6,$C$2:$C$6)' },
      ],
    });
  });
  test('QCM', () => {
    testExercise(indexHorsPlage, { accepts: [['c']], rejects: [{ input: ['b'] }] });
    testExercise(equivDefaut, { accepts: [['b']], rejects: [{ input: ['a'], message: 'exacte' }] });
  });
  test('the quiz facts match the engine', () => {
    const s = { rows: 6, cols: 1, cells: { A1: 10, A2: 20, A3: 30 } };
    expect(evaluateFormula(s, '=MATCH(25,A1:A3)')).toBe(2);
    expect(evaluateFormula(s, '=INDEX(A1:A6,8)')).toEqual({ code: 'REF' });
  });
  test('cas réel', () => {
    testExercise(grilleTarifs, {
      task: 0,
      accepts: [
        '=INDEX($B$2:$D$5,MATCH(G1,$A$2:$A$5,0),MATCH(G2,$B$1:$D$1,0))',
        '=INDEX(B2:D5,XMATCH(G1,A2:A5),MATCH(G2,B1:D1,0))',
      ],
      rejects: [{ input: '=INDEX(B2:D5,MATCH(G1,A2:A5,0),2)' }, { input: '=C4' }],
    });
    testExercise(grilleTarifs, { task: 1, accepts: ['60'], rejects: [{ input: '39' }] });
  });
});
