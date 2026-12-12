/** Information functions. Sources: Microsoft support page "IS functions". */
import { describe } from 'vitest';
import { E, excelCases } from './helpers';

describe('IS functions', () => {
  excelCases({ A1: null, A2: '=""', A3: 5, A4: 'abc', A5: E.NA, A6: E.DIV0 }, [
    ['=ISBLANK(A1)', true],
    ['=ISBLANK(A2)', false, '"" is not blank'],
    ['=ISBLANK(A3)', false],
    ['=ISNUMBER(A3)', true],
    ['=ISNUMBER("5")', false],
    ['=ISTEXT(A4)', true],
    ['=ISTEXT(A3)', false],
    ['=ISERROR(A5)', true],
    ['=ISERROR(A6)', true],
    ['=ISERROR(A3)', false],
    ['=ISNA(A5)', true],
    ['=ISNA(A6)', false],
    ['=NA()', E.NA],
    ['=TRUE()', true],
    ['=FALSE()', false],
  ]);
});

describe('unknown names', () => {
  excelCases({}, [
    ['=SUMM(1)', E.NAME, 'unknown function'],
    ['=abc+1', E.NAME, 'unknown name'],
  ]);
});
