/** SDK support for conditional formatting: check, solution action, drafts, module validation. */
import { describe, expect, test } from 'vitest';
import type { ManipulationExercise } from '../exercises/types';
import { validateManipulation } from '../exercises';
import { createSheetStore, restoreStore, serializeStore, type SheetSpec } from '../sheet';
import { testExercise } from '../testing';
import { validateModuleDefinition } from '../validateModule';

const SHEET: SheetSpec = {
  name: 'Notes',
  rows: 8,
  cols: 3,
  cells: { A1: { v: 'Élève', bold: true }, B1: { v: 'Note', bold: true }, B2: 8, B3: 14, B4: 9.5, B5: 12 },
  locked: ['A1:B5'],
};

const rouge: ManipulationExercise = {
  type: 'manipulation',
  id: 'rouge',
  title: 'Notes < 10',
  instructions: 'Colore en rouge les notes inférieures à 10.',
  sheet: SHEET,
  features: { conditional: true },
  checks: [
    {
      kind: 'conditionalFormat',
      range: 'B2:B5',
      like: { kind: 'lessThan', values: ['10'], style: 'rougeClair' },
      perturb: [{ set: { B3: 9.99, B4: 10 }, label: 'quand les notes changent' }],
    },
  ],
  hints: ['.'],
  solution: {
    explanation: '.',
    apply: [{ conditional: { range: 'B2:B5', kind: 'lessThan', values: ['10'], style: 'rougeClair' } }],
  },
};

const add =
  (
    values: string[],
    kind: 'lessThan' | 'formula' | 'between' | 'greaterThan' = 'lessThan',
    style: 'rougeClair' | 'jaune' = 'rougeClair',
    range = 'B2:B5',
  ) =>
  (s: ReturnType<typeof createSheetStore>) => {
    s.goTo(range);
    expect(s.addConditionalRule({ kind, values, style }).ok).toBe(true);
  };

describe('conditionalFormat check', () => {
  test('any rule with the same effect passes; others fail, with a perturbation', () => {
    testExercise(rouge, {
      accepts: [
        add(['10']),
        add(['=B2<10'], 'formula'),
        add(['=$B2<10'], 'formula'),
        // A wider range than asked, the extra cells (A column) never highlighted
        add(['=AND(ISNUMBER(A2),A2<10)'], 'formula', 'rougeClair', 'A2:B5'),
      ],
      rejects: [
        { input: () => undefined, message: 'Ajoute une règle' },
        // Right today, wrong when a note is 10: <= instead of <
        { input: add(['=B2<=10'], 'formula'), message: 'quand les notes changent' },
        // Right today only: 8 and 9,5 are the only notes under 10
        { input: add(['0', '=$B$4'], 'between'), message: 'quand les notes changent' },
        { input: add(['10'], 'greaterThan'), message: "n'est pas la bonne" },
        { input: add(['10'], 'lessThan', 'jaune'), message: 'pas avec la mise en forme demandée' },
        // A higher-priority rule hides it on some cells
        {
          input: (s) => {
            add(['10'])(s);
            add(['9'], 'lessThan', 'jaune')(s);
          },
        },
      ],
    });
  });

  test('without a style, only highlighted or not is compared', () => {
    const anyStyle: ManipulationExercise = {
      ...rouge,
      checks: [{ kind: 'conditionalFormat', range: 'B2:B5', like: { kind: 'lessThan', values: ['10'] } }],
    };
    testExercise(anyStyle, { accepts: [add(['10'], 'lessThan', 'jaune')] });
  });

  test('the solution action and drafts keep the rules', () => {
    const s = createSheetStore(SHEET, { language: 'fr', features: { conditional: true } });
    s.goTo('B2:B5');
    s.addConditionalRule({ kind: 'formula', values: ['=ET($B2>=9;$B2<10)'], style: 'jaune' });
    const json = serializeStore(s);
    const t = createSheetStore(SHEET, { language: 'fr', features: { conditional: true } });
    restoreStore(t, json);
    expect(t.describeConditionalRules()).toEqual(s.describeConditionalRules());
    expect(t.conditionalStyle({ row: 3, col: 1 }).fill).toBe('#FFEB9C');
    expect(validateManipulation(rouge, t).ok).toBe(false);
  });

  test('a damaged rule in a draft is dropped, the others are kept', () => {
    const s = createSheetStore(SHEET, { language: 'fr', features: { conditional: true } });
    s.goTo('B2:B5');
    s.addConditionalRule({ kind: 'lessThan', values: ['10'], style: 'jaune' });
    s.addConditionalRule({ kind: 'greaterThan', values: ['12'], style: 'vert' });
    const draft = JSON.parse(JSON.stringify(serializeStore(s))) as {
      layout: { layouts: [string, { rules: { condition: unknown[]; operands: unknown[][] }[] }][] };
    };
    const rules = draft.layout.layouts[0]![1].rules;
    rules[0]!.condition = [{ t: 'nonsense' }];
    rules[0]!.operands = [[{ t: 'nonsense' }]];
    const t = createSheetStore(SHEET, { language: 'fr', features: { conditional: true } });
    expect(restoreStore(t, draft as never)).toBe(true);
    expect(t.describeConditionalRules().map((r) => r.rule)).toEqual(['Valeur de la cellule < 10']);
  });

  test('module validation', () => {
    const errorsOf = (ex: ManipulationExercise) =>
      validateModuleDefinition({ steps: [{ kind: 'exercise', id: ex.id, exercise: ex }] }, 'x').join('\n');
    expect(errorsOf(rouge)).not.toMatch(/conditional|règle|valeur|plage/);
    expect(errorsOf({ ...rouge, features: {} })).toMatch(/conditional: true/);
    expect(
      errorsOf({
        ...rouge,
        checks: [{ kind: 'conditionalFormat', range: 'B2:B5', like: { kind: 'between', values: ['10'] } }],
      }),
    ).toMatch(/2 valeur/);
    expect(
      errorsOf({
        ...rouge,
        solution: {
          explanation: '.',
          apply: [{ conditional: { range: 'B2:B5', kind: 'formula', values: ['=B2<'], style: 'jaune' } }],
        },
      }),
    ).toMatch(/règle invalide/);
  });
});
