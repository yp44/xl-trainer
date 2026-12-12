/** SDK support for data validation: check, solution action, drafts, module validation. */
import { describe, expect, test } from 'vitest';
import type { ManipulationExercise } from '../exercises/types';
import { validateManipulation } from '../exercises';
import { createSheetStore, restoreStore, serializeStore, type SheetSpec } from '../sheet';
import { testExercise } from '../testing';
import { validateModuleDefinition } from '../validateModule';
import type { DvInput } from '../../workbook/validation';

const SHEET: SheetSpec = {
  name: 'Notes',
  rows: 10,
  cols: 6,
  cells: {
    A1: { v: 'Élève', bold: true },
    B1: { v: 'Note', bold: true },
    C1: { v: 'Statut', bold: true },
    E1: { v: 'Statuts', bold: true },
    E2: 'Présent',
    E3: 'Absent',
    E4: 'Excusé',
  },
  locked: ['A1:C1', 'E1:E4'],
};

const notes: ManipulationExercise = {
  type: 'manipulation',
  id: 'notes',
  title: 'Notes sur 20',
  instructions: 'N’autorise que des notes entre 0 et 20 en B2:B6.',
  sheet: SHEET,
  features: { validation: true },
  checks: [
    {
      kind: 'validation',
      range: 'B2:B6',
      like: { kind: 'decimal', operator: 'between', values: ['0', '20'] },
    },
  ],
  hints: ['.'],
  solution: {
    explanation: '.',
    apply: [{ validation: { range: 'B2:B6', kind: 'decimal', operator: 'between', values: ['0', '20'] } }],
  },
};

const statut: ManipulationExercise = {
  ...notes,
  id: 'statut',
  checks: [
    {
      kind: 'validation',
      range: 'C2:C6',
      like: { kind: 'list', source: '=$E$2:$E$4' },
      perturb: [{ set: { E3: 'Malade' }, label: 'quand la liste E2:E4 change' }],
    },
  ],
  solution: {
    explanation: '.',
    apply: [{ validation: { range: 'C2:C6', kind: 'list', source: '=$E$2:$E$4' } }],
  },
};

const put =
  (range: string, input: DvInput) =>
  (s: ReturnType<typeof createSheetStore>): void => {
    s.goTo(range);
    expect(s.setValidation(input).ok).toBe(true);
  };

describe('validation check', () => {
  test('any rule accepting the same entries passes', () => {
    testExercise(notes, {
      accepts: [
        put('B2:B6', { kind: 'decimal', operator: 'between', values: ['0', '20'] }),
        put('B2:B6', { kind: 'decimal', operator: 'between', values: ['=0', '=10*2'] }),
        // Two entries covering the range
        (s) => {
          put('B2:B3', { kind: 'decimal', operator: 'between', values: ['0', '20'] })(s);
          put('B4:B6', { kind: 'decimal', operator: 'between', values: ['0', '20'] })(s);
        },
      ],
      rejects: [
        { input: () => undefined, message: 'Ajoute une validation' },
        { input: put('B2:B5', { kind: 'decimal', operator: 'between', values: ['0', '20'] }), message: 'B6' },
        {
          input: put('B2:B6', { kind: 'whole', operator: 'between', values: ['0', '20'] }),
          message: 'refuse',
        },
        {
          input: put('B2:B6', { kind: 'decimal', operator: 'lessOrEqual', values: ['20'] }),
          message: 'accepte',
        },
        { input: put('B2:B6', { kind: 'decimal', operator: 'between', values: ['0', '19.99'] }) },
        {
          input: put('B2:B7', { kind: 'decimal', operator: 'between', values: ['0', '20'] }),
          message: 'déborde',
        },
      ],
    });
  });

  test('a list typed by hand is not a list from the range: the perturbation tells them apart', () => {
    testExercise(statut, {
      accepts: [put('C2:C6', { kind: 'list', source: '=$E$2:$E$4' })],
      rejects: [
        { input: put('C2:C6', { kind: 'list', source: 'Présent,Absent,Excusé' }), message: 'quand la liste' },
        // Relative: C3 would read E3:E5
        { input: put('C2:C6', { kind: 'list', source: '=E2:E4' }) },
        {
          input: put('C2:C6', { kind: 'list', source: '=$E$2:$E$4', dropdown: false }),
          message: 'déroulante',
        },
      ],
    });
  });

  test('dates must be a Date rule; the dropdown is checked on every cell', () => {
    const date: ManipulationExercise = {
      ...notes,
      checks: [
        {
          kind: 'validation',
          range: 'B2:B6',
          like: { kind: 'date', operator: 'between', values: ['=DATE(2026,9,1)', '=DATE(2026,12,18)'] },
        },
      ],
      solution: {
        explanation: '.',
        apply: [
          {
            validation: {
              range: 'B2:B6',
              kind: 'date',
              operator: 'between',
              values: ['=DATE(2026,9,1)', '=DATE(2026,12,18)'],
            },
          },
        ],
      },
    };
    testExercise(date, {
      rejects: [
        {
          input: put('B2:B6', { kind: 'decimal', operator: 'between', values: ['46266', '46374'] }),
          message: 'Date',
        },
        {
          input: put('B2:B6', { kind: 'date', operator: 'between', values: ['9/2/2026', '12/18/2026'] }),
          message: 'refuse',
        },
      ],
    });
    testExercise(statut, {
      rejects: [
        {
          input: (s) => {
            put('C2:C6', { kind: 'list', source: '=$E$2:$E$4' })(s);
            put('C5', { kind: 'list', source: '=$E$2:$E$4', dropdown: false })(s);
          },
          message: 'déroulante',
        },
      ],
    });
  });

  test('messages can be required', () => {
    const ex: ManipulationExercise = {
      ...notes,
      checks: [
        { ...(notes.checks[0] as object), requireErrorMessage: true, requireInputMessage: true } as never,
      ],
      solution: {
        explanation: '.',
        apply: [
          {
            validation: {
              range: 'B2:B6',
              kind: 'decimal',
              operator: 'between',
              values: ['0', '20'],
              input: { title: '', text: 'Note sur 20' },
              error: { title: 'Note', text: 'Entre 0 et 20' },
            },
          },
        ],
      },
    };
    const base: DvInput = { kind: 'decimal', operator: 'between', values: ['0', '20'] };
    testExercise(ex, {
      accepts: [
        put('B2:B6', {
          ...base,
          input: { title: '', text: 'Note sur 20' },
          error: { title: 'Note', text: 'Entre 0 et 20' },
        }),
      ],
      rejects: [
        { input: put('B2:B6', { ...base, error: { title: '', text: 'x' } }), message: 'message de saisie' },
        { input: put('B2:B6', { ...base, input: { title: '', text: 'x' } }), message: 'Alerte d’erreur' },
      ],
    });
  });

  test('drafts keep the rules; a damaged one is dropped', () => {
    const s = createSheetStore(SHEET, { language: 'fr', features: { validation: true } });
    s.goTo('C2:C6');
    s.setValidation({ kind: 'list', source: '=$E$2:$E$4', input: { title: 'Statut', text: 'Choisis' } });
    s.goTo('B2:B6');
    s.setValidation({ kind: 'decimal', operator: 'between', values: ['0', '20'] });
    const json = JSON.parse(JSON.stringify(serializeStore(s))) as {
      layout: { layouts: [string, { validation: { rule: { operands: unknown[][] } }[] }][] };
    };
    const t = createSheetStore(SHEET, { language: 'fr', features: { validation: true } });
    expect(restoreStore(t, json as never)).toBe(true);
    expect(t.validationEntries()).toEqual(s.validationEntries());
    t.goTo('B3');
    expect(t.commit('25').ok).toBe(false);
    expect(JSON.stringify(validateManipulation(statut, t).feedback)).toMatch(/déborde/);
    json.layout.layouts[0]![1].validation[1]!.rule.operands = [[{ t: 'nonsense' }]];
    const u = createSheetStore(SHEET, { language: 'fr', features: { validation: true } });
    expect(restoreStore(u, json as never)).toBe(true);
    expect(u.validationEntries()).toHaveLength(1);
    u.goTo('C3');
    expect(u.inputMessage()?.text).toBe('Choisis');
    // A « none » entry (Effacer tout on part of a rule) survives a draft
    s.goTo('C4');
    s.clearValidation();
    const v = createSheetStore(SHEET, { language: 'fr', features: { validation: true } });
    expect(restoreStore(v, JSON.parse(JSON.stringify(serializeStore(s))) as never)).toBe(true);
    expect(v.validationAt({ row: 3, col: 2 })).toBeUndefined();
    expect(v.validationAt({ row: 4, col: 2 })?.kind).toBe('list');
  });

  test('module validation', () => {
    const errorsOf = (ex: ManipulationExercise) =>
      validateModuleDefinition({ steps: [{ kind: 'exercise', id: ex.id, exercise: ex }] }, 'x').join('\n');
    expect(errorsOf(notes)).not.toMatch(/validation/);
    expect(errorsOf({ ...notes, features: {} })).toMatch(/validation: true/);
    expect(
      errorsOf({
        ...notes,
        checks: [
          {
            kind: 'validation',
            range: 'B2:B6',
            like: { kind: 'decimal', operator: 'between', values: ['20', '0'] },
          },
        ],
      }),
    ).toMatch(/validation invalide/);
    expect(
      errorsOf({
        ...notes,
        solution: {
          explanation: '.',
          apply: [{ validation: { range: 'B2:B6', kind: 'list', source: '=Feuil2!A1:A3' } }],
        },
      }),
    ).toMatch(/validation invalide/);
    expect(
      errorsOf({ ...notes, sheet: { ...SHEET, validation: [{ range: 'C2', kind: 'list', source: 'a,b' }] } }),
    ).toMatch(/sheet.validation/);
  });

  test('a sheet spec can start with rules (demos)', () => {
    const s = createSheetStore(
      { ...SHEET, validation: [{ range: 'C2:C6', kind: 'list', source: '=$E$2:$E$4' }] },
      { language: 'fr' },
    );
    s.goTo('C4');
    expect(s.listChoices()).toEqual(['Présent', 'Absent', 'Excusé']);
    expect(() =>
      createSheetStore(
        {
          ...SHEET,
          validation: [{ range: 'C2', kind: 'whole', operator: 'between', values: ['5', '1'] }],
        },
        { language: 'fr' },
      ),
    ).toThrow(/Validation invalide/);
  });
});
