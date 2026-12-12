/** Editing helpers: coloured references, F4, pointing mode, function autocomplete. */
import { describe, expect, test } from 'vitest';
import {
  canInsertReference,
  completions,
  functionPrefixAt,
  scanReferences,
  toggleAbsolute,
} from '../references';
import { explainError } from '../errorHelp';

describe('scanReferences', () => {
  test('finds cells and ranges with their position and a colour per distinct reference', () => {
    const refs = scanReferences('=A1+SUM(B2:C3)*A1', 'en');
    expect(refs.map((r) => [r.text, r.start, r.end, r.color])).toEqual([
      ['A1', 1, 3, 0],
      ['B2:C3', 8, 13, 1],
      ['A1', 15, 17, 0],
    ]);
    expect(refs[1]!.area).toEqual({ top: 1, left: 1, bottom: 2, right: 2 });
  });
  test('ignores text inside strings and function names that look like cells', () => {
    const refs = scanReferences('=IF(A1="B2",LOG10(100),"")', 'en');
    expect(refs.map((r) => r.text)).toEqual(['A1']);
  });
  test('absolute references, sheet names and French separators', () => {
    const refs = scanReferences("=SOMME($A$1;Feuil2!B2;'Mes ventes'!C3:D4)", 'fr');
    expect(refs.map((r) => [r.text, r.sheet])).toEqual([
      ['$A$1', undefined],
      ['Feuil2!B2', 'Feuil2'],
      ["'Mes ventes'!C3:D4", 'Mes ventes'],
    ]);
  });
  test('not a formula: nothing', () => {
    expect(scanReferences('A1', 'en')).toEqual([]);
  });
});

describe('toggleAbsolute (F4)', () => {
  test('cycles A1 → $A$1 → A$1 → $A1 → A1', () => {
    let s = { text: '=A1*2', caret: 3 };
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      s = toggleAbsolute(s.text, s.caret)!;
      seen.push(s.text);
    }
    expect(seen).toEqual(['=$A$1*2', '=A$1*2', '=$A1*2', '=A1*2']);
  });
  test('the caret stays after the reference', () => {
    expect(toggleAbsolute('=A1*2', 3)).toEqual({ text: '=$A$1*2', caret: 5 });
  });
  test('works with the caret inside the reference', () => {
    expect(toggleAbsolute('=B12+1', 2)!.text).toBe('=$B$12+1');
  });
  test('a range changes both ends together', () => {
    expect(toggleAbsolute('=SUM(A1:B2)', 10)!.text).toBe('=SUM($A$1:$B$2)');
  });
  test('keeps the sheet name', () => {
    expect(toggleAbsolute('=Feuil2!A1', 10)!.text).toBe('=Feuil2!$A$1');
  });
  test('no reference at the caret: nothing', () => {
    expect(toggleAbsolute('=SUM(1,2)', 4)).toBeNull();
  });
});

describe('canInsertReference (pointing mode)', () => {
  test.each([
    ['=', 1, true],
    ['=SUM(', 5, true],
    ['=A1+', 4, true],
    ['=SUM(A1,', 8, true],
    ['=SUM(A1:', 8, true],
    ['=A1', 3, false],
    ['=SUM(1', 6, false],
    ['abc', 3, false],
    ['="a+', 4, false],
  ] as const)('%s at %i → %s', (t, c, ok) => {
    expect(canInsertReference(t, c, 'en')).toBe(ok);
  });
  test('French separator', () => {
    expect(canInsertReference('=SOMME(A1;', 10, 'fr')).toBe(true);
  });
  test('before a closing parenthesis', () => {
    expect(canInsertReference('=SUM()', 5, 'en')).toBe(true);
  });
});

describe('autocomplete', () => {
  test('prefix of a function name at the caret', () => {
    expect(functionPrefixAt('=SO', 3, 'fr')).toEqual({ start: 1, prefix: 'SO' });
    expect(functionPrefixAt('=A1+nb.', 7, 'fr')).toEqual({ start: 4, prefix: 'nb.' });
    expect(functionPrefixAt('=A1', 3, 'en')).toEqual({ start: 1, prefix: 'A1' });
    expect(functionPrefixAt('="SO', 4, 'fr')).toBeNull();
    expect(functionPrefixAt('SO', 2, 'fr')).toBeNull();
  });
  test('completions in the chosen language, alphabetical', () => {
    const fr = completions('somme', 'fr');
    expect(fr[0]).toBe('SOMME');
    expect(fr).toContain('SOMME.SI');
    expect(fr).toContain('SOMME.SI.ENS');
    expect(completions('sum', 'en').slice(0, 3)).toEqual(['SUM', 'SUMIF', 'SUMIFS']);
    expect(completions('A1', 'en')).toEqual([]);
  });
});

describe('error explanations', () => {
  test('in French for each error', () => {
    expect(explainError('DIV0')).toMatch(/zéro/);
    expect(explainError('NAME')).toMatch(/nom/i);
    expect(explainError('NA')).toMatch(/trouv/);
    expect(explainError('SPILL')).toMatch(/débord/);
    for (const c of ['VALUE', 'REF', 'NUM', 'NULL', 'CALC'] as const)
      expect(explainError(c).length).toBeGreaterThan(10);
  });
});
