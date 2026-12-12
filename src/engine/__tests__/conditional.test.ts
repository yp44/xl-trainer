/**
 * COUNTIF(S), SUMIF(S), AVERAGEIF(S), MAXIFS, MINIFS and criteria parsing (docs/FONCTIONS.md §6).
 * Sources: Microsoft support pages for COUNTIF, COUNTIFS, SUMIF, SUMIFS, AVERAGEIF, MAXIFS.
 */
import { describe } from 'vitest';
import { E, excelCases } from './helpers';

// A: region, B: amount, C: product
const sales = {
  A1: 'Nord',
  B1: 100,
  C1: 'Pomme',
  A2: 'Sud',
  B2: 250,
  C2: 'Poire',
  A3: 'nord',
  B3: 300,
  C3: 'Pêche',
  A4: 'Est',
  B4: 'n/a',
  C4: 'Prune',
  A5: null,
  B5: 50,
  C5: 'Pomme*',
  A6: 'Nord',
  B6: 1000,
  C6: 'Pomme verte',
};

describe('COUNTIF criteria', () => {
  excelCases({ ...sales, D1: 5, D2: '5', D3: 7, D4: true, D5: null, D6: '=""', E1: 'Nord' }, [
    ['=COUNTIF(A1:A6,"Nord")', 3, 'case-insensitive'],
    ['=COUNTIF(A1:A6,E1)', 3, 'criterion from a cell'],
    ['=COUNTIF(B1:B6,">200")', 3],
    ['=COUNTIF(B1:B6,">=250")', 3],
    ['=COUNTIF(B1:B6,"<100")', 1],
    ['=COUNTIF(B1:B6,"<>100")', 5, 'every cell except 100, text included'],
    ['=COUNTIF(B1:B6,100)', 1],
    ['=COUNTIF(B1:B6,"100")', 1],
    ['=COUNTIF(B1:B6,">"&B2)', 2, 'concatenated criterion'],
    ['=COUNTIF(A1:A6,"<>Nord")', 3, 'blank cell counts as different'],
    ['=COUNTIF(A1:A6,"<>"&E1)', 3],
    ['=COUNTIF(C1:C6,"Pomme*")', 3, '* wildcard'],
    ['=COUNTIF(C1:C6,"P?che")', 1, '? wildcard'],
    ['=COUNTIF(C1:C6,"Pomme~*")', 1, '~ escapes the wildcard'],
    ['=COUNTIF(C1:C6,"*e")', 5],
    ['=COUNTIF(A1:A6,"")', 1, 'empty criterion matches blank cells'],
    ['=COUNTIF(D1:D6,"")', 2, 'blank cells and "" from formulas'],
    ['=COUNTIF(D1:D6,"=")', 1, 'UNVERIFIED #16: only truly empty cells'],
    ['=COUNTIF(D1:D6,"<>")', 5, 'UNVERIFIED #17: non-empty cells, "" counted'],
    ['=COUNTIF(D1:D6,5)', 2, 'UNVERIFIED #18: matches number 5 and text "5"'],
    ['=COUNTIF(D1:D6,">4")', 2, 'numeric criteria ignore text'],
    ['=COUNTIF(D1:D6,TRUE)', 1],
    ['=COUNTIF(A1:A6,"N*")', 3],
    ['=COUNTIF(A1:A6,">M")', 4, 'text comparison: Nord, Sud, nord, Nord'],
  ]);
});

describe('COUNTIFS', () => {
  excelCases(sales, [
    ['=COUNTIFS(A1:A6,"Nord",B1:B6,">200")', 2],
    ['=COUNTIFS(A1:A6,"Nord")', 3],
    ['=COUNTIFS(A1:A6,"Nord",B1:B5,">200")', E.VALUE, 'ranges of different sizes'],
  ]);
});

describe('SUMIF, SUMIFS', () => {
  excelCases(sales, [
    ['=SUMIF(A1:A6,"Nord",B1:B6)', 1400],
    ['=SUMIF(B1:B6,">200")', 1550, 'without sum_range'],
    ['=SUMIF(C1:C6,"Pomme*",B1:B6)', 1150],
    ['=SUMIF(A1:A6,"Est",B1:B6)', 0, 'text in sum range ignored'],
    ['=SUMIF(A1:A6,"Nord",B1)', 1400, 'sum_range resized from its top-left cell (documented)'],
    ['=SUMIFS(B1:B6,A1:A6,"Nord",C1:C6,"Pomme*")', 1100],
    ['=SUMIFS(B1:B6,A1:A6,"Nord",B1:B6,"<500")', 400],
    ['=SUMIFS(B1:B6,A1:A5,"Nord")', E.VALUE],
  ]);
});

describe('AVERAGEIF(S), MAXIFS, MINIFS', () => {
  excelCases(sales, [
    ['=AVERAGEIF(A1:A6,"Nord",B1:B6)', 1400 / 3],
    ['=AVERAGEIF(A1:A6,"Ouest",B1:B6)', E.DIV0],
    ['=AVERAGEIF(B1:B6,">100")', 1550 / 3],
    ['=AVERAGEIFS(B1:B6,A1:A6,"Nord",B1:B6,"<500")', 200],
    ['=MAXIFS(B1:B6,A1:A6,"Nord")', 1000],
    ['=MINIFS(B1:B6,A1:A6,"Nord")', 100],
    ['=MAXIFS(B1:B6,A1:A6,"Ouest")', 0],
  ]);
});
