/**
 * Displayed value vs stored value. General format, preset formats and the TEXT function.
 * docs/FONCTIONS.md §7.1. Thousands separator in French: U+202F (UNVERIFIED #4).
 */
import { describe, expect, test } from 'vitest';
import { formatValue, formatEditValue, PRESET_FORMATS } from '../numberFormat';
import { E, excelCases } from './helpers';
import { ExcelError } from '../values';

const NNBSP = ' ';

describe('General format (cell display, ~11 characters)', () => {
  test.each([
    [0, '0', '0'],
    [1.5, '1.5', '1,5'],
    [-1.5, '-1.5', '-1,5'],
    [1 / 3, '0.333333333', '0,333333333'],
    [2 / 3, '0.666666667', '0,666666667'],
    [1234.56789123, '1234.567891', '1234,567891'],
    [12345678901, '12345678901', '12345678901'],
    [123456789012, '1.23457E+11', '1,23457E+11'],
    [1e12, '1E+12', '1E+12'],
    [0.00001, '0.00001', '0,00001'],
    [0.000012345678, '1.23457E-05', '1,23457E-05'],
    [0.1 + 0.2, '0.3', '0,3'],
  ])('%d → %s / %s', (v, en, fr) => {
    expect(formatValue(v, 'General', 'en')).toBe(en);
    expect(formatValue(v, 'General', 'fr')).toBe(fr);
  });

  test('booleans and errors are localized', () => {
    expect(formatValue(true, 'General', 'fr')).toBe('VRAI');
    expect(formatValue(false, 'General', 'en')).toBe('FALSE');
    expect(formatValue(new ExcelError('VALUE'), 'General', 'fr')).toBe('#VALEUR!');
  });

  test('text is shown as is', () => {
    expect(formatValue('abc', PRESET_FORMATS.number2, 'fr')).toBe('abc');
  });
});

describe('edit value (formula bar): up to 15 significant digits', () => {
  test.each([
    [1 / 3, '0.333333333333333', '0,333333333333333'],
    [0.1 + 0.2, '0.3', '0,3'],
    [123456789012, '123456789012', '123456789012'],
    [1e20, '100000000000000000000', '100000000000000000000'],
  ])('%d → %s / %s', (v, en, fr) => {
    expect(formatEditValue(v, 'en')).toBe(en);
    expect(formatEditValue(v, 'fr')).toBe(fr);
  });
});

describe('preset formats', () => {
  test.each([
    ['number2', 1234.567, '1,234.57', `1${NNBSP}234,57`],
    ['number2', -0.5, '-0.50', '-0,50'],
    ['integer', 1234.5, '1,235', `1${NNBSP}235`],
    ['currency', 1234.5, '$1,234.50', `1${NNBSP}234,50${NNBSP}€`],
    ['currency', -5, '-$5.00', `-5,00${NNBSP}€`],
    ['percent0', 0.125, '13%', '13%'],
    ['percent2', 0.125, '12.50%', '12,50%'],
    ['shortDate', 46096, '3/15/2026', '15/03/2026'],
    ['longDate', 46096, 'Sunday, March 15, 2026', 'dimanche 15 mars 2026'],
    ['time', 0.75, '6:00:00 PM', '18:00:00'],
  ] as const)('%s(%d) → %s / %s', (preset, v, en, fr) => {
    expect(formatValue(v, PRESET_FORMATS[preset], 'en')).toBe(en);
    expect(formatValue(v, PRESET_FORMATS[preset], 'fr')).toBe(fr);
  });

  test('date format on a negative number shows ####', () => {
    expect(formatValue(-1, PRESET_FORMATS.shortDate, 'en')).toBe('####');
  });

  test('date 60 displays the fake 29/02/1900', () => {
    expect(formatValue(60, PRESET_FORMATS.shortDate, 'fr')).toBe('29/02/1900');
  });

  test('stored value is never changed by a format', () => {
    const v = 0.333333;
    formatValue(v, PRESET_FORMATS.number2, 'fr');
    expect(v).toBe(0.333333);
  });
});

describe('TEXT function', () => {
  excelCases({ A1: 1234.567, B1: 46096, C1: 0.125, D1: 0.75 }, [
    ['=TEXT(A1,"0.00")', { en: '1234.57', fr: '1234,57' }],
    ['=TEXT(A1,"#,##0.00")', { en: '1,234.57', fr: `1${NNBSP}234,57` }],
    ['=TEXT(A1,"0")', '1235'],
    ['=TEXT(C1,"0%")', '13%'],
    ['=TEXT(C1,"0.0%")', { en: '12.5%', fr: '12,5%' }],
    ['=TEXT(B1,"dd/mm/yyyy")', '15/03/2026'],
    ['=TEXT(B1,"yyyy")', '2026'],
    ['=TEXT(B1,"mmmm")', { en: 'March', fr: 'mars' }],
    ['=TEXT(B1,"dddd")', { en: 'Sunday', fr: 'dimanche' }],
    ['=TEXT(B1,"d mmm yy")', { en: '15 Mar 26', fr: '15 mars 26' }],
    ['=TEXT(D1,"hh:mm")', '18:00'],
    ['=TEXT(5,"000")', '005'],
    ['=TEXT("abc","0.00")', 'abc'],
    ['=TEXT(A1,"0.00 ""€""")', { en: '1234.57 €', fr: '1234,57 €' }, 'quoted literal in the format'],
  ]);
});

describe('TEXT function: French format codes in French mode', () => {
  test('jj/mm/aaaa is the French spelling of dd/mm/yyyy', async () => {
    const { Workbook } = await import('../../workbook/workbook');
    const wb = new Workbook({ today: 46096 });
    wb.setValue('Sheet1', 'A1', 46096);
    const r = wb.setFormula('Sheet1', 'B1', '=TEXTE(A1;"jj/mm/aaaa")', 'fr');
    expect(r.ok).toBe(true);
    expect(wb.getValue('Sheet1', 'B1')).toBe('15/03/2026');
  });

  test('unsupported format codes are reported, not guessed', () => {
    expect(() => formatValue(1, '[Red]0', 'en')).toThrow(/pris en charge/);
  });
  test('E is exported', () => expect(E.NA.code).toBe('NA'));
});
