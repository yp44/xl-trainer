/** SDK support for PivotTables: check, solution actions, sheet spec, drafts, module validation. */
import { describe, expect, test } from 'vitest';
import type { ManipulationExercise } from '../exercises/types';
import { createSheetStore, restoreStore, serializeStore, type SheetSpec } from '../sheet';
import { testExercise } from '../testing';
import { validateModuleDefinition } from '../validateModule';

const SHEET: SheetSpec = {
  name: 'Ventes',
  rows: 12,
  cols: 8,
  cells: {
    A1: 'Région',
    B1: 'Produit',
    C1: 'Montant',
    A2: 'Sud',
    B2: 'Stylo',
    C2: 10,
    A3: 'Nord',
    B3: 'Cahier',
    C3: 20,
    A4: 'Sud',
    B4: 'Cahier',
    C4: 5,
  },
};
const FIELDS = { rows: 'Région', value: 'Montant', agg: 'sum' as const };

const creer: ManipulationExercise = {
  type: 'manipulation',
  id: 'creer',
  title: 'Créer',
  instructions: '.',
  sheet: SHEET,
  features: { pivot: true },
  checks: [{ kind: 'pivot', at: 'E1', ...FIELDS }],
  hints: ['.'],
  solution: { explanation: '.', apply: [{ pivot: { source: 'A1:C4', dest: 'E1', ...FIELDS } }] },
};

const actualiser: ManipulationExercise = {
  ...creer,
  id: 'actualiser',
  sheet: { ...SHEET, cells: { ...SHEET.cells }, pivots: [{ source: 'A1:C4', dest: 'E1', ...FIELDS }] },
  checks: [{ kind: 'pivot', ...FIELDS }],
  solution: { explanation: '.', apply: [{ refreshPivot: 'E2' }] },
};

describe('PivotTables in the SDK', () => {
  test('pivot check and solution action', () => {
    testExercise(creer, {
      accepts: [
        (s) =>
          void s.createPivot({ source: '=$A$1:$C$4', dest: '=$E$1', fields: { ...FIELDS, rows: 'région' } }),
      ],
      rejects: [
        { input: () => undefined, message: 'Crée' },
        { input: (s) => void s.createPivot({ source: 'A1:C4', dest: 'F1', fields: FIELDS }), message: 'E1' },
        {
          input: (s) =>
            void s.createPivot({ source: 'A1:C4', dest: 'E1', fields: { ...FIELDS, rows: 'Produit' } }),
          message: 'Région en lignes',
        },
        {
          input: (s) =>
            void s.createPivot({ source: 'A1:C4', dest: 'E1', fields: { ...FIELDS, agg: 'count' } }),
          message: 'la somme',
        },
        {
          input: (s) =>
            void s.createPivot({ source: 'A1:C4', dest: 'E1', fields: { ...FIELDS, cols: 'Produit' } }),
          message: 'champ en colonnes',
        },
      ],
    });
  });

  test('the source and a count without a value field', () => {
    const compter: ManipulationExercise = {
      ...creer,
      id: 'compter',
      checks: [{ kind: 'pivot', source: 'A1:C4', rows: 'Région', agg: 'count' }],
      solution: {
        explanation: '.',
        apply: [{ pivot: { source: 'A1:C4', dest: 'E1', rows: 'Région', value: 'Produit', agg: 'count' } }],
      },
    };
    testExercise(compter, {
      accepts: [
        (s) =>
          void s.createPivot({
            source: 'A1:C4',
            dest: 'E1',
            fields: { rows: 'Région', value: 'Montant', agg: 'count' },
          }),
      ],
      rejects: [
        {
          input: (s) =>
            void s.createPivot({ source: 'A1:C3', dest: 'E1', fields: { ...FIELDS, agg: 'count' } }),
          message: 'source la plage A1:C4',
        },
        {
          input: (s) => void s.createPivot({ source: 'A1:C4', dest: 'E1', fields: FIELDS }),
          message: 'par Nombre',
        },
      ],
    });
    const errorsOf = (ex: ManipulationExercise) =>
      validateModuleDefinition({ steps: [{ kind: 'exercise', id: ex.id, exercise: ex }] }, 'x').join('\n');
    expect(errorsOf({ ...compter, checks: [{ kind: 'pivot', rows: 'Région', agg: 'sum' }] })).toMatch(
      /sans value/,
    );
  });

  test('a stale PivotTable is refused until refreshed', () => {
    const changed = (s: ReturnType<typeof createSheetStore>) => {
      s.goTo('C2');
      s.commit('100');
    };
    testExercise(actualiser, {
      accepts: [
        (s) => {
          changed(s);
          s.goTo('F2');
          expect(s.refreshPivot().ok).toBe(true);
        },
      ],
      rejects: [{ input: changed, message: 'actualise' }],
    });
  });

  test('sheet spec pivots, snapshot and drafts', () => {
    const s = createSheetStore(actualiser.sheet, { language: 'fr', features: { pivot: true } });
    expect(s.wb.getValue(s.sheet, 'F2')).toBe(20);
    expect(s.canUndo()).toBe(false);
    s.goTo('E2');
    expect(s.changePivot({ ...FIELDS, agg: 'count' })).toEqual({ ok: true });
    const t = createSheetStore(actualiser.sheet, { language: 'fr', features: { pivot: true } });
    expect(restoreStore(t, JSON.parse(JSON.stringify(serializeStore(s))) as never)).toBe(true);
    expect(t.wb.pivots()).toEqual(s.wb.pivots());
    expect(t.wb.getValue(t.sheet, 'F1')).toBe('Nombre de Montant');
    expect(() =>
      createSheetStore(
        { ...SHEET, pivots: [{ source: 'A1:C4', dest: 'B2', ...FIELDS }] },
        { language: 'fr' },
      ),
    ).toThrow(/Tableau croisé dynamique invalide/);
  });

  test('module validation: features', () => {
    const errorsOf = (ex: ManipulationExercise) =>
      validateModuleDefinition({ steps: [{ kind: 'exercise', id: ex.id, exercise: ex }] }, 'x').join('\n');
    expect(errorsOf(creer)).not.toMatch(/pivot/);
    expect(errorsOf({ ...creer, features: {} })).toMatch(/pivot: true/);
  });
});
