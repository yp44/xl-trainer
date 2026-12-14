/** PivotTable layout and aggregation (docs/FONCTIONS.md §7.13). */
import { describe, expect, test } from 'vitest';
import {
  buildPivot,
  pivotCacheFromJson,
  pivotCacheToJson,
  sameCache,
  type PivotFieldsInput as PivotFields,
} from '../pivot';
import { EMPTY, err, type Scalar } from '../../engine/values';

const DATA: Scalar[][] = [
  ['Région', 'Produit', 'Montant'],
  ['Sud', 'Stylo', 10],
  ['Nord', 'Cahier', 20],
  ['Sud', 'Cahier', 5],
  ['Est', 'Stylo', 7],
  ['Nord', 'Stylo', 3],
];

const build = (fields: PivotFields, data: Scalar[][] = DATA, lang: 'fr' | 'en' = 'fr') =>
  buildPivot(data, fields, lang);

describe('buildPivot', () => {
  test('one row field, sum: compact layout, items sorted, grand total', () => {
    const r = build({ rows: 'Région', value: 'Montant', agg: 'sum' });
    expect(r).toMatchObject({
      ok: true,
      grid: [
        ['Étiquettes de lignes', 'Somme de Montant'],
        ['Est', 7],
        ['Nord', 23],
        ['Sud', 15],
        ['Total général', 45],
      ],
      kinds: ['header', 'item', 'item', 'item', 'total'],
      dataTop: 1,
    });
  });

  test('English labels', () => {
    const r = build({ rows: 'Produit', value: 'Montant', agg: 'count' }, DATA, 'en');
    expect(r.ok && r.grid).toEqual([
      ['Row Labels', 'Count of Montant'],
      ['Cahier', 2],
      ['Stylo', 3],
      ['Grand Total', 5],
    ]);
  });

  test('rows and columns: empty intersections stay empty', () => {
    const r = build({ rows: 'Région', cols: 'Produit', value: 'Montant', agg: 'sum' });
    expect(r.ok && r.grid).toEqual([
      ['Somme de Montant', 'Étiquettes de colonnes', EMPTY, EMPTY],
      ['Étiquettes de lignes', 'Cahier', 'Stylo', 'Total général'],
      ['Est', EMPTY, 7, 7],
      ['Nord', 20, 3, 23],
      ['Sud', 5, 10, 15],
      ['Total général', 25, 20, 45],
    ]);
  });

  test('field names are found without case; numbers sort before text', () => {
    const data: Scalar[][] = [
      ['Année', 'Ventes'],
      [2025, 3],
      [2024, 4],
      [2025, 1],
    ];
    const r = build({ rows: 'année', value: 'VENTES', agg: 'sum' }, data);
    expect(r.ok && r.grid.slice(1)).toEqual([
      [2024, 4],
      [2025, 4],
      ['Total général', 8],
    ]);
  });

  test('refusals', () => {
    const msg = (f: PivotFields, d: Scalar[][] = DATA) => {
      const r = build(f, d);
      return r.ok ? '' : r.message;
    };
    expect(msg({ rows: 'Ville', value: 'Montant', agg: 'sum' })).toMatch(/Ville/);
    expect(msg({ rows: 'Région', cols: 'Région', value: 'Montant', agg: 'sum' })).toMatch(/qu’une fois/);
    expect(msg({ rows: 'Région', value: 'Produit', agg: 'sum' })).toMatch(/nombres/);
    // Count works on text
    expect(msg({ rows: 'Région', value: 'Produit', agg: 'count' })).toBe('');
    const blank = DATA.map((row, i) => (i === 2 ? ['', ...row.slice(1)] : row));
    expect(msg({ rows: 'Région', value: 'Montant', agg: 'sum' }, blank)).toMatch(/vide/);
    const empty = DATA.map((row, i) => (i === 2 ? [EMPTY, ...row.slice(1)] : row));
    expect(msg({ rows: 'Région', value: 'Montant', agg: 'sum' }, empty)).toMatch(/vide/);
    const cased = DATA.map((row, i) => (i === 2 ? ['sud', ...row.slice(1)] : row));
    expect(msg({ rows: 'Région', value: 'Montant', agg: 'sum' }, cased)).toMatch(/majuscules/);
    expect(msg({ rows: 'Région', value: 'Montant', agg: 'sum' }, [DATA[0]!])).toMatch(/aucune ligne/);
    const dup = [['Région', 'Région', 'Montant'], ...DATA.slice(1)];
    expect(msg({ rows: 'Produit', value: 'Montant', agg: 'sum' }, dup)).toMatch(/en-têtes/);
    const bool = DATA.map((row, i) => (i === 2 ? [true, ...row.slice(1)] : row));
    expect(msg({ rows: 'Région', value: 'Montant', agg: 'sum' }, bool)).toMatch(/texte ou des nombres/);
  });

  test('the cache goes through JSON, errors and empty cells included', () => {
    const cache = {
      data: [
        ['A', 'B'],
        [1, err('NA')],
        [EMPTY, true],
      ] as Scalar[][],
      dates: [false, true],
    };
    const json = JSON.parse(JSON.stringify(pivotCacheToJson(cache))) as Parameters<
      typeof pivotCacheFromJson
    >[0];
    const back = pivotCacheFromJson(json)!;
    expect(sameCache(back, cache)).toBe(true);
    expect(sameCache(back, { ...cache, dates: [false, false] })).toBe(false);
    expect(pivotCacheFromJson({ data: [[{ e: 'XX' }]], dates: [] })).toBeNull();
  });
});
