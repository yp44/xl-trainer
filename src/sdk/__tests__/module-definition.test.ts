/** Module definitions are checked when a module is loaded (docs/MODULE_SDK.md §7, step 5). */
import { describe, expect, test } from 'vitest';
import { defineModule } from '../module';
import { validateModuleDefinition } from '../validateModule';

const Expl = () => null;
const ok = defineModule({
  id: 'demo',
  steps: [
    {
      kind: 'explanation',
      id: 'intro',
      title: 'Intro',
      Component: Expl,
      demo: { rows: 3, cols: 3, cells: { A1: '=1+1' } },
    },
    {
      kind: 'exercise',
      id: 'ex1',
      exercise: {
        type: 'formula',
        id: 'ex1',
        title: 'Somme',
        instructions: 'Calcule.',
        hints: ['Utilise {fn:SUM}.'],
        solution: { explanation: '{f:=SUM(A1:A2)}', apply: [{ set: { A3: '=SUM(A1:A2)' } }] },
        sheet: { rows: 4, cols: 2, cells: { A1: 1, A2: 2 } },
        target: 'A3',
        expected: { formula: '=SUM(A1:A2)' },
      },
    },
  ],
});

describe('validateModuleDefinition', () => {
  test('a correct definition has no problems', () => {
    expect(validateModuleDefinition(ok, 'demo')).toEqual([]);
  });
  test('the id must match the manifest', () => {
    expect(validateModuleDefinition(ok, 'autre').join(' ')).toMatch(/manifeste/);
  });
  test('not an object', () => {
    expect(validateModuleDefinition(undefined, 'demo').length).toBeGreaterThan(0);
  });
  test('duplicate step ids', () => {
    const d = { ...ok, steps: [ok.steps[0]!, ok.steps[0]!] };
    expect(validateModuleDefinition(d, 'demo').join(' ')).toMatch(/intro/);
  });
  test('invalid canonical formulas anywhere make the module invalid', () => {
    const bad = JSON.parse(JSON.stringify(ok.steps[1])) as (typeof ok.steps)[1];
    if (bad.kind !== 'exercise' || bad.exercise.type !== 'formula') throw new Error();
    bad.exercise.expected = { formula: '=SUM(A1:' };
    const d = { ...ok, steps: [ok.steps[0]!, bad] };
    expect(validateModuleDefinition(d, 'demo').join(' ')).toMatch(/SUM\(A1:/);
  });
  test('a French formula in a module is refused (canonical syntax is English)', () => {
    const d = {
      ...ok,
      steps: [{ ...ok.steps[0]!, demo: { rows: 2, cols: 2, cells: { A1: '=SOMME(1;2)' } } }],
    };
    expect(validateModuleDefinition(d, 'demo').length).toBeGreaterThan(0);
  });
  test('an invalid target address', () => {
    const bad = JSON.parse(JSON.stringify(ok.steps[1]));
    bad.exercise.target = 'ZZZZ1';
    expect(validateModuleDefinition({ ...ok, steps: [bad] }, 'demo').length).toBeGreaterThan(0);
  });
  test('quiz with a correct id that is not a choice', () => {
    const d = {
      ...ok,
      steps: [
        {
          kind: 'exercise',
          id: 'q',
          exercise: {
            type: 'quiz',
            id: 'q',
            title: 'Q',
            question: '?',
            hints: [],
            solution: { explanation: '' },
            choices: [{ id: 'a', label: 'A' }],
            correct: ['z'],
          },
        },
      ],
    };
    expect(validateModuleDefinition(d, 'demo').join(' ')).toMatch(/z/);
  });
});
