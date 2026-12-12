/** Fixes from the code review of PR 5 (phase 4). */
import { describe, expect, test } from 'vitest';
import { parseArea } from '../../engine/address';
import { createSheetStore } from '../sheet';
import { validateChallengeTask, validateFormula } from '../exercises/validate';
import { testExercise } from '../testing';
import type { ChallengeExercise } from '../exercises/types';
import { grossesVentes } from '../../modules/calculs-conditionnels/exercises';
import { commissions } from '../../modules/fonctions-logiques/exercises';
import { rechercheGauche } from '../../modules/fonctions-recherche/exercises';

const typed = (spec: Parameters<typeof createSheetStore>[0], target: string, input: string) => {
  const s = createSheetStore(spec, { language: 'en' });
  s.selectArea(parseArea(target)!);
  s.commit(input, { all: true });
  return s;
};

describe('relative-should-be-absolute message', () => {
  const sheet = { rows: 8, cols: 3, cells: { B1: 2, B2: 3, B3: 1, A5: 5, A6: 20, A7: 12 } };
  test('two separate cells are listed, not joined as a range', () => {
    const r = validateFormula(
      { target: 'C5:C7', expected: { formula: '=A5*$B$1+$B$2' } },
      typed(sheet, 'C5:C7', '=A5*B1+B2'),
    );
    expect(r.feedback[0]!.code).toBe('relative-should-be-absolute');
    expect(r.feedback[0]!.message).toContain('{cell:B1}, {cell:B2}');
    expect(r.feedback[0]!.message).toContain('Bloque-les');
  });
  test('three separate cells', () => {
    const r = validateFormula(
      { target: 'C5:C7', expected: { formula: '=A5*$B$1+$B$2-$B$3' } },
      typed(sheet, 'C5:C7', '=A5*B1+B2-B3'),
    );
    expect(r.feedback[0]!.message).toContain('{cell:B1}, {cell:B2}, {cell:B3}');
  });
  test('a lookup range is locked whole, not by one end', () => {
    const lookup = {
      rows: 8,
      cols: 6,
      cells: { E2: 0, E3: 100, E4: 500, F2: 0, F3: 0.05, F4: 0.1, A2: 300, A3: 50, A4: 800 },
    };
    const r = validateFormula(
      { target: 'B2:B4', expected: { formula: '=VLOOKUP(A2,$E$2:$F$4,2,TRUE)' } },
      typed(lookup, 'B2:B4', '=VLOOKUP(A2,E2:F4,2,TRUE)'),
    );
    expect(r.feedback[0]!.message).toContain('{cell:E2:F4}');
    expect(r.feedback[0]!.message).toContain('Bloque-la');
  });
});

describe('author diagnostics come before the generic recopie diagnostic', () => {
  test('a custom message wins on a drifting recopie', () => {
    const sheet = { rows: 8, cols: 3, cells: { B1: 2, A5: 5, A6: 20, A7: 12 } };
    const r = validateFormula(
      {
        target: 'C5:C7',
        expected: { formula: '=A5*$B$1' },
        diagnostics: [{ kind: 'ifFormulaEquivalentTo', formula: '=A5*B1', message: 'Message de l’auteur' }],
      },
      typed(sheet, 'C5:C7', '=A5*B1'),
    );
    expect(r.feedback[0]!.code).toBe('custom');
    expect(r.feedback[0]!.message).toBe('Message de l’auteur');
  });
});

describe('challenge numeric answers ignore the function language', () => {
  const ex = (answer: number): ChallengeExercise => ({
    type: 'challenge',
    id: 'c',
    title: 'C',
    context: '',
    hints: [],
    solution: { explanation: '' },
    sheet: { rows: 2, cols: 2, cells: {} },
    tasks: [{ kind: 'answer', question: '?', answer, tolerance: 0.005 }],
  });
  test.each([
    [4795, '4 795'],
    [4795, '4 795,00'],
    [4795, '4795 €'],
    [4795, '4 795 €'],
    [38.25, '38,25 £'],
    [38.25, '£38.25'],
    [4795.5, '4,795.50'],
    [12.6, '12.6'],
  ])('%d accepts "%s" with the functions in French or English', (answer, text) => {
    for (const language of ['fr', 'en'] as const) {
      const store = createSheetStore(ex(answer).sheet, { language });
      expect(validateChallengeTask(ex(answer), 0, store, text).ok).toBe(true);
    }
  });
  test('"1,234" reads as a French decimal', () => {
    const store = createSheetStore(ex(1.234).sheet, { language: 'en' });
    expect(validateChallengeTask(ex(1.234), 0, store, '1,234').ok).toBe(true);
  });
});

describe('module content', () => {
  test('grosses ventes names the function it requires', () => {
    expect(grossesVentes.type === 'formula' && grossesVentes.instructions).toContain('{fn:SUMIF}');
  });
  test('commission rates are shown as percentages', () => {
    if (commissions.type !== 'challenge') throw new Error('défi attendu');
    const s = createSheetStore(commissions.sheet, { language: 'fr' });
    s.goTo('C6');
    s.commit('=SI(B6>=$B$1;$B$3;$B$2)');
    expect(s.wb.getDisplay(s.sheet, 'C6', 'fr')).toMatch(/%$/);
  });
  test('no postal code starts with 0 (a number would hide it)', () => {
    if (rechercheGauche.type !== 'formula') throw new Error('formule attendue');
    for (const [addr, v] of Object.entries(rechercheGauche.sheet.cells))
      if (/^B\d+$/.test(addr) && typeof v === 'number') expect(v).toBeGreaterThanOrEqual(10000);
  });
});

describe('sheet formats', () => {
  test('an invalid range in formats is reported', () => {
    const base = { rows: 2, cols: 2, cells: {}, formats: { 'ZZ:1': 'percent' as const } };
    expect(() => createSheetStore(base, { language: 'fr' })).toThrow(/format/);
  });
});

describe('testExercise on challenge manipulation tasks', () => {
  const ex: ChallengeExercise = {
    type: 'challenge',
    id: 'c',
    title: 'C',
    context: '',
    hints: [],
    sheet: { rows: 6, cols: 3, cells: { A1: 1, A2: 2, A3: 3 } },
    tasks: [
      {
        kind: 'manipulation',
        instructions: 'Recopie A1:A3 en C1:C3.',
        hints: [],
        checks: [{ kind: 'values', cells: { C1: 1, C2: 2, C3: 3 } }],
      },
    ],
    solution: { explanation: '', apply: [{ set: { C1: 1, C2: 2, C3: 3 } }] },
  };
  test('a manipulation task starts without its own result from the solution', () => {
    expect(() => testExercise(ex, { task: 0, accepts: [], rejects: [{ input: () => {} }] })).not.toThrow();
  });
});
