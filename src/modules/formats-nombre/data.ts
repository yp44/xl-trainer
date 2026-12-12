import type { CellSpec, SheetSpec } from '@sdk/sheet';

export const PRODUITS: [string, number][] = [
  ['Lampe', 24.9],
  ['Coussin', 12.5],
  ['Tapis', 89],
  ['Vase', 15.75],
  ['Cadre', 9.9],
  ['Miroir', 45],
];

export const prixCells = (): Record<string, CellSpec> =>
  Object.fromEntries(
    PRODUITS.flatMap(([p, prix], i) => [
      [`A${i + 2}`, p],
      [`B${i + 2}`, prix],
    ]),
  );

/** Products A1:B7 with prices in the General format. */
export function catalogue(): SheetSpec {
  return {
    rows: 10,
    cols: 4,
    cells: { A1: { v: 'Produit', bold: true }, B1: { v: 'Prix', bold: true }, ...prixCells() },
    columnWidths: { B: 100 },
    locked: ['A1:B1', 'A2:A7'],
  };
}
