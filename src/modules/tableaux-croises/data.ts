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
export const PAR_REGION = {
  source: SOURCE,
  dest: 'F1',
  rows: 'Région',
  value: 'Montant',
  agg: 'sum',
} satisfies PivotSpec;

/** A1:D13: region, seller, product, amount. Columns F onwards are free for the PivotTable. */
export function ventes(pivots: PivotSpec[] = []): SheetSpec {
  return {
    name: 'Ventes',
    rows: 18,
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
    columnWidths: { A: 75, B: 75, C: 80, D: 80, E: 40, F: 150, G: 130 },
    locked: ['A1:D1'],
    ...(pivots.length ? { pivots } : {}),
  };
}
