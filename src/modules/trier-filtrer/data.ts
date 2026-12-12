import type { CellSpec, SheetSpec } from '@sdk/sheet';

export type Vente = [vendeur: string, region: string, produit: string, montant: number];

export const VENTES: Vente[] = [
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

export const ventesCells = (rows: Vente[]): Record<string, CellSpec> =>
  Object.fromEntries(
    rows.flatMap(([v, r, p, m], i) => [
      [`A${i + 2}`, v],
      [`B${i + 2}`, r],
      [`C${i + 2}`, p],
      [`D${i + 2}`, m],
    ]),
  );

/** Sales A1:D11. Only the header row is locked: the data rows must move when sorted. */
export function ventes(): SheetSpec {
  return {
    rows: 14,
    cols: 6,
    cells: {
      A1: { v: 'Vendeur', bold: true },
      B1: { v: 'Région', bold: true },
      C1: { v: 'Produit', bold: true },
      D1: { v: 'Montant', bold: true },
      ...ventesCells(VENTES),
    },
    columnWidths: { A: 100 },
    locked: ['A1:D1'],
  };
}

const collator = new Intl.Collator('fr', { sensitivity: 'accent' });

export const parMontantDecroissant = (): Vente[] => [...VENTES].sort((a, b) => b[3] - a[3]);
export const parRegionPuisVendeur = (): Vente[] =>
  [...VENTES].sort((a, b) => collator.compare(a[1], b[1]) || collator.compare(a[0], b[0]));

/** Sheet rows (1-based) whose region is `region`, in a given row order. */
export const lignesDe = (rows: Vente[], region: string): number[] =>
  rows.flatMap((v, i) => (v[1] === region ? [i + 2] : []));
