import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import { casse, identifiant, introuvable, nouvelleAnnee, separateurs, statutsRemise } from '../exercises';

describe('fiche TROUVE, CHERCHE, SUBSTITUE, REMPLACER', () => {
  test('TROUVE, CHERCHE', () => {
    testExercise(identifiant, {
      accepts: ['=LEFT(A2,FIND("@",A2)-1)', { input: '=GAUCHE(A2;TROUVE("@";A2)-1)', language: 'fr' }],
      rejects: [{ input: '=LEFT(A2,FIND("@",A2))', message: '-1' }, { input: '=LEFT(A2,10)' }],
    });
    testExercise(introuvable, {
      accepts: [
        '=IF(ISNUMBER(SEARCH("urgent",A2)),"Urgent","Normal")',
        '=IFERROR(IF(SEARCH("urgent",A2),"Urgent"),"Normal")',
        { input: '=SI(ESTNUM(CHERCHE("urgent";A2));"Urgent";"Normal")', language: 'fr' },
      ],
      rejects: [
        { input: '=IF(ISNUMBER(FIND("urgent",A2)),"Urgent","Normal")' },
        { input: '=IF(SEARCH("urgent",A2),"Urgent","Normal")' },
      ],
    });
  });
  test('SUBSTITUE', () => {
    testExercise(separateurs, {
      accepts: ['=SUBSTITUTE(A2,".","")', { input: '=SUBSTITUE(A2;".";"")', language: 'fr' }],
      rejects: [
        { input: '=SUBSTITUTE(A2,".","",1)', message: '4e argument' },
        { input: '=SUBSTITUTE(A2,"."," ")' },
      ],
    });
  });
  test('QCM', () => {
    testExercise(casse, { accepts: [['b']], rejects: [{ input: ['a'], message: 'casse' }] });
    testExercise(nouvelleAnnee, { accepts: [['b']], rejects: [{ input: ['a'] }] });
  });
  test('the facts match the engine', () => {
    const s = { rows: 1, cols: 1, cells: {} };
    expect(evaluateFormula(s, '=FIND("e","Excel")')).toBe(4);
    expect(evaluateFormula(s, '=SEARCH("e","Excel")')).toBe(1);
    expect(evaluateFormula(s, '=FIND("x","Word")')).toEqual({ code: 'VALUE' });
    expect(evaluateFormula(s, '=REPLACE("2025-2025-B",6,4,"2026")')).toBe('2025-2026-B');
    expect(evaluateFormula(s, '=REPLACE("FR-2025-A",4,4,"2026")')).toBe('FR-2026-A');
    expect(evaluateFormula(s, '=SUBSTITUTE("En cours","en cours","x")')).toBe('En cours');
    expect(evaluateFormula(s, '=FIND("@","lea.martin@exemple.fr")')).toBe(11);
  });
  test('cas réel', () => {
    testExercise(statutsRemise, {
      task: 0,
      accepts: ['=SUBSTITUTE(A2,"en cours","en attente")'],
      rejects: [{ input: '=SUBSTITUTE(A2,"cours","attente")' }, { input: '=REPLACE(A2,10,8,"en attente")' }],
    });
    testExercise(statutsRemise, {
      task: 1,
      accepts: ['=COUNTIF(A2:A6,"*cours*")', '=SUMPRODUCT(--ISNUMBER(SEARCH("cours",A2:A6)))'],
      rejects: [{ input: '=COUNTIF(A2:A6,"cours")' }, { input: '=3' }],
    });
  });
});
