import type { SheetSpec } from '@sdk/sheet';

const produits: [string, number, number][] = [
  ['Stylo', 12, 1.5],
  ['Cahier', 8, 3.2],
  ['Classeur', 5, 4.9],
  ['Gomme', 20, 0.8],
  ['Règle', 10, 1.9],
  ['Agenda', 3, 12.5],
  ['Feutres', 6, 5.4],
  ['Ciseaux', 4, 3.75],
  ['Colle', 15, 1.2],
];

/** Order lines A1:D10: product, quantity, unit price, amount (to compute). */
export function commande(): SheetSpec {
  return {
    rows: 12,
    cols: 5,
    cells: {
      A1: { v: 'Produit', bold: true },
      B1: { v: 'Quantité', bold: true },
      C1: { v: 'Prix unitaire', bold: true },
      D1: { v: 'Montant', bold: true },
      ...Object.fromEntries(
        produits.flatMap(([p, q, prix], i) => [
          [`A${i + 2}`, p],
          [`B${i + 2}`, q],
          [`C${i + 2}`, { v: prix, format: 'currency' as const }],
        ]),
      ),
    },
    formats: { 'D2:D10': 'currency' },
    locked: ['A1:D1', 'A2:C10'],
  };
}
