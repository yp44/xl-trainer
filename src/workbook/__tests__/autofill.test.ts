/**
 * Fill handle series (docs/FONCTIONS.md §7.4). planFill describes what each new cell receives:
 * a copy of a source cell (formulas are shifted by the caller) or a computed value.
 */
import { describe, expect, test } from 'vitest';
import { planFill, type FillItem } from '../autofill';
import type { CellData } from '../workbook';
import type { Locale } from '../../engine/locale/locale';
import { parseFormula } from '../../engine/formula';

const num = (v: number, format = 'general'): CellData => ({ input: { kind: 'constant', value: v }, format });
const txt = (v: string): CellData => ({ input: { kind: 'constant', value: v }, format: 'general' });
const bool = (v: boolean): CellData => ({ input: { kind: 'constant', value: v }, format: 'general' });
const formula = (text: string): CellData => {
  const r = parseFormula(text, 'en');
  if (!r.ok) throw new Error('bad formula');
  return { input: { kind: 'formula', tokens: r.tokens, ast: r.ast }, format: 'general' };
};

function plan(
  source: (CellData | undefined)[],
  count: number,
  opts: { backward?: boolean; ctrl?: boolean; locale?: Locale } = {},
): FillItem[] {
  const r = planFill(source, count, {
    backward: opts.backward ?? false,
    ctrl: opts.ctrl ?? false,
    locale: opts.locale ?? 'fr',
  });
  if (!r.ok) throw new Error(r.message);
  return r.items;
}

/** Values produced by the plan; copies are shown as "copy:<source index>". */
function values(
  source: (CellData | undefined)[],
  count: number,
  opts: { backward?: boolean; ctrl?: boolean; locale?: Locale } = {},
): (string | number)[] {
  return plan(source, count, opts).map((i) => (i.kind === 'copy' ? `copy:${i.from}` : i.value));
}

function refused(source: (CellData | undefined)[], count = 2, opts: { backward?: boolean } = {}): string {
  const r = planFill(source, count, { backward: opts.backward ?? false, ctrl: false, locale: 'fr' });
  if (r.ok) throw new Error('expected a refusal');
  return r.message;
}

describe('numbers', () => {
  test('a single number is copied', () => {
    expect(values([num(1)], 3)).toEqual(['copy:0', 'copy:0', 'copy:0']);
  });
  test('Ctrl turns a single number into a +1 series', () => {
    expect(values([num(1)], 3, { ctrl: true })).toEqual([2, 3, 4]);
    expect(values([num(1)], 3, { ctrl: true, backward: true })).toEqual([0, -1, -2]);
  });
  test('two numbers give a linear series with the same step', () => {
    expect(values([num(1), num(3)], 3)).toEqual([5, 7, 9]);
    expect(values([num(10), num(7)], 2)).toEqual([4, 1]);
  });
  test('filling up or left extends the series backwards', () => {
    expect(values([num(1), num(3)], 2, { backward: true })).toEqual([-1, -3]);
  });
  test('three numbers with a constant step', () => {
    expect(values([num(2), num(4), num(6)], 2)).toEqual([8, 10]);
  });
  test('decimal steps have no binary noise', () => {
    expect(values([num(0.1), num(0.2)], 3)).toEqual([0.3, 0.4, 0.5]);
  });
  test('Ctrl with several numbers copies them in a loop', () => {
    expect(values([num(1), num(3)], 3, { ctrl: true })).toEqual(['copy:0', 'copy:1', 'copy:0']);
    expect(values([num(1), num(3)], 3, { ctrl: true, backward: true })).toEqual([
      'copy:1',
      'copy:0',
      'copy:1',
    ]);
  });
  test('an irregular step (Excel computes a trend) is refused', () => {
    expect(refused([num(1), num(2), num(4)])).toMatch(/tendance/);
  });
  test('the format of the source travels with computed values', () => {
    const items = plan([num(0.1, 'percent0'), num(0.2, 'percent0')], 1);
    expect(items[0]).toMatchObject({ kind: 'value', value: 0.3, from: 0 });
  });
});

describe('dates', () => {
  // 46096 = 15/03/2026
  test('a single date gives a day series', () => {
    expect(values([num(46096, 'shortDate')], 2)).toEqual([46097, 46098]);
  });
  test('Ctrl copies a single date', () => {
    expect(values([num(46096, 'shortDate')], 2, { ctrl: true })).toEqual(['copy:0', 'copy:0']);
  });
  test('two dates give a series with their gap in days', () => {
    expect(values([num(46096, 'shortDate'), num(46103, 'shortDate')], 2)).toEqual([46110, 46117]);
  });
  test('two dates on the same day of different months are refused (UNVERIFIED #32)', () => {
    // 15/01/2026 and 15/02/2026
    expect(refused([num(46037, 'shortDate'), num(46068, 'shortDate')])).toMatch(/mois/);
  });
});

describe('text with a number at the end', () => {
  test('the number is incremented', () => {
    expect(values([txt('Semaine 1')], 3)).toEqual(['Semaine 2', 'Semaine 3', 'Semaine 4']);
  });
  test('the step of two items is kept', () => {
    expect(values([txt('Semaine 1'), txt('Semaine 3')], 2)).toEqual(['Semaine 5', 'Semaine 7']);
  });
  test('leading zeros keep the width', () => {
    expect(values([txt('Lot 08')], 3)).toEqual(['Lot 09', 'Lot 10', 'Lot 11']);
  });
  test('backwards down to zero', () => {
    expect(values([txt('Semaine 2')], 2, { backward: true })).toEqual(['Semaine 1', 'Semaine 0']);
  });
  test('below zero is refused', () => {
    expect(refused([txt('Semaine 0')], 1, { backward: true })).toBeTruthy();
  });
  test('Ctrl copies', () => {
    expect(values([txt('Semaine 1')], 2, { ctrl: true })).toEqual(['copy:0', 'copy:0']);
  });
  test('different prefixes are refused', () => {
    expect(refused([txt('A 1'), txt('B 2')])).toBeTruthy();
  });
  test('digits that are not at the end are refused', () => {
    expect(refused([txt('1er trimestre')])).toBeTruthy();
  });
});

describe('days and months', () => {
  test.each([
    ['lundi', ['mardi', 'mercredi']],
    ['dimanche', ['lundi', 'mardi']],
    ['Lundi', ['Mardi', 'Mercredi']],
    ['LUNDI', ['MARDI', 'MERCREDI']],
    ['lun.', ['mar.', 'mer.']],
    ['janvier', ['février', 'mars']],
    ['décembre', ['janvier', 'février']],
    ['janv.', ['févr.', 'mars']],
  ])('%s (fr)', (start, expected) => {
    expect(values([txt(start)], 2)).toEqual(expected);
  });
  test.each([
    ['Monday', ['Tuesday', 'Wednesday']],
    ['Sun', ['Mon', 'Tue']],
    ['January', ['February', 'March']],
    ['Dec', ['Jan', 'Feb']],
  ])('%s (en)', (start, expected) => {
    expect(values([txt(start)], 2, { locale: 'en' })).toEqual(expected);
  });
  test('the step of two days is kept', () => {
    expect(values([txt('lundi'), txt('mercredi')], 2)).toEqual(['vendredi', 'dimanche']);
  });
  test('backwards', () => {
    expect(values([txt('mardi')], 2, { backward: true })).toEqual(['lundi', 'dimanche']);
  });
  test('Ctrl copies', () => {
    expect(values([txt('lundi')], 1, { ctrl: true })).toEqual(['copy:0']);
  });
  test('names of the other language are plain text', () => {
    expect(values([txt('Monday')], 1)).toEqual(['copy:0']);
  });
});

describe('copies', () => {
  test('plain text is copied in a loop', () => {
    expect(values([txt('a'), txt('b')], 3)).toEqual(['copy:0', 'copy:1', 'copy:0']);
  });
  test('booleans are copied', () => {
    expect(values([bool(true)], 2)).toEqual(['copy:0', 'copy:0']);
  });
  test('formulas are copied (the caller shifts the references)', () => {
    expect(values([formula('=A1*2')], 2)).toEqual(['copy:0', 'copy:0']);
    expect(values([formula('=A1'), formula('=B1')], 3)).toEqual(['copy:0', 'copy:1', 'copy:0']);
  });
  test('empty cells are copied', () => {
    expect(values([undefined], 2)).toEqual(['copy:0', 'copy:0']);
  });
  test('Ctrl does not change copies of text', () => {
    expect(values([txt('a')], 2, { ctrl: true })).toEqual(['copy:0', 'copy:0']);
  });
});

describe('mixed sources', () => {
  test('numbers mixed with text are refused', () => {
    expect(refused([num(1), txt('a')])).toBeTruthy();
  });
  test('text mixed with formulas is copied', () => {
    expect(values([txt('a'), formula('=1')], 2)).toEqual(['copy:0', 'copy:1']);
  });
});
