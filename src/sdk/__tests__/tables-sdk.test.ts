/** SDK support for tables: check, solution actions, structured formulas, sheet spec, drafts. */
import { describe, expect, test } from 'vitest';
import type { FormulaExercise, ManipulationExercise } from '../exercises/types';
import {
  createSheetStore,
  restoreStore,
  restoreWorkbook,
  serializeStore,
  serializeWorkbook,
  type SheetSpec,
} from '../sheet';
import { testExercise } from '../testing';
import { validateModuleDefinition } from '../validateModule';

const SHEET: SheetSpec = {
  name: 'Ventes',
  rows: 10,
  cols: 7,
  cells: {
    A1: 'Article',
    B1: 'Qté',
    C1: 'Prix',
    D1: 'Montant',
    A2: 'Stylo',
    B2: 3,
    C2: 1.5,
    A3: 'Cahier',
    B3: 2,
    C3: 4,
    A4: 'Sac',
    B4: 1,
    C4: 30,
  },
};

const creer: ManipulationExercise = {
  type: 'manipulation',
  id: 'creer',
  title: 'Créer',
  instructions: '.',
  sheet: SHEET,
  features: { tables: true },
  checks: [{ kind: 'table', range: 'A1:D4', name: 'Ventes' }],
  hints: ['.'],
  solution: {
    explanation: '.',
    apply: [{ table: { range: 'A1:D4', name: 'Ventes' } }],
  },
};

const montant: FormulaExercise = {
  type: 'formula',
  id: 'montant',
  title: 'Montant',
  instructions: '.',
  sheet: { ...SHEET, tables: [{ range: 'A1:D4', name: 'Ventes' }] },
  features: { tables: true },
  target: 'D2:D4',
  expected: { formula: '=[@Qté]*[@Prix]' },
  rules: { requireStructured: true, perturb: [{ set: { B3: 5 } }] },
  hints: ['.'],
  solution: {
    explanation: '.',
    apply: [{ set: { D2: '=[@Qté]*[@Prix]', D3: '=[@Qté]*[@Prix]', D4: '=[@Qté]*[@Prix]' } }],
  },
};

const type = (a: string, f: string) => (s: ReturnType<typeof createSheetStore>) => {
  s.goTo(a);
  expect(s.commit(f).ok).toBe(true);
};

describe('tables in the SDK', () => {
  test('table check and solution actions', () => {
    testExercise(creer, {
      accepts: [
        (s) => {
          s.goTo('A1');
          expect(s.createTable({ range: '=$A$1:$D$4', headers: true }).ok).toBe(true);
          expect(s.renameTable('ventes').ok).toBe(true);
        },
      ],
      rejects: [
        { input: () => undefined, message: 'sous forme de tableau' },
        {
          input: (s) => void s.createTable({ range: 'A1:C4', headers: true, name: 'Ventes' }),
          message: 'exactement',
        },
        { input: (s) => void s.createTable({ range: 'A1:D4', headers: true }), message: 'Nomme' },
      ],
    });
  });

  test('a formula in a calculated column, with structured references required', () => {
    testExercise(montant, {
      accepts: [type('D2', '=[@Qté]*[@Prix]'), type('D4', '=Ventes[@Prix]*Ventes[@Qté]')],
      rejects: [{ input: type('D2', '=B2*C2'), message: 'référence structurée' }],
    });
  });

  test('sheet spec tables, snapshot and drafts', () => {
    const s = createSheetStore(montant.sheet, { language: 'fr', features: { tables: true } });
    expect(s.wb.tables()).toMatchObject([{ name: 'Ventes', area: { top: 0, bottom: 3 } }]);
    s.goTo('D2');
    s.commit('=[@Qté]*[@Prix]');
    s.goTo('A5');
    s.commit('Gomme');
    const t = createSheetStore(montant.sheet, { language: 'fr', features: { tables: true } });
    expect(restoreStore(t, JSON.parse(JSON.stringify(serializeStore(s))) as never)).toBe(true);
    expect(t.wb.tables()).toEqual(s.wb.tables());
    t.goTo('B5');
    t.commit('2');
    t.goTo('C5');
    t.commit('1');
    expect(t.wb.getValue(t.sheet, 'D5')).toBe(2);
    expect(() => createSheetStore({ ...SHEET, tables: [{ range: 'A2:D4' }] }, { language: 'fr' })).toThrow(
      /Tableau invalide/,
    );
  });

  test('calculated columns given by the sheet spec', () => {
    const spec: SheetSpec = {
      ...SHEET,
      tables: [{ range: 'A1:D4', name: 'Ventes', calculated: { Montant: '=[@Qté]*[@Prix]' } }],
    };
    const s = createSheetStore(spec, { language: 'fr', features: { tables: true } });
    expect(s.wb.getValue(s.sheet, 'D2')).toBe(4.5);
    expect(s.wb.getValue(s.sheet, 'D4')).toBe(30);
    expect(s.canUndo()).toBe(false);
    // The column is calculated: a new row is filled
    s.goTo('A5');
    expect(s.commit('Gomme').ok).toBe(true);
    s.goTo('B5');
    s.commit('2');
    s.goTo('C5');
    s.commit('1');
    expect(s.wb.getValue(s.sheet, 'D5')).toBe(2);
    // A value in a calculated column is refused
    s.goTo('D3');
    expect(s.commit('7').ok).toBe(false);
    expect(() =>
      createSheetStore(
        { ...SHEET, tables: [{ range: 'A1:D4', calculated: { Total: '=[@Qté]' } }] },
        { language: 'fr' },
      ),
    ).toThrow(/Colonne inconnue/);
  });

  test('restoring saved cells keeps the tables of the sheet spec', () => {
    const spec: SheetSpec = {
      ...SHEET,
      tables: [{ range: 'A1:D4', name: 'Ventes', calculated: { Montant: '=[@Qté]*[@Prix]' } }],
    };
    const s = createSheetStore(spec, { language: 'fr', features: { tables: true } });
    const t = createSheetStore(spec, { language: 'fr', features: { tables: true } });
    expect(restoreWorkbook(t.wb, serializeWorkbook(s.wb))).toBe(true);
    expect(t.wb.tables()).toEqual(s.wb.tables());
    expect(t.wb.getValue(t.sheet, 'D4')).toBe(30);
  });

  test('module validation: features', () => {
    const errorsOf = (ex: ManipulationExercise) =>
      validateModuleDefinition({ steps: [{ kind: 'exercise', id: ex.id, exercise: ex }] }, 'x').join('\n');
    expect(errorsOf(creer)).not.toMatch(/tables/);
    expect(errorsOf({ ...creer, features: {} })).toMatch(/tables: true/);
  });
});
