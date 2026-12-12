/** Math and statistical functions. Sources: Microsoft support pages of each function. */
import { describe } from 'vitest';
import { E, excelCases } from './helpers';

// A1:A6 = 10, "abc", TRUE, empty, 20, "5" (text)
const mixed = { A1: 10, A2: 'abc', A3: true, A4: null, A5: 20, A6: '5' };

describe('SUM', () => {
  excelCases(mixed, [
    ['=SUM(A1:A6)', 30, 'text, booleans and empty cells in a range are ignored'],
    ['=SUM(1,2,3)', 6],
    ['=SUM(TRUE,1)', 2, 'direct boolean counts'],
    ['=SUM("3",1)', 4, 'direct numeric text is converted'],
    ['=SUM("abc",1)', E.VALUE, 'direct non-numeric text'],
    ['=SUM(A1:A6,5)', 35],
    ['=SUM(A1,A3)', 10, 'single-cell reference behaves like a range: TRUE ignored'],
    ['=SUM(A4)', 0],
    ['=SUM(1/0,2)', E.DIV0],
    ['=SUM(A1,,2)', 12, 'missing argument is 0'],
  ]);
  excelCases({ A1: 1, A2: E.NA }, [['=SUM(A1:A2)', E.NA, 'errors in ranges propagate']]);
});

describe('AVERAGE', () => {
  excelCases(mixed, [
    ['=AVERAGE(A1:A6)', 15, 'only numbers of the range'],
    ['=AVERAGE(A1,A5,0)', 10, 'zeros count'],
    ['=AVERAGE(A2:A4)', E.DIV0, 'no numeric value'],
    ['=AVERAGE(TRUE,3)', 2],
    ['=AVERAGE("abc",3)', E.VALUE],
  ]);
});

describe('COUNT, COUNTA, COUNTBLANK', () => {
  excelCases({ ...mixed, A7: E.DIV0, A8: '=""' }, [
    ['=COUNT(A1:A8)', 2, 'only numbers in ranges, errors ignored'],
    ['=COUNT(1,"2","abc",TRUE)', 3, 'direct: numbers, numeric text, booleans'],
    ['=COUNTA(A1:A8)', 7, 'everything except empty cells, including errors and ""'],
    ['=COUNTA(1,"",TRUE)', 3],
    ['=COUNTBLANK(A1:A8)', 2, 'empty cells and ""'],
  ]);
});

describe('MIN, MAX, LARGE, SMALL', () => {
  excelCases({ ...mixed, B1: 'x', B2: null }, [
    ['=MIN(A1:A6)', 10],
    ['=MAX(A1:A6)', 20],
    ['=MAX(B1:B2)', 0, 'no number → 0'],
    ['=MIN(B1:B2)', 0],
    ['=MAX(A1:A6,30)', 30],
    ['=MIN(TRUE,5)', 1],
    ['=MAX("abc",1)', E.VALUE],
    ['=LARGE(A1:A6,1)', 20],
    ['=LARGE(A1:A6,2)', 10],
    ['=SMALL(A1:A6,1)', 10],
    ['=LARGE(A1:A6,3)', E.NUM],
    ['=SMALL(A1:A6,0)', E.NUM],
  ]);
});

describe('ROUND family', () => {
  excelCases({}, [
    ['=ROUND(2.5,0)', 3, 'half away from zero'],
    ['=ROUND(-2.5,0)', -3],
    ['=ROUND(2.4,0)', 2],
    ['=ROUND(3.14159,2)', 3.14],
    ['=ROUND(1234,-2)', 1200],
    ['=ROUND(1250,-2)', 1300],
    ['=ROUND(1.005,2)', 1.01, 'UNVERIFIED #19'],
    ['=ROUND(2.675,2)', 2.68, 'UNVERIFIED #19'],
    ['=ROUND(0.285,2)', 0.29, 'UNVERIFIED #19'],
    ['=ROUND(1.5,)', 2, 'missing digits = 0'],
    ['=ROUNDUP(3.2,0)', 4],
    ['=ROUNDUP(-3.2,0)', -4, 'away from zero'],
    ['=ROUNDUP(3.14159,3)', 3.142],
    ['=ROUNDUP(31415.92654,-2)', 31500],
    ['=ROUNDDOWN(3.9,0)', 3],
    ['=ROUNDDOWN(-3.9,0)', -3, 'toward zero'],
    ['=ROUNDDOWN(3.14159,3)', 3.141],
    ['=INT(8.9)', 8],
    ['=INT(-8.9)', -9],
    ['=INT(-2.5)', -3],
    ['=MROUND(10,3)', 9],
    ['=MROUND(-10,-3)', -9],
    ['=MROUND(1.3,0.2)', 1.4],
    ['=MROUND(5,-2)', E.NUM, 'different signs'],
    ['=MROUND(7.5,5)', 10, 'half away from zero'],
    ['=ROUND("abc",1)', E.VALUE],
  ]);
});

describe('ABS, MOD, PRODUCT', () => {
  excelCases({ A1: 2, A2: 'x', A3: 3 }, [
    ['=ABS(-4)', 4],
    ['=MOD(3,2)', 1],
    ['=MOD(-3,2)', 1, 'result has the sign of the divisor'],
    ['=MOD(3,-2)', -1],
    ['=MOD(-3,-2)', -1],
    ['=MOD(5,0)', E.DIV0],
    ['=MOD(5.5,2)', 1.5],
    ['=PRODUCT(A1:A3)', 6, 'text in range ignored'],
    ['=PRODUCT(2,"3")', 6],
  ]);
});

describe('SUMPRODUCT', () => {
  const cells = { A1: 'Nord', A2: 'Sud', A3: 'Nord', B1: 10, B2: 20, B3: 30, C1: 2, C2: 3, C3: 'x' };
  excelCases(cells, [
    ['=SUMPRODUCT(B1:B3,C1:C3)', 80, 'text treated as 0'],
    ['=SUMPRODUCT(B1:B3)', 60],
    ['=SUMPRODUCT((A1:A3="Nord")*B1:B3)', 40],
    ['=SUMPRODUCT(A1:A3="Nord",B1:B3)', 0, 'booleans in arrays count as 0'],
    ['=SUMPRODUCT(--(A1:A3="Nord"),B1:B3)', 40],
    ['=SUMPRODUCT(B1:B3,C1:C2)', E.VALUE, 'different sizes'],
  ]);
});
