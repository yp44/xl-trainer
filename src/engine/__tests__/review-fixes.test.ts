/** Rules added after the Phase 1 code review. */
import { describe, expect, test } from 'vitest';
import { E, excelCases } from './helpers';
import { parseFormula } from '../formula';
import { formatEditValue, formatValue } from '../numberFormat';
import { Workbook } from '../../workbook/workbook';
import { parseNumericText } from '../textNumber';

describe('explicitly empty arguments are 0 / FALSE / "" in classic functions', () => {
  excelCases({ A1: 1, A2: 3, A3: 5, B1: 'a', B2: 'b', B3: 'c' }, [
    ['=VLOOKUP(2,A1:B3,2,)', E.NA, 'empty range_lookup = FALSE'],
    ['=MATCH(2,A1:A3,)', E.NA, 'empty match_type = 0'],
    ['=LEFT("abc",)', ''],
    ['=INDEX(A1:B1,2,)', E.REF],
    ['=INDEX(SORT(A1:A3,,-1),1)', 5, 'new functions treat an empty argument as omitted'],
    ['=XLOOKUP(4,A1:A3,B1:B3,,-1)', 'b'],
  ]);
});

describe('TEXT in French with a computed format', () => {
  test('format coming from a cell uses French codes', () => {
    const wb = new Workbook({ locale: 'fr', today: 46096 });
    wb.setValue('Sheet1', 'A1', 46096);
    wb.setValue('Sheet1', 'B1', 'jj/mm/aaaa');
    wb.setFormula('Sheet1', 'C1', '=TEXTE(A1;B1)', 'fr');
    wb.setFormula('Sheet1', 'C2', '=TEXTE(A1;"jj/"&"mm")', 'fr');
    expect(wb.getValue('Sheet1', 'C1')).toBe('15/03/2026');
    expect(wb.getValue('Sheet1', 'C2')).toBe('15/03');
  });
  test('preset names are not format codes', () => {
    expect(() => formatValue(5, 'xx', 'en')).toThrow();
  });
});

describe('floating point', () => {
  excelCases({}, [
    ['=0.3-0.2-0.1', 0, 'Microsoft: a final + or - very close to zero is set to 0'],
    ['=1*(0.3-0.2-0.1)', -2.7755575615628914e-17, 'Microsoft: not when the last operation is *'],
    ['=0.1+0.2=0.3', true, 'UNVERIFIED #20: comparison on 15 significant digits'],
  ]);
});

describe('TEXT layouts the simulator does not support are refused', () => {
  test.each(['00-00', '(000) 0', '#,##0,'])('%s', (code) => {
    expect(() => formatValue(1234, code, 'en')).toThrow(/pris en charge/);
    expect(parseFormula(`=TEXT(1,"${code}")`, 'en').ok).toBe(false);
  });
  test('very large numbers are not shown in JS exponent notation', () => {
    expect(formatValue(1e22, '0', 'en')).toBe('10000000000000000000000');
  });
});

describe('whole columns', () => {
  test('COUNTBLANK and COUNTIF count blank cells of the whole column', () => {
    const wb = new Workbook({ locale: 'en' });
    wb.setValue('Sheet1', 'A1', 1);
    wb.setValue('Sheet1', 'A2', 2);
    wb.setFormula('Sheet1', 'C1', '=COUNTBLANK(A:A)', 'en');
    wb.setFormula('Sheet1', 'C2', '=COUNTIF(A:A,"")', 'en');
    wb.setFormula('Sheet1', 'C3', '=COUNTIF(A:A,">0")', 'en');
    wb.setFormula('Sheet1', 'C4', '=ROWS(FILTER(A:A,A1:A2>0))', 'en');
    expect(wb.getValue('Sheet1', 'C1')).toBe(1048574);
    expect(wb.getValue('Sheet1', 'C2')).toBe(1048574);
    expect(wb.getValue('Sheet1', 'C3')).toBe(2);
    expect(wb.getValue('Sheet1', 'C4')).toEqual(E.VALUE);
  });
  test('MAX on a large range does not overflow the stack', () => {
    const wb = new Workbook({ locale: 'en' });
    wb.setFormula('Sheet1', 'A1', '=SEQUENCE(200000)', 'en');
    wb.setFormula('Sheet1', 'C1', '=MAX(A:A)', 'en');
    wb.setFormula('Sheet1', 'C2', '=MINIFS(A:A,A:A,">10")', 'en');
    expect(wb.getValue('Sheet1', 'C1')).toBe(200000);
    expect(wb.getValue('Sheet1', 'C2')).toBe(11);
  });
});

describe('15 significant digits', () => {
  test('typed numbers are truncated after 15 digits (Microsoft: "Last digits are changed to zeros")', () => {
    expect(parseNumericText('1234567890123456789', 'en', 0)?.value).toBe(1234567890123450000);
    const r = parseFormula('=1234567890123456', 'en');
    expect(r.ok && r.ast.type === 'num' && r.ast.value).toBe(1234567890123450);
  });
  test('formula bar shows the digits, not the exponent', () => {
    expect(formatEditValue(1234567890123450000, 'en')).toBe('1234567890123450000');
  });
});

describe('criteria and lookups with blank cells', () => {
  excelCases({ A1: 0, A2: null, A3: 2, B1: 'zéro', B2: 'vide', B3: 'deux', C1: null }, [
    ['=COUNTIF(A1:A3,C1)', 1, 'Microsoft COUNTIFS: an empty criterion cell is treated as 0'],
    ['=VLOOKUP(C1,A1:B3,2,FALSE)', 'zéro', 'UNVERIFIED #40: a blank lookup value is 0'],
    ['=MATCH(C1,A1:A3,0)', 1, 'UNVERIFIED #40'],
  ]);
});

describe('array arguments of lookup functions', () => {
  excelCases({ A1: 'x', A2: 'y', A3: 'z', B1: 1, B2: 2, B3: 3 }, [
    ['=SUM(XLOOKUP(A1:A2,A1:A3,B1:B3))', 3],
    ['=SUM(CHOOSE(B1:B2,10,20))', 30],
    ['=SUM(INDEX(B1:B3,B1:B2))', 3],
  ]);
  test('COUNTIF needs a reference as its range', () => {
    expect(parseFormula('=COUNTIF(A1:A3*1,">0")', 'en').ok).toBe(false);
    expect(parseFormula('=SUMIFS(B1:B3,A1:A3&"",">0")', 'en').ok).toBe(false);
    expect(parseFormula('=SUMIF(A1:A3,">0",INDEX(B1:B3,0))', 'en').ok).toBe(true);
  });
});

describe('text details', () => {
  excelCases({}, [
    ['=LEN("😀")', 2, 'Excel counts UTF-16 units'],
    ['=UPPER("straße")', 'STRAßE', 'ß is kept'],
  ]);
  test('time rounding rolls over to the next day', () => {
    expect(formatValue(45000.99999999, 'dd/mm/yyyy hh:mm:ss', 'fr')).toBe('16/03/2023 00:00:00');
  });
});

describe('copying formulas never throws', () => {
  test('spill reference pushed off the sheet', () => {
    const wb = new Workbook({ locale: 'en' });
    wb.setFormula('Sheet1', 'B2', '=SUM(A1#)', 'en');
    wb.copyCell('Sheet1', 'B2', 'Sheet1', 'B1');
    expect(wb.getFormula('Sheet1', 'B1', 'en')).toBe('=SUM(#REF!)');
  });
  test('range with spaces', () => {
    const wb = new Workbook({ locale: 'en' });
    wb.setFormula('Sheet1', 'B2', '=SUM(A1 : B2)', 'en');
    wb.copyCell('Sheet1', 'B2', 'Sheet1', 'B1');
    expect(wb.getFormula('Sheet1', 'B1', 'en')).toBe('=SUM(#REF!)');
  });
});

describe('more inputs Excel reads as numbers', () => {
  test.each([
    ['(100)', 'en', -100],
    ['$100', 'en', 100],
    ['-$5.50', 'en', -5.5],
    ['100 €', 'fr', 100],
    ['1 234,50 €', 'fr', 1234.5],
  ] as const)('%s (%s)', (t, l, v) => {
    const p = parseNumericText(t, l, 0);
    expect(p?.value).toBe(v);
  });
  test('currency input gets the currency format', () => {
    expect(parseNumericText('$100', 'en', 0)?.format).toBe('currency');
  });
});

describe('SEQUENCE size guard', () => {
  excelCases({}, [['=SEQUENCE(2000000)', E.NUM, 'larger than a sheet']]);
});
