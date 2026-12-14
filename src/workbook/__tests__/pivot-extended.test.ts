/** Extended PivotTables: two row fields, several values, filters, sorting (docs/FONCTIONS.md §7.13). */
import { describe, expect, test } from 'vitest';
import { buildPivot, normalizePivotFields, type PivotBuild, type PivotFields } from '../pivot';
import { EMPTY, err, type Scalar } from '../../engine/values';

const DATA: Scalar[][] = [
  ['Région', 'Produit', 'Montant'],
  ['Sud', 'Stylo', 10],
  ['Nord', 'Cahier', 20],
  ['Sud', 'Cahier', 5],
  ['Est', 'Stylo', 7],
  ['Nord', 'Stylo', 3],
];
const SUM = { field: 'Montant', agg: 'sum' as const };
const base = (f: Partial<PivotFields>): PivotFields => ({ rows: ['Région'], cols: [], values: [SUM], ...f });
const ok = (f: Partial<PivotFields>, lang: 'fr' | 'en' = 'fr'): PivotBuild => {
  const r = buildPivot(DATA, base(f), lang);
  if (!r.ok) throw new Error(r.message);
  return r;
};
const msg = (f: Partial<PivotFields>, data: Scalar[][] = DATA) => {
  const r = buildPivot(data, base(f), 'fr');
  return r.ok ? '' : r.message;
};

describe('buildPivot, extended', () => {
  test('the first form of the fields is still read', () => {
    expect(normalizePivotFields({ rows: 'Région', cols: 'Produit', value: 'Montant', agg: 'count' })).toEqual(
      {
        rows: ['Région'],
        cols: ['Produit'],
        values: [{ field: 'Montant', agg: 'count' }],
      },
    );
  });

  test('two row fields: compact layout, subtotals on the outer item row', () => {
    const r = ok({ rows: ['Région', 'Produit'] });
    expect(r.grid).toEqual([
      ['Étiquettes de lignes', 'Somme de Montant'],
      ['Est', 7],
      ['Stylo', 7],
      ['Nord', 23],
      ['Cahier', 20],
      ['Stylo', 3],
      ['Sud', 15],
      ['Cahier', 5],
      ['Stylo', 10],
      ['Total général', 45],
    ]);
    expect(r.kinds).toEqual([
      'header',
      'outer',
      'inner',
      'outer',
      'inner',
      'inner',
      'outer',
      'inner',
      'inner',
      'total',
    ]);
  });

  test('several value fields side by side; totals from the source rows', () => {
    const r = ok({
      values: [SUM, { field: 'Montant', agg: 'count' }, { field: 'Montant', agg: 'average' }],
    });
    expect(r.grid).toEqual([
      ['Étiquettes de lignes', 'Somme de Montant', 'Nombre de Montant', 'Moyenne de Montant'],
      ['Est', 7, 1, 7],
      ['Nord', 23, 2, 11.5],
      ['Sud', 15, 2, 7.5],
      ['Total général', 45, 5, 9],
    ]);
  });

  test('the same value field twice: the second caption gets a number', () => {
    const r = ok({ values: [SUM, { ...SUM, show: 'percentOfTotal' }, { field: 'montant', agg: 'sum' }] });
    expect(r.grid[0]).toEqual([
      'Étiquettes de lignes',
      'Somme de Montant',
      'Somme de Montant2',
      'Somme de Montant3',
    ]);
    expect(r.grid[2]).toEqual(['Nord', 23, 23 / 45, 23]);
  });

  test('Max and Min, English captions', () => {
    const r = ok(
      {
        rows: ['Produit'],
        values: [
          { field: 'Montant', agg: 'max' },
          { field: 'Montant', agg: 'min' },
        ],
      },
      'en',
    );
    expect(r.grid).toEqual([
      ['Row Labels', 'Max of Montant', 'Min of Montant'],
      ['Cahier', 20, 5],
      ['Stylo', 10, 3],
      ['Grand Total', 20, 3],
    ]);
    expect(ok({ values: [{ field: 'Montant', agg: 'average' }] }).grid[0]).toEqual([
      'Étiquettes de lignes',
      'Moyenne de Montant',
    ]);
  });

  test('% of the grand total: values divided by the grand total, in percent with 2 decimals', () => {
    const r = ok({ values: [{ ...SUM, show: 'percentOfTotal' }] });
    expect(r.grid.slice(1)).toEqual([
      ['Est', 7 / 45],
      ['Nord', 23 / 45],
      ['Sud', 15 / 45],
      ['Total général', 1],
    ]);
    expect(r.formats[1]).toEqual([null, 'percent2']);
    expect(r.formats[0]).toEqual([]);
    // With a column field, every value cell is divided by the grand total of the table
    const c = ok({ cols: ['Produit'], values: [{ ...SUM, show: 'percentOfTotal' }] });
    expect(c.grid[3]).toEqual(['Nord', 20 / 45, 3 / 45, 23 / 45]);
    expect(c.grid[2]).toEqual(['Est', EMPTY, 7 / 45, 7 / 45]);
    const zero: Scalar[][] = [
      ['Région', 'Montant'],
      ['Sud', 0],
    ];
    const z = buildPivot(zero, base({ values: [{ ...SUM, show: 'percentOfTotal' }] }), 'fr');
    expect(z.ok && z.grid[1]).toEqual(['Sud', err('DIV0')]);
  });

  test('report filter: above the table, then an empty row; totals keep the shown rows only', () => {
    const r = ok({ filter: { field: 'Produit', items: ['stylo'] } });
    expect(r.grid).toEqual([
      ['Produit', 'Stylo'],
      [EMPTY, EMPTY],
      ['Étiquettes de lignes', 'Somme de Montant'],
      ['Est', 7],
      ['Nord', 3],
      ['Sud', 10],
      ['Total général', 20],
    ]);
    expect(r.kinds.slice(0, 3)).toEqual(['filter', 'gap', 'header']);
    expect(r.dataTop).toBe(3);
    expect(ok({ filter: { field: 'Produit' } }).grid[0]).toEqual(['Produit', '(Tous)']);
    expect(ok({ filter: { field: 'Produit' } }, 'en').grid[0]).toEqual(['Produit', '(All)']);
    expect(ok({ filter: { field: 'Région', items: ['Nord', 'Sud'] }, rows: ['Produit'] }).grid[0]).toEqual([
      'Région',
      '(Plusieurs éléments)',
    ]);
    // An item that no longer has rows disappears
    const n = ok({ filter: { field: 'Produit', items: ['Cahier'] } });
    expect(n.grid.slice(3).map((row) => row[0])).toEqual(['Nord', 'Sud', 'Total général']);
  });

  test('unchecked items of a row or column field leave the totals', () => {
    const r = ok({ hidden: [{ field: 'Région', items: ['Nord'] }] });
    expect(r.grid.slice(1)).toEqual([
      ['Est', 7],
      ['Sud', 15],
      ['Total général', 22],
    ]);
    const c = ok({ cols: ['Produit'], hidden: [{ field: 'produit', items: ['Cahier'] }] });
    expect(c.grid[1]).toEqual(['Étiquettes de lignes', 'Stylo', 'Total général']);
    expect(c.grid.at(-1)).toEqual(['Total général', 20, 20]);
  });

  test('sorting by labels or by a value field, inner items within their group', () => {
    const labels = (r: PivotBuild) => r.grid.slice(1, -1).map((row) => row[0]);
    expect(labels(ok({ sort: [{ field: 'Région', order: 'desc' }] }))).toEqual(['Sud', 'Nord', 'Est']);
    expect(labels(ok({ sort: [{ field: 'Région', order: 'desc', by: 0 }] }))).toEqual(['Nord', 'Sud', 'Est']);
    expect(labels(ok({ sort: [{ field: 'Région', order: 'asc', by: 0 }] }))).toEqual(['Est', 'Sud', 'Nord']);
    expect(
      labels(ok({ rows: ['Région', 'Produit'], sort: [{ field: 'Produit', order: 'desc', by: 0 }] })),
    ).toEqual(['Est', 'Stylo', 'Nord', 'Cahier', 'Stylo', 'Sud', 'Stylo', 'Cahier']);
    // Columns by their grand total
    const c = ok({ cols: ['Produit'], sort: [{ field: 'Produit', order: 'asc', by: 0 }] });
    expect(c.grid[1]).toEqual(['Étiquettes de lignes', 'Stylo', 'Cahier', 'Total général']);
    // % of the grand total sorts by the values shown (a negative total reverses them)
    const neg: Scalar[][] = [
      ['Région', 'Montant'],
      ['A', -1],
      ['B', -5],
      ['C', 2],
    ];
    const pct = buildPivot(
      neg,
      base({
        values: [{ ...SUM, show: 'percentOfTotal' }],
        sort: [{ field: 'Région', order: 'asc', by: 0 }],
      }),
      'fr',
    );
    expect(pct.ok && pct.grid.slice(1, -1)).toEqual([
      ['C', 2 / -4],
      ['A', -1 / -4],
      ['B', -5 / -4],
    ]);
    // Ties keep the order of the labels
    const tie = ok({
      rows: ['Produit'],
      values: [{ field: 'Montant', agg: 'count' }],
      sort: [{ field: 'Produit', order: 'desc', by: 0 }],
    });
    expect(labels(tie)).toEqual(['Stylo', 'Cahier']);
  });

  test('refusals', () => {
    expect(msg({ cols: ['Produit'], values: [SUM, { field: 'Montant', agg: 'count' }] })).toMatch(
      /Plusieurs champs en valeurs avec un champ en colonnes/,
    );
    expect(msg({ rows: ['Région', 'Produit', 'Montant'] })).toMatch(/un ou deux champs en lignes/);
    expect(msg({ rows: [] })).toMatch(/un ou deux champs en lignes/);
    expect(msg({ values: [] })).toMatch(/un à trois champs en valeurs/);
    expect(msg({ values: [{ field: 'Produit', agg: 'average' }] })).toMatch(/Pour une moyenne/);
    expect(msg({ values: [{ field: 'Produit', agg: 'max' }] })).toMatch(/Pour le Max/);
    expect(msg({ filter: { field: 'Région' } })).toMatch(/qu’une fois/);
    expect(msg({ hidden: [{ field: 'Produit', items: ['Stylo'] }] })).toMatch(/ni en lignes ni en colonnes/);
    expect(msg({ hidden: [{ field: 'Région', items: ['Ouest'] }] })).toMatch(/pas d’élément « Ouest »/);
    expect(msg({ filter: { field: 'Produit', items: [] } })).toMatch(/au moins un élément/);
    expect(msg({ hidden: [{ field: 'Région', items: ['Nord', 'Sud', 'Est'] }] })).toMatch(/Aucune ligne/);
    expect(msg({ sort: [{ field: 'Région', order: 'asc', by: 1 }] })).toMatch(/champ de valeurs/);
    expect(msg({ sort: [{ field: 'Produit', order: 'asc' }] })).toMatch(/trié/);
    // A blank cell in the filter field is refused like in the other fields
    const blank = DATA.map((row, i) => (i === 2 ? [row[0]!, '', row[2]!] : row));
    expect(msg({ filter: { field: 'Produit' } }, blank)).toMatch(/vides/);
  });
});
