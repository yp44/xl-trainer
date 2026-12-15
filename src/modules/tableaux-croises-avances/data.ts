import type { PivotSpec } from '@sdk/exercises';
import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

export const VENTES: [string, string, string, number][] = [
  ['Nord', 'Alice', 'Stylo', 120],
  ['Sud', 'Bruno', 'Cahier', 80],
  ['Nord', 'Alice', 'Cahier', 60],
  ['Est', 'Chloé', 'Stylo', 90],
  ['Sud', 'Bruno', 'Stylo', 150],
  ['Nord', 'David', 'Classeur', 200],
  ['Est', 'Chloé', 'Cahier', 40],
  ['Sud', 'Emma', 'Classeur', 110],
  ['Nord', 'David', 'Stylo', 70],
  ['Est', 'Chloé', 'Classeur', 130],
  ['Sud', 'Emma', 'Cahier', 50],
  ['Nord', 'Alice', 'Classeur', 100],
];

export const SOURCE = 'A1:D13';
const SUM = { field: 'Montant', agg: 'sum' as const };

/** Sum of the amounts by region, in F1. */
export const PAR_REGION = {
  source: SOURCE,
  dest: 'F1',
  rows: ['Région'],
  cols: [],
  values: [SUM],
} satisfies PivotSpec;

/** Sum of the amounts by seller, in F1. */
export const PAR_VENDEUR = { ...PAR_REGION, rows: ['Vendeur'] } satisfies PivotSpec;

/** A1:D13: region, seller, product, amount (a table named Ventes if asked). F onwards is free. */
export function ventes(pivots: PivotSpec[] = [], opts: { table?: boolean } = {}): SheetSpec {
  return {
    name: 'Ventes',
    rows: 22,
    cols: 14,
    cells: {
      A1: h('Région'),
      B1: h('Vendeur'),
      C1: h('Produit'),
      D1: h('Montant'),
      ...Object.fromEntries(
        VENTES.flatMap(([r, v, p, m], i) => [
          [`A${i + 2}`, r],
          [`B${i + 2}`, v],
          [`C${i + 2}`, p],
          [`D${i + 2}`, m],
        ]),
      ),
    },
    columnWidths: { A: 56, B: 62, C: 64, D: 62, E: 10, F: 130, G: 132, H: 142, I: 110 },
    ...(opts.table ? { tables: [{ range: SOURCE, name: 'Ventes' }] } : { locked: ['A1:D1'] }),
    ...(pivots.length ? { pivots } : {}),
  };
}
