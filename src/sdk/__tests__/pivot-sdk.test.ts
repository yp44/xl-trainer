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

describe('extended PivotTables in the SDK', () => {
  const ventes: SheetSpec = {
    ...SHEET,
    cells: { ...SHEET.cells, A5: 'Nord', B5: 'Stylo', C5: 3 },
    tables: [{ range: 'A1:C5', name: 'Ventes' }],
  };
  const FULL = {
    rows: ['Produit'],
    cols: [],
    values: [
      { field: 'Montant', agg: 'sum' as const },
      { field: 'Montant', agg: 'average' as const, show: 'percentOfTotal' as const },
    ],
    filter: { field: 'Région', items: ['Nord', 'Sud'] },
    hidden: [{ field: 'Produit', items: ['Cahier'] }],
    sort: [{ field: 'Produit', order: 'desc' as const, by: 1 }],
  };
  const complet: ManipulationExercise = {
    ...creer,
    id: 'complet',
    sheet: ventes,
    checks: [
      {
        kind: 'pivot',
        source: 'Ventes',
        rows: ['Région'],
        values: [{ field: 'Montant', agg: 'sum' }, { agg: 'count' }],
        filter: { field: 'Produit', items: ['Stylo'] },
        hidden: { Région: ['Est'] },
        sort: { Région: { order: 'desc', by: 0 } },
      },
    ],
    solution: {
      explanation: '.',
      apply: [
        {
          pivot: {
            source: 'Ventes',
            dest: 'E1',
            rows: ['Région'],
            cols: [],
            values: [
              { field: 'Montant', agg: 'sum' },
              { field: 'Produit', agg: 'count' },
            ],
            filter: { field: 'Produit', items: ['Stylo'] },
            hidden: [{ field: 'Région', items: ['Est'] }],
            sort: [{ field: 'Région', order: 'desc', by: 0 }],
          },
        },
      ],
    },
  };

  test('check: values, filter, hidden items, sort and table source', () => {
    const make = (patch: Record<string, unknown>) => (s: ReturnType<typeof createSheetStore>) =>
      void s.createPivot({
        source: 'Ventes',
        dest: 'E1',
        fields: {
          rows: ['Région'],
          cols: [],
          values: [
            { field: 'Montant', agg: 'sum' },
            { field: 'Montant', agg: 'count' },
          ],
          filter: { field: 'Produit', items: ['stylo'] },
          hidden: [{ field: 'Région', items: ['Est'] }],
          sort: [{ field: 'Région', order: 'desc', by: 0 }],
          ...patch,
        },
      });
    const sheetOnly = {
      ...complet,
      sheet: {
        ...ventes,
        cells: { ...ventes.cells, A6: 'Est', B6: 'Stylo', C6: 1 },
        tables: [{ range: 'A1:C6', name: 'Ventes' }],
      },
    };
    testExercise(sheetOnly, {
      accepts: [make({})],
      rejects: [
        { input: make({ values: [{ field: 'Montant', agg: 'sum' }] }), message: '2 champs en valeurs' },
        {
          input: make({
            values: [
              { field: 'Montant', agg: 'average' },
              { field: 'Montant', agg: 'count' },
            ],
          }),
          message: 'par Somme',
        },
        { input: make({ filter: { field: 'Produit' } }), message: 'exactement : Stylo' },
        { input: make({ hidden: undefined }), message: 'seuls ces éléments' },
        {
          input: make({ sort: undefined }),
          message: 'Trie Région par ordre décroissant de Somme de Montant',
        },
        {
          input: (s) =>
            void s.createPivot({
              source: 'A1:C6',
              dest: 'E1',
              fields: { rows: ['Région'], cols: [], values: [{ field: 'Montant', agg: 'sum' }] },
            }),
          message: 'Crée',
        },
      ],
    });
  });

  test('show as % is checked', () => {
    const pct: ManipulationExercise = {
      ...creer,
      id: 'pct',
      checks: [
        { kind: 'pivot', rows: 'Région', values: [{ field: 'Montant', agg: 'sum', show: 'percentOfTotal' }] },
      ],
      solution: {
        explanation: '.',
        apply: [
          {
            pivot: {
              source: 'A1:C4',
              dest: 'E1',
              rows: ['Région'],
              cols: [],
              values: [{ field: 'Montant', agg: 'sum', show: 'percentOfTotal' }],
            },
          },
        ],
      },
    };
    testExercise(pct, {
      accepts: [],
      rejects: [
        {
          input: (s) => void s.createPivot({ source: 'A1:C4', dest: 'E1', fields: FIELDS }),
          message: '% du total général',
        },
      ],
    });
  });

  test('drafts keep every field; drafts of the first form are still read', () => {
    const s = createSheetStore(ventes, { language: 'fr', features: { pivot: true } });
    expect(s.createPivot({ source: 'Ventes', dest: 'E1', fields: FULL }).ok).toBe(true);
    const json = JSON.parse(JSON.stringify(serializeStore(s))) as ReturnType<typeof serializeStore>;
    const t = createSheetStore(ventes, { language: 'fr', features: { pivot: true } });
    expect(restoreStore(t, json as never)).toBe(true);
    expect(t.wb.pivots()).toEqual(s.wb.pivots());
    // A draft written before the extension: fields { rows, value, agg }, no row kinds
    const old = createSheetStore(actualiser.sheet, { language: 'fr', features: { pivot: true } });
    const draft = JSON.parse(JSON.stringify(serializeStore(old))) as {
      layout: { pivots: { fields: unknown }[] };
    };
    draft.layout.pivots[0]!.fields = { rows: 'Région', value: 'Montant', agg: 'sum' };
    const u = createSheetStore(actualiser.sheet, { language: 'fr', features: { pivot: true } });
    expect(restoreStore(u, draft as never)).toBe(true);
    expect(u.wb.pivots()[0]!.fields).toEqual({
      rows: ['Région'],
      cols: [],
      values: [{ field: 'Montant', agg: 'sum' }],
    });
    expect(u.wb.pivots()[0]!.kinds).toEqual(['header', 'item', 'item', 'total']);
  });

  test('module validation of the pivot check', () => {
    const errorsOf = (ex: ManipulationExercise) =>
      validateModuleDefinition({ steps: [{ kind: 'exercise', id: ex.id, exercise: ex }] }, 'x').join('\n');
    expect(errorsOf(complet)).not.toMatch(/pivot|valeur/);
    expect(
      errorsOf({ ...complet, checks: [{ kind: 'pivot', rows: 'Région', values: [{ agg: 'sum' }] }] }),
    ).toMatch(/sans field/);
    expect(errorsOf({ ...complet, checks: [{ kind: 'pivot', rows: 'Région' }] })).toMatch(/demande values/);
    const err = (c: Record<string, unknown>) =>
      errorsOf({ ...complet, checks: [{ kind: 'pivot', rows: 'Région', agg: 'count', ...c } as never] });
    expect(err({ rows: ['A', 'B', 'C'] })).toMatch(/1 ou 2 champs rows/);
    expect(err({ sort: { Produit: { order: 'asc' } } })).toMatch(/sort : Produit/);
    expect(err({ sort: { Région: { order: 'asc', by: 2 } } })).toMatch(/by 2/);
    expect(err({ hidden: { Produit: ['x'] } })).toMatch(/hidden : Produit/);
  });
});
