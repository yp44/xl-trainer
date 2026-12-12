// @vitest-environment jsdom
/** SDK additions for the second batch of modules (D1 to D5). */
import { describe, expect, test } from 'vitest';
import { render } from '@testing-library/react';
import { parseRichText, RichText } from '../richText';
import { dateText } from '../hooks';
import { FunctionLanguageProvider } from '../i18n';
import { area, plainText, testExercise } from '../testing';
import type { ManipulationExercise } from '../exercises/types';
import { createSheetStore, specScalar } from '../sheet';
import { validateFormula, validateManipulation } from '../exercises/validate';
import { validateSheetSpec } from '../validateModule';

describe('{date:…} shows a date the way the student types it', () => {
  test('French: dd/mm/yyyy, English (US): m/d/yyyy', () => {
    expect(dateText('2026-03-12', 'fr')).toBe('12/03/2026');
    expect(dateText('2026-03-12', 'en')).toBe('3/12/2026');
    expect(dateText('2026-11-05', 'en')).toBe('11/5/2026');
  });
  test('an invalid date is refused', () => {
    expect(() => dateText('2026-02-30', 'fr')).toThrow(/Date/);
    expect(() => dateText('12/03/2026', 'fr')).toThrow(/Date/);
  });
  test('the tag is parsed and rendered in the current language', () => {
    expect(parseRichText('Tape {date:2026-03-12}.')).toEqual([
      { kind: 'text', value: 'Tape ' },
      { kind: 'date', value: '2026-03-12' },
      { kind: 'text', value: '.' },
    ]);
    const { container, rerender } = render(
      <FunctionLanguageProvider language="fr">
        <RichText text="Tape {date:2026-03-12}." />
      </FunctionLanguageProvider>,
    );
    expect(container.textContent).toBe('Tape 12/03/2026.');
    rerender(
      <FunctionLanguageProvider language="en">
        <RichText text="Tape {date:2026-03-12}." />
      </FunctionLanguageProvider>,
    );
    expect(container.textContent).toBe('Tape 3/12/2026.');
  });
  test('plainText renders it too', () => {
    expect(plainText('le {date:2026-03-12}')).toBe('le 12/03/2026');
    expect(plainText('le {date:2026-03-12}', 'en')).toBe('le 3/12/2026');
  });
  test.each(['fr', 'en'] as const)('what the tag shows is read back as that date when typed (%s)', (lang) => {
    const s = createSheetStore({ rows: 2, cols: 2, cells: {} }, { language: lang });
    s.goTo('A1');
    s.commit(dateText('2026-03-12', lang));
    const ref = createSheetStore(
      { rows: 2, cols: 2, cells: { A1: { v: '2026-03-12', format: 'date' } } },
      { language: lang },
    );
    expect(s.wb.getValue(s.sheet, 'A1')).toBe(ref.wb.getValue(ref.sheet, 'A1'));
  });
});

describe('testing helpers', () => {
  test('area() reads an A1 range', () => {
    expect(area('B2:C4')).toEqual({ top: 1, left: 1, bottom: 3, right: 2 });
    expect(() => area('nope')).toThrow(/Plage/);
  });
  test('an action can run with the functions in French', () => {
    const ex: ManipulationExercise = {
      type: 'manipulation',
      id: 'm',
      title: 'M',
      instructions: '',
      hints: [],
      sheet: { rows: 3, cols: 2, cells: {} },
      checks: [{ kind: 'values', cells: { A1: 3.5 } }],
      solution: { explanation: '', apply: [{ set: { A1: 3.5 } }] },
    };
    expect(() =>
      testExercise(ex, {
        accepts: [
          {
            input: (s) => {
              s.goTo('A1');
              s.commit('3,5');
            },
            language: 'fr',
          },
        ],
        rejects: [
          {
            input: (s) => {
              s.goTo('A1');
              s.commit('3,5');
            },
          },
        ],
      }),
    ).not.toThrow();
  });
});

describe('cell values that follow the language (day and month names)', () => {
  const spec = { rows: 3, cols: 2, cells: { A1: { v: 'janvier', en: 'January' } } };
  test('the sheet uses `en` when the functions are in English', () => {
    const fr = createSheetStore(spec, { language: 'fr' });
    const en = createSheetStore(spec, { language: 'en' });
    expect(fr.wb.getValue(fr.sheet, 'A1')).toBe('janvier');
    expect(en.wb.getValue(en.sheet, 'A1')).toBe('January');
    expect(specScalar({ v: 'lundi', en: 'Monday' }, 'en')).toBe('Monday');
    expect(specScalar({ v: 'lundi', en: 'Monday' })).toBe('lundi');
  });
  test('a values check expects the value of the student’s language', () => {
    const ex: ManipulationExercise = {
      type: 'manipulation',
      id: 'm',
      title: 'M',
      instructions: '',
      hints: [],
      sheet: spec,
      checks: [{ kind: 'values', cells: { A2: { v: 'février', en: 'February' } } }],
      solution: { explanation: '' },
    };
    for (const [language, ok] of [
      ['fr', 'février'],
      ['en', 'February'],
    ] as const) {
      const s = createSheetStore(spec, { language });
      s.goTo('A1');
      s.fill(area('A1:A2'));
      expect(s.wb.getValue(s.sheet, 'A2')).toBe(ok);
      expect(validateManipulation(ex, s).ok).toBe(true);
    }
  });
});

describe('review fixes (PR 8)', () => {
  test('dateText refuses dates Excel stores as text (before 1900)', () => {
    expect(() => dateText('1899-12-31', 'fr')).toThrow(/Date/);
    expect(dateText('1900-01-01', 'fr')).toBe('01/01/1900');
  });
  test('`en` values are used by ifValueEquals and expected.values', () => {
    const sheet = { rows: 3, cols: 2, cells: { A1: { v: 'lundi', en: 'Monday' } } };
    for (const language of ['fr', 'en'] as const) {
      const s = createSheetStore(sheet, { language });
      s.goTo('B1');
      s.commit('=A1');
      const r = validateFormula(
        {
          target: 'B1',
          expected: { values: { B1: { v: 'mardi', en: 'Tuesday' } } },
          diagnostics: [{ kind: 'ifValueEquals', value: { v: 'lundi', en: 'Monday' }, message: 'copié' }],
        },
        s,
      );
      expect(r.feedback[0]!.message, language).toBe('copié');
      const ok = validateFormula(
        { target: 'B1', expected: { values: { B1: { v: 'lundi', en: 'Monday' } } } },
        s,
      );
      expect(ok.ok, language).toBe(true);
    }
  });
  test('a sheet with cells outside its grid is refused', () => {
    expect(validateSheetSpec({ rows: 2, cols: 2, cells: { C1: 1 } })).toEqual([
      expect.stringMatching(/C1.*hors de la grille/),
    ]);
    expect(validateSheetSpec({ rows: 2, cols: 2, cells: { A3: 1 } })).toHaveLength(1);
  });
  test('`en` must not be a formula and must have the type of `v`', () => {
    expect(validateSheetSpec({ rows: 2, cols: 2, cells: { A1: { v: 'lundi', en: '=TODAY()' } } })).toEqual([
      expect.stringMatching(/en.*formule/),
    ]);
    expect(validateSheetSpec({ rows: 2, cols: 2, cells: { A1: { v: 'lundi', en: 1 } } })).toEqual([
      expect.stringMatching(/en.*type/),
    ]);
    expect(validateSheetSpec({ rows: 2, cols: 2, cells: { A1: { v: 'lundi', en: 'Monday' } } })).toEqual([]);
  });
});
