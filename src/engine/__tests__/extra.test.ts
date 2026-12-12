/** Additional rules: format codes, text parsing, criteria variants, arrays and parse errors. */
import { describe, expect, test } from 'vitest';
import { enToFrFormatCode, frToEnFormatCode } from '../locale/formatCodes';
import { parseNumericText } from '../textNumber';
import { makeMatcher } from '../criteria';
import { parseFormula } from '../formula';
import { formatValue } from '../numberFormat';
import { roundDirected, roundHalfAway, toExcelExponential } from '../numbers';
import { ExcelError, EMPTY } from '../values';
import { E, excelCases } from './helpers';

describe('format code translation', () => {
  test.each([
    ['jj/mm/aaaa', 'dd/mm/yyyy'],
    ['JJJJ', 'DDDD'],
    ['# ##0,00', '#,##0.00'],
    ['0,00 "jours"', '0.00 "jours"'],
    ['hh:mm AM/PM', 'hh:mm AM/PM'],
    ['h A/P', 'h A/P'],
    ['\\j0', '\\j0'],
    ['Standard', 'General'],
  ])('%s ↔ %s', (fr, en) => {
    expect(frToEnFormatCode(fr)).toBe(en);
    expect(enToFrFormatCode(en)).toBe(fr);
  });
});

describe('numeric text', () => {
  const T = 46096;
  test.each([
    ['15 mars 2026', 'fr', 46096],
    ['15-mars', 'fr', 46096],
    ['15-Mar-2026', 'en', 46096],
    ['15 janv. 26', 'fr', 46037],
    ['2026-03-15', 'fr', 46096],
    ['15/03/26', 'fr', 46096],
    ['1/1/30', 'en', 10959],
    ['2:30 PM', 'en', 14.5 / 24],
    ['12:00 AM', 'en', 0],
    [',5', 'fr', 0.5],
    ['+3', 'en', 3],
    ['1 234,5', 'fr', 1234.5],
  ] as const)('%s (%s)', (t, l, v) => {
    expect(parseNumericText(t, l, T)?.value).toBeCloseTo(v, 10);
  });
  test.each([
    ['2:30 PM', 'fr'],
    ['25:00', 'fr'],
    ['13:00 PM', 'en'],
    ['15 foo 2026', 'fr'],
    ['32/01/2026', 'fr'],
    ['2026-02-30', 'en'],
    ['1,23,4', 'en'],
    ['abc', 'en'],
    ['', 'en'],
  ] as const)('%s (%s) is not a number', (t, l) => {
    expect(parseNumericText(t, l, T)).toBeUndefined();
  });
});

describe('criteria variants', () => {
  const m = (c: Parameters<typeof makeMatcher>[0], l: 'fr' | 'en' = 'en') => makeMatcher(c, l, 46096);
  test('booleans written as text', () => {
    expect(m('TRUE')(true)).toBe(true);
    expect(m('VRAI', 'fr')(true)).toBe(true);
    expect(m('<>FALSE')(true)).toBe(true);
  });
  test('error criteria', () => {
    expect(m('#N/A')(new ExcelError('NA'))).toBe(true);
    expect(m('<>#N/A')(new ExcelError('NA'))).toBe(false);
    expect(m('<>#N/A')(1)).toBe(true);
    expect(m('>#N/A')(1)).toBe(false);
    expect(m(new ExcelError('DIV0'))(new ExcelError('DIV0'))).toBe(true);
  });
  test('text comparison operators', () => {
    expect(m('<=b')('a')).toBe(true);
    expect(m('<b')('c')).toBe(false);
    expect(m('<>a*')('abc')).toBe(false);
    expect(m('<>a*')('xyz')).toBe(true);
  });
  test('empty criterion cell and other operators with empty value', () => {
    // Microsoft docs (COUNTIFS): a reference to an empty cell is treated as 0
    expect(m(EMPTY)(EMPTY)).toBe(false);
    expect(m(EMPTY)(0)).toBe(true);
    expect(m('>')(1)).toBe(false);
    expect(m('>=5')(5)).toBe(true);
    expect(m('<=5')(6)).toBe(false);
    expect(m('=5')('5')).toBe(true);
  });
  test('decimal comma in French criteria', () => {
    expect(m('>2,5', 'fr')(3)).toBe(true);
  });
});

describe('number formats: more codes', () => {
  test.each([
    [1234.5, '0.00E+00', '1.23E+03'],
    [0.000123, '0.0E+00', '1.2E-04'],
    [5, '#', '5'],
    [0, '#', ''],
    [0.5, '#.##', '.5'],
    [-1234.5, '#,##0', '-1,235'],
    [1, '0" pièce"', '1 pièce'],
    [46096.5, 'h AM/PM', '12 PM'],
    [46096.25, 'hh:mm:ss', '06:00:00'],
    [46096, 'ddd d mmmmm', 'Sun 15 M'],
    [46096, 'yy', '26'],
    [12, '@', '12'],
  ] as const)('%d with %s → %s', (v, code, out) => {
    expect(formatValue(v, code, 'en')).toBe(out);
  });
  test.each(['0;-0', '[Red]0', '#,##0_)', '0*-', '# ?/?'])('%s is reported as unsupported', (code) => {
    expect(() => formatValue(1, code, 'en')).toThrow();
  });
  test('date beyond 9999 shows ####', () => {
    expect(formatValue(3e6, 'shortDate', 'fr')).toBe('####');
  });
});

describe('rounding helpers', () => {
  test.each([
    [9.995, 2, 10],
    [-9.995, 2, -10],
    [0.004, 2, 0],
    [123, -5, 0],
    [999.5, 0, 1000],
  ])('roundHalfAway(%d, %d) = %d', (x, d, r) => expect(roundHalfAway(x, d)).toBe(r));
  test.each([
    [0.001, 2, true, 0.01],
    [-0.001, 2, true, -0.01],
    [9.991, 2, true, 10],
    [123, -5, true, 100000],
    [1.5, 5, true, 1.5],
    [0.001, 2, false, 0],
  ])('roundDirected(%d, %d, %s) = %d', (x, d, away, r) => expect(roundDirected(x, d, away)).toBe(r));
  test('exponent format', () => expect(toExcelExponential(1.5e-7, 5)).toBe('1.5E-07'));
});

describe('arrays in logical and dynamic functions', () => {
  const cells = { A1: 1, A2: 5, A3: 10, B1: 'a', B2: 'b', B3: 'c', C1: 0, C2: 2 };
  excelCases(cells, [
    ['=SUM(IF(A1:A3>2,A1:A3,0))', 15, 'IF with an array condition'],
    ['=SUM(IF(A1:A3>2,1))', 2],
    ['=SUM(IFERROR(1/C1:C2,0))', 0.5, 'IFERROR element-wise'],
    ['=SUM(IFNA(XLOOKUP(B1:B3,B1:B2,A1:A2),100))', 106, 'XLOOKUP lifts over an array lookup value'],
    ['=INDEX(SORT(A1:B3,1,-1,FALSE),1,2)', 'c'],
    ['=INDEX(SORT(A1:A3,1,1,TRUE),1)', 1],
    ['=SORT(A1:A3,3)', E.VALUE],
    ['=SORT(A1:A3,1,2)', E.VALUE],
    ['=INDEX(SORTBY(B1:B3,A1:A3,-1),1)', 'c'],
    ['=SORTBY(B1:B3,A1:A2)', E.VALUE],
    ['=COLUMNS(UNIQUE(A1:B1,TRUE))', 2],
    ['=SEQUENCE(-1)', E.VALUE],
    ['=COLUMNS(FILTER(A1:B1,A1:B1<>"a"))', 1, 'filter columns'],
    ['=AND(A1:A3>0)', true],
    ['=ROWS(5)', 1],
    ['=INDEX(SEQUENCE(2,2),0,1)+0', 1],
    ['=INDEX(A1:B3,0,1)', 1],
    ['=VLOOKUP("b",B1:C3,2)', 2, 'approximate match on text'],
    ['=MATCH("b",A1:B3,0)', E.NA, '2D area'],
    ['=XLOOKUP(1,A1:B3,A1:A3)', E.VALUE],
    ['=XMATCH(1,A1:A3,5)', E.VALUE],
    ['=XLOOKUP(7,A1:A3,B1:B3,,-1,2)', 'b', 'binary search, next smaller'],
    ['=XLOOKUP(7,A1:A3,B1:B3,,1,2)', 'c', 'binary search, next larger'],
    ['=XLOOKUP(70,A1:A3,B1:B3,,1,2)', E.NA],
    ['=TEXTJOIN(B1:B2,TRUE,A1:A3)', '1a5b10', 'cycling delimiters'],
    ['=SUBSTITUTE("aaa","a","b",0)', E.VALUE],
    ['=SUBSTITUTE("aaa","","b")', 'aaa'],
    ['=SUBSTITUTE("abc","z","y",1)', 'abc'],
    ['=REPLACE("abc",0,1,"x")', E.VALUE],
    ['=FIND("a","abc",5)', E.VALUE],
    ['=SEARCH("c","abcabc",4)', 6],
    ['=TEXT(TRUE,"0")', { en: 'TRUE', fr: 'VRAI' }],
    ['=TEXT("12","0.0")', { en: '12.0', fr: '12,0' }],
    ['=VALUE(TRUE)', E.VALUE],
    ['=VALUE(A9)', 0],
    ['=CONCAT(1/0)', E.DIV0],
    ['=EDATE(1,-1000)', E.NUM],
    ['=EOMONTH(1,-1000)', E.NUM],
    ['=WORKDAY(1,-10)', E.NUM],
    ['=NETWORKDAYS.INTL(46083,46094,"1111111")', E.VALUE],
    ['=NETWORKDAYS.INTL(46083,46094,99)', E.NUM],
    ['=NETWORKDAYS.INTL(46083,46094,7)', 9, 'Friday + Saturday weekend'],
    ['=TIME(-1,0,0)', E.NUM],
    ['=TIME(40000,0,0)', E.NUM],
    ['=DAY("abc")', E.VALUE],
    ['=SWITCH(1/0,1,2)', E.DIV0],
    ['=SWITCH(1,1/0,2)', E.DIV0],
    ['=IFS(1/0,1)', E.DIV0],
    ['=CHOOSE("x",1,2)', E.VALUE],
    ['=LARGE(A1:A3,"x")', E.VALUE],
    ['=ROUND(1,"x")', E.VALUE],
    ['=MROUND("x",1)', E.VALUE],
    ['=MROUND(1,"x")', E.VALUE],
    ['=MROUND(5,0)', 0],
    ['=MOD("x",1)', E.VALUE],
    ['=MOD(1,"x")', E.VALUE],
    ['=ABS("x")', E.VALUE],
    ['=INT("x")', E.VALUE],
  ]);
});

describe('parse errors in each locale', () => {
  test.each([
    ['=2.5+1', 'fr', /virgule/],
    ['=#VALUE!', 'fr', /#VALEUR!/],
    ['=#VALEUR!', 'en', /#VALUE!/],
    ['=#FOO', 'en', undefined],
    ["='Sheet1", 'en', undefined],
    ['=Sheet1!foo', 'en', undefined],
    ['=SUM A1', 'en', undefined],
    ['=1,2', 'en', /,/],
    ['=A1:SUM(A1)', 'en', undefined],
    ['=Sheet1!A1:Sheet2!B2', 'en', undefined],
    ['=A1:B2:C3', 'en', undefined],
    ['=IFS(1,2,3)', 'en', undefined],
    ['=TEXT(1,"[Red]0")', 'en', undefined],
    ['=DATEDIF(1,2,"MD")', 'en', undefined],
    ['=1+@', 'en', undefined],
    ['A1', 'en', undefined],
    ['=', 'en', undefined],
    ['=,', 'en', undefined],
  ] as const)('%s (%s)', (f, l, hint) => {
    const r = parseFormula(f, l);
    expect(r.ok).toBe(false);
    if (!r.ok && hint) expect(`${r.error.message} ${r.error.hint ?? ''}`).toMatch(hint);
  });
});
