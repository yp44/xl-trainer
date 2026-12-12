/** Interpretation of what the student types in a cell (docs/FONCTIONS.md §7.3). */
import { describe, expect, test } from 'vitest';
import { parseInput } from '../input';

const TODAY = 46096; // 15/03/2026

describe('numbers', () => {
  test.each([
    ['12', 'fr', 12, undefined],
    ['1,5', 'fr', 1.5, undefined],
    ['1.5', 'en', 1.5, undefined],
    ['-3', 'en', -3, undefined],
    ['15%', 'fr', 0.15, 'percent0'],
    ['15%', 'en', 0.15, 'percent0'],
    ['12,5%', 'fr', 0.125, 'percent2'],
    ['1,234', 'en', 1234, 'integer'],
    ['1 234', 'fr', 1234, 'integer'],
    ['1E3', 'en', 1000, 'scientific'],
  ] as const)('%s (%s) → %d', (raw, locale, value, format) => {
    const r = parseInput(raw, locale, TODAY);
    expect(r.kind).toBe('constant');
    if (r.kind === 'constant') {
      expect(r.value).toBe(value);
      expect(r.format).toBe(format);
    }
  });
});

describe('dates and times', () => {
  test.each([
    ['15/03/2026', 'fr', 46096, 'shortDate'],
    ['3/15/2026', 'en', 46096, 'shortDate'],
    ['15/03', 'fr', 46096, 'dayMonth'],
    ['3/15', 'en', 46096, 'dayMonth'],
    ['15-03-2026', 'fr', 46096, 'shortDate'],
    ['14:30', 'fr', 14.5 / 24, 'timeHM'],
    ['15/03/2026 12:00', 'fr', 46096.5, 'dateTime'],
  ] as const)('%s (%s) → %d', (raw, locale, value, format) => {
    const r = parseInput(raw, locale, TODAY);
    expect(r.kind).toBe('constant');
    if (r.kind === 'constant') {
      expect(r.value).toBeCloseTo(value, 10);
      expect(r.format).toBe(format);
    }
  });

  test('invalid dates stay text', () => {
    const r = parseInput('31/02/2026', 'fr', TODAY);
    expect(r).toEqual({ kind: 'constant', value: '31/02/2026' });
  });
});

describe('text, booleans and formulas', () => {
  test.each([
    ['abc', 'fr', 'abc'],
    ['1.5', 'fr', '1.5'],
    ["'123", 'fr', '123'],
    ['', 'fr', null],
  ] as const)('%s (%s) → text', (raw, locale, value) => {
    const r = parseInput(raw, locale, TODAY);
    if (value === null) expect(r.kind).toBe('empty');
    else expect(r).toEqual({ kind: 'constant', value });
  });

  test('booleans are localized', () => {
    expect(parseInput('VRAI', 'fr', TODAY)).toEqual({ kind: 'constant', value: true });
    expect(parseInput('faux', 'fr', TODAY)).toEqual({ kind: 'constant', value: false });
    expect(parseInput('TRUE', 'en', TODAY)).toEqual({ kind: 'constant', value: true });
    expect(parseInput('TRUE', 'fr', TODAY)).toEqual({ kind: 'constant', value: 'TRUE' });
  });

  test('formulas', () => {
    expect(parseInput('=A1+1', 'fr', TODAY)).toEqual({ kind: 'formula', text: '=A1+1' });
    expect(parseInput('+A1', 'en', TODAY)).toEqual({ kind: 'formula', text: '=+A1' });
    expect(parseInput('=', 'en', TODAY)).toEqual({ kind: 'formula', text: '=' });
  });

  test('a lone "=" is not a number', () => {
    expect(parseInput('-', 'en', TODAY)).toEqual({ kind: 'constant', value: '-' });
  });
});
