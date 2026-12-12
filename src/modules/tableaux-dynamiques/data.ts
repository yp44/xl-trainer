import type { CellSpec, SheetSpec } from '@sdk/sheet';

export const VENTES: [string, string, string, number][] = [
  ['Camille', 'Nord', 'Tables', 1250],
  ['Lucas', 'Sud', 'Chaises', 830],
  ['Inès', 'Est', 'Tables', 2100],
  ['Hugo', 'Sud', 'Lampes', 460],
  ['Léa', 'Nord', 'Chaises', 1720],
  ['Nathan', 'Ouest', 'Lampes', 990],
  ['Emma', 'Sud', 'Tables', 1480],
  ['Farid', 'Est', 'Chaises', 640],
  ['Alice', 'Nord', 'Lampes', 310],
  ['Bilal', 'Ouest', 'Tables', 1150],
];

/** Sales A1:D11, free columns F to J for the results. */
export function ventes(extra: Record<string, CellSpec> = {}): SheetSpec {
  return {
    rows: 16,
    cols: 10,
    cells: {
      A1: { v: 'Vendeur', bold: true },
      B1: { v: 'Région', bold: true },
      C1: { v: 'Produit', bold: true },
      D1: { v: 'Montant', bold: true },
      ...Object.fromEntries(
        VENTES.flatMap(([v, r, p, m], i) => [
          [`A${i + 2}`, v],
          [`B${i + 2}`, r],
          [`C${i + 2}`, p],
          [`D${i + 2}`, m],
        ]),
      ),
      ...extra,
    },
    columnWidths: { A: 90, F: 100, G: 90 },
    locked: ['A1:D11'],
  };
}
