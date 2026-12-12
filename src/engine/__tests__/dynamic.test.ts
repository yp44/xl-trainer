/**
 * Dynamic array functions, evaluated through aggregations so that the result is a single value.
 * Spilling itself is tested in src/workbook/__tests__/spill.test.ts.
 * Sources: Microsoft support pages for FILTER, SORT, SORTBY, UNIQUE, SEQUENCE.
 */
import { describe } from 'vitest';
import { E, excelCases } from './helpers';

const data = {
  A1: 'Nord',
  B1: 100,
  A2: 'Sud',
  B2: 250,
  A3: 'nord',
  B3: 300,
  A4: 'Est',
  B4: 50,
  A5: 'Sud',
  B5: 75,
};

describe('FILTER', () => {
  excelCases(data, [
    ['=SUM(FILTER(B1:B5,A1:A5="Nord"))', 400],
    ['=ROWS(FILTER(A1:B5,B1:B5>90))', 3],
    ['=COLUMNS(FILTER(A1:B5,B1:B5>90))', 2],
    ['=FILTER(B1:B5,B1:B5>1000)', E.CALC, 'empty result'],
    ['=FILTER(B1:B5,B1:B5>1000,"Aucun")', 'Aucun'],
    ['=SUM(FILTER(B1:B5,(A1:A5="Sud")*(B1:B5>100)))', 250, 'AND with *'],
    ['=SUM(FILTER(B1:B5,(A1:A5="Est")+(B1:B5>280)))', 350, 'OR with +'],
    ['=FILTER(B1:B5,A1:A4="Nord")', E.VALUE, 'include has the wrong size'],
  ]);
});

describe('SORT, SORTBY', () => {
  excelCases(data, [
    ['=INDEX(SORT(B1:B5),1)', 50],
    ['=INDEX(SORT(B1:B5,1,-1),1)', 300],
    ['=INDEX(SORT(A1:B5,2,-1),1,1)', 'nord'],
    ['=INDEX(SORT(A1:A5),1)', 'Est'],
    ['=INDEX(SORTBY(A1:A5,B1:B5,-1),2)', 'Sud'],
    ['=INDEX(SORTBY(A1:A5,B1:B5,1),1)', 'Est'],
  ]);
});

describe('UNIQUE', () => {
  excelCases(data, [
    ['=ROWS(UNIQUE(A1:A5))', 3, 'comparison is case-insensitive (Nord = nord)'],
    ['=INDEX(UNIQUE(A1:A5),1)', 'Nord', 'UNVERIFIED #26: first occurrence kept'],
    ['=ROWS(UNIQUE(A1:A5,FALSE,TRUE))', 1, 'exactly_once: only Est'],
    ['=INDEX(UNIQUE(A1:A5,FALSE,TRUE),1)', 'Est'],
  ]);
});

describe('SEQUENCE', () => {
  excelCases({}, [
    ['=SUM(SEQUENCE(10))', 55],
    ['=ROWS(SEQUENCE(3,4))', 3],
    ['=COLUMNS(SEQUENCE(3,4))', 4],
    ['=INDEX(SEQUENCE(3,1,10,5),3)', 20],
    ['=SEQUENCE(0)', E.CALC],
  ]);
});

describe('array arithmetic', () => {
  excelCases(data, [
    ['=SUM(B1:B5*2)', 1550],
    ['=SUM((A1:A5="Sud")*B1:B5)', 325],
    ['=SUM(LEN(A1:A5))', 17, 'scalar functions are lifted over arrays'],
  ]);
});
