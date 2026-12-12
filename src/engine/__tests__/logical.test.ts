/** Logical functions. Sources: Microsoft support pages for IF, AND, OR, NOT, XOR, IFERROR, IFNA, IFS, SWITCH. */
import { describe } from 'vitest';
import { E, excelCases } from './helpers';

describe('IF', () => {
  excelCases({ A1: 12, A2: 'oui', A3: null, B1: 'abc' }, [
    ['=IF(A1>=10,"Admis","Recalé")', 'Admis'],
    ['=IF(A1<10,"Admis","Recalé")', 'Recalé'],
    ['=IF(A1<10,"x")', false, 'missing value_if_false → FALSE'],
    ['=IF(A1<10,"x",)', 0, 'empty value_if_false → 0'],
    ['=IF(A1>10,,"y")', 0, 'empty value_if_true → 0'],
    ['=IF(A2="OUI",1,2)', 1, 'comparison is case-insensitive'],
    ['=IF(5,"v","f")', 'v', 'non-zero number is TRUE'],
    ['=IF(0,"v","f")', 'f'],
    ['=IF(A3,"v","f")', 'f', 'empty cell is FALSE'],
    ['=IF(B1,"v","f")', E.VALUE, 'text condition'],
    ['=IF(TRUE,1,1/0)', 1, 'only the chosen branch is evaluated'],
    ['=IF(FALSE,1/0,2)', 2],
    ['=IF(1/0,1,2)', E.DIV0],
    ['=IF(A1>10,IF(A1>15,"A","B"),"C")', 'B'],
    ['=IF(A3="","vide","plein")', 'vide'],
  ]);
});

describe('AND, OR, NOT, XOR', () => {
  excelCases({ A1: true, A2: false, A3: 'x', A4: null, B1: 'x', B2: null }, [
    ['=AND(TRUE,TRUE)', true],
    ['=AND(TRUE,FALSE)', false],
    ['=AND(1,2)', true],
    ['=AND(1,0)', false],
    ['=AND(A1:A4)', false, 'text and empty cells in ranges ignored'],
    ['=OR(A1:A4)', true],
    ['=AND(A1,A3)', true, 'text in a reference is ignored'],
    ['=AND(B1:B2)', E.VALUE, 'no logical value at all'],
    ['=OR(FALSE,FALSE)', false],
    ['=OR(5>3,1/0)', E.DIV0],
    ['=AND("abc",TRUE)', E.VALUE],
    ['=NOT(TRUE)', false],
    ['=NOT(0)', true],
    ['=XOR(TRUE,TRUE)', false],
    ['=XOR(TRUE,FALSE,TRUE,TRUE)', true, 'odd number of TRUE'],
  ]);
});

describe('IFERROR, IFNA', () => {
  excelCases({ A1: 10, A2: 0, A3: null }, [
    ['=IFERROR(A1/A2,"erreur")', 'erreur'],
    ['=IFERROR(A1/2,"erreur")', 5],
    ['=IFERROR(#N/A,0)', 0],
    ['=IFERROR(A3,"x")', 0, 'UNVERIFIED #14: empty reference returns 0'],
    ['=IFNA(#N/A,"absent")', 'absent'],
    ['=IFNA(1/0,"absent")', E.DIV0, 'only #N/A is caught'],
    ['=IFNA(3,"absent")', 3],
  ]);
});

describe('IFS, SWITCH', () => {
  excelCases({ A1: 14 }, [
    ['=IFS(A1>=16,"TB",A1>=14,"B",A1>=12,"AB",TRUE,"Passable")', 'B'],
    ['=IFS(A1>20,"x")', E.NA, 'no condition is TRUE'],
    ['=IFS(A1>20,"x",TRUE,"sinon")', 'sinon'],
    ['=IFS(A1>10,"ok",1/0,"x")', 'ok', 'evaluation stops at the first TRUE condition'],
    ['=SWITCH(2,1,"un",2,"deux","autre")', 'deux'],
    ['=SWITCH(9,1,"un",2,"deux","autre")', 'autre'],
    ['=SWITCH(9,1,"un",2,"deux")', E.NA],
    ['=SWITCH("a","A",1,2)', 1, 'UNVERIFIED #23: case-insensitive'],
  ]);
});
