import { describe, test } from 'vitest';
import { testExercise, type SheetStore } from '@sdk/testing';
import {
  calc,
  classement,
  debloquer,
  diese,
  regionsUniques,
  tableauDeBord,
  totalParRegion,
  ventesNord,
} from '../exercises';

const clear = (cell: string) => (s: SheetStore) => {
  s.goTo(cell);
  s.clearSelection();
};

describe('tableaux dynamiques', () => {
  test('régions sans doublon', () => {
    testExercise(regionsUniques, {
      accepts: ['=UNIQUE(B2:B11)', { input: '=UNIQUE(B2:B11)', language: 'fr' }],
      rejects: [{ input: '=B2:B11' }, { input: '=SORT(UNIQUE(B2:B11))' }, { input: '=UNIQUE(B2:B10)' }],
    });
  });
  test('ventes du Nord', () => {
    testExercise(ventesNord, {
      accepts: ['=FILTER(A2:D11,B2:B11="Nord")', { input: '=FILTRE(A2:D11;B2:B11="Nord")', language: 'fr' }],
      rejects: [
        { input: '=FILTER(A2:A11,B2:B11="Nord")', message: 'A2:D11' },
        { input: '=FILTER(A2:D11,B2:B11="Sud")' },
      ],
    });
  });
  test('classement', () => {
    testExercise(classement, {
      accepts: [
        '=SORT(A2:D11,4,-1)',
        '=SORTBY(A2:D11,D2:D11,-1)',
        { input: '=TRIER(A2:D11;4;-1)', language: 'fr' },
      ],
      rejects: [{ input: '=SORT(A2:D11,4)', message: '-1' }, { input: '=SORT(D2:D11,1,-1)' }],
    });
  });
  test('débloquer le débordement', () => {
    testExercise(debloquer, {
      accepts: [clear('F4')],
      rejects: [{ input: clear('F2'), message: 'Garde' }, { input: clear('F3') }],
    });
  });
  test('QCM', () => {
    testExercise(diese, { accepts: [['b']], rejects: [{ input: ['a'] }] });
    testExercise(calc, { accepts: [['b']], rejects: [{ input: ['c'], message: 'recherche' }] });
  });
  test('total par région', () => {
    testExercise(totalParRegion, {
      accepts: ['=SUMIF(B2:B11,F2#,D2:D11)', { input: '=SOMME.SI(B2:B11;F2#;D2:D11)', language: 'fr' }],
      rejects: [
        { input: '=SUMIF(B2:B11,F2,D2:D11)', message: 'F2#' },
        { input: '=SUMIF(B2:B11,F2:F5,D2:D10)' },
      ],
    });
  });
  test('défi : tableau de bord', () => {
    testExercise(tableauDeBord, {
      task: 0,
      accepts: ['=SORT(UNIQUE(C2:C11))', '=UNIQUE(SORT(C2:C11))'],
      rejects: [{ input: '=UNIQUE(C2:C11)' }],
    });
    testExercise(tableauDeBord, {
      task: 1,
      accepts: ['=COUNTIF(C2:C11,F2#)'],
      rejects: [{ input: '=COUNTIF(C2:C11,F2)' }],
    });
    testExercise(tableauDeBord, {
      task: 2,
      accepts: ['=FILTER(A2:A11,(B2:B11="Nord")*(D2:D11>1000),"Aucune")'],
      rejects: [
        { input: '=FILTER(A2:A11,(B2:B11="Nord")*(D2:D11>1000))' },
        { input: '=FILTER(A2:A11,(B2:B11="Nord")+(D2:D11>1000),"Aucune")' },
      ],
    });
    testExercise(tableauDeBord, { task: 3, accepts: ['4'], rejects: [{ input: '3' }] });
  });
});
