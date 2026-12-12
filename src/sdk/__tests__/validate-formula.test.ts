/** Formula exercises: value-based validation, rules and diagnostics (docs/MODULE_SDK.md §6.2, §6.6). */
import { describe, expect, test } from 'vitest';
import type { FormulaExercise } from '../exercises/types';
import { validateFormula } from '../exercises/validate';
import { createSheetStore } from '../sheet';
import type { WorkbookStore } from '../../workbook/store';
import { parseArea } from '../../engine/address';

const sheet = {
  rows: 12,
  cols: 6,
  cells: {
    A1: 'Taux',
    B1: 0.2,
    A2: 'Clavier',
    B2: 25,
    A3: 'Souris',
    B3: 15,
    A4: 'Écran',
    B4: 180,
  },
};

function ex(patch: Partial<FormulaExercise> = {}): FormulaExercise {
  return {
    type: 'formula',
    id: 'ttc',
    title: 'Prix TTC',
    instructions: 'Calcule le prix TTC.',
    hints: [],
    solution: { explanation: '' },
    sheet,
    target: 'C2',
    expected: { formula: '=B2*(1+$B$1)' },
    ...patch,
  };
}

/** Enters the student's text in the first target cell, then in the whole target like Ctrl+Enter. */
function run(e: FormulaExercise, input: string, language: 'fr' | 'en' = 'en') {
  const store: WorkbookStore = createSheetStore(e.sheet, { language });
  const area = parseArea(e.target)!;
  store.selectArea(area);
  const r = store.commit(input, { all: true });
  if (!r.ok) throw new Error(r.message);
  return validateFormula(e, store);
}
const codes = (r: ReturnType<typeof validateFormula>) => r.feedback.map((f) => f.code).filter(Boolean);

describe('values, not text', () => {
  test('the reference formula passes', () => {
    const r = run(ex(), '=B2*(1+$B$1)');
    expect(r.ok).toBe(true);
    expect(r.feedback[0]!.kind).toBe('success');
  });
  test('an equivalent formula passes', () => {
    expect(run(ex(), '=B2+B2*B1').ok).toBe(true);
  });
  test('a wrong result fails with the cell', () => {
    const r = run(ex(), '=B2*B1');
    expect(r.ok).toBe(false);
    expect(r.wrongCells).toEqual(['C2']);
    expect(r.feedback[0]!.message).toMatch(/C2/);
  });
  test('an empty target fails', () => {
    const store = createSheetStore(sheet, { language: 'en' });
    const r = validateFormula(ex(), store);
    expect(r.ok).toBe(false);
    expect(r.feedback[0]!.message).toMatch(/vide/);
  });
  test('literal expected values', () => {
    expect(run(ex({ expected: { values: { C2: 30 } } }), '=B2*1.2').ok).toBe(true);
  });
  test('tolerance', () => {
    const e = ex({ expected: { values: { C2: 30 } }, rules: { tolerance: 0.01 } });
    expect(run(e, '=30.005').ok).toBe(true);
    expect(run(e, '=30.5').ok).toBe(false);
  });
});

describe('ranges', () => {
  const e = ex({ target: 'C2:C4' });
  test('every cell of the target is checked', () => {
    expect(run(e, '=B2*(1+$B$1)').ok).toBe(true);
  });
  test('relative-should-be-absolute after a fill', () => {
    const r = run(e, '=B2*(1+B1)');
    expect(r.ok).toBe(false);
    expect(codes(r)).toContain('relative-should-be-absolute');
    expect(r.feedback.find((f) => f.code === 'relative-should-be-absolute')!.message).toMatch(/B1/);
    expect(r.wrongCells).toEqual(['C3', 'C4']);
  });
});

describe('rules', () => {
  test('a constant is refused', () => {
    const r = run(ex(), '30');
    expect(r.ok).toBe(false);
    expect(codes(r)).toContain('constant-not-formula');
  });
  test('missing = is detected', () => {
    const r = run(ex(), 'B2*(1+$B$1)');
    expect(codes(r)).toContain('missing-equals');
  });
  test('formula written in the other language as text', () => {
    const r = run(ex({ expected: { formula: '=SUM(B2:B4)' }, target: 'C2' }), 'SOMME(B2:B4)', 'en');
    expect(codes(r)).toContain('wrong-language');
  });
  test('requireFunctions', () => {
    const e = ex({ expected: { formula: '=SUM(B2:B4)' }, rules: { requireFunctions: ['SUM'] } });
    const r = run(e, '=B2+B3+B4');
    expect(r.ok).toBe(false);
    expect(codes(r)).toContain('function-missing');
    expect(r.feedback.find((f) => f.code === 'function-missing')!.message).toMatch(/\{fn:SUM\}/);
    expect(run(e, '=SUM(B2:B4)').ok).toBe(true);
  });
  test('forbidFunctions', () => {
    const e = ex({ expected: { formula: '=B2+B3+B4' }, rules: { forbidFunctions: ['SUM'] } });
    expect(run(e, '=SUM(B2:B4)').ok).toBe(false);
  });
  test('forbidHardcodedNumbers with allowed numbers', () => {
    const e = ex({ rules: { forbidHardcodedNumbers: { allow: [1] } } });
    expect(run(e, '=B2*(1+$B$1)').ok).toBe(true);
    const r = run(e, '=B2*1.2');
    expect(r.ok).toBe(false);
    expect(codes(r)).toContain('hardcoded-value');
  });
  test('requireAbsoluteRef', () => {
    const e = ex({ rules: { requireAbsoluteRef: ['B1'] } });
    expect(run(e, '=B2*(1+B1)').ok).toBe(false);
    expect(run(e, '=B2*(1+$B$1)').ok).toBe(true);
  });
  test('requireFormula false accepts a constant', () => {
    expect(run(ex({ expected: { values: { C2: 30 } }, rules: { requireFormula: false } }), '30').ok).toBe(
      true,
    );
  });
});

describe('perturbations', () => {
  const e = ex({ rules: { perturb: [{ set: { B2: 50 }, label: 'quand le prix change' }] } });
  test('a correct formula still passes', () => {
    expect(run(e, '=B2*1.2').ok).toBe(true);
  });
  test('a typed result is caught', () => {
    const r = run(e, '=30');
    expect(r.ok).toBe(false);
    expect(codes(r)).toContain('hardcoded-value');
  });
  test('a formula right by chance is caught, with the label', () => {
    const r = run(e, '=B2+5');
    expect(r.ok).toBe(false);
    expect(r.feedback.map((f) => f.message).join(' ')).toMatch(/quand le prix change/);
  });
  test('the student sheet is not modified', () => {
    const store = createSheetStore(sheet, { language: 'en' });
    store.selectCell({ row: 1, col: 2 });
    store.commit('=B2*1.2');
    validateFormula(e, store);
    expect(store.wb.getValue(store.sheet, 'B2')).toBe(25);
  });
});

describe('diagnostics', () => {
  test('error value explained', () => {
    const r = run(ex(), '=B2/0');
    expect(codes(r)).toContain('error-value');
    expect(r.feedback.find((f) => f.code === 'error-value')!.message).toMatch(/zéro/);
  });
  test('shifted range', () => {
    const e = ex({ expected: { formula: '=SUM(B2:B4)' } });
    const r = run(e, '=SUM(B3:B4)');
    expect(codes(r)).toContain('shifted-range');
    expect(r.feedback.find((f) => f.code === 'shifted-range')!.message).toMatch(/B2/);
  });
  test('module diagnostics come first', () => {
    const e = ex({
      expected: { formula: '=SUM(B2:B4)' },
      diagnostics: [
        { kind: 'ifFormulaEquivalentTo', formula: '=SUM(B2:B3)', message: 'Tu as oublié la dernière ligne.' },
      ],
    });
    const r = run(e, '=B2+B3');
    expect(r.feedback[0]!.message).toBe('Tu as oublié la dernière ligne.');
  });
  test('ifValueEquals', () => {
    const e = ex({
      diagnostics: [{ kind: 'ifValueEquals', value: 5, message: 'Tu as calculé la TVA seule.' }],
    });
    expect(run(e, '=B2*B1').feedback[0]!.message).toBe('Tu as calculé la TVA seule.');
  });
  test('custom diagnostic', () => {
    const e = ex({
      diagnostics: [
        {
          kind: 'custom',
          id: 'x',
          detect: (ctx) => (ctx.formula('C2')?.includes('B3') ? 'Mauvaise ligne.' : null),
        },
      ],
    });
    expect(run(e, '=B3*1.2').feedback[0]!.message).toBe('Mauvaise ligne.');
  });
});
