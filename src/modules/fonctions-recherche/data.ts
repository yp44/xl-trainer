import type { CellSpec, SheetSpec } from '@sdk/sheet';

/** Unsorted product catalogue: reference, name, unit price. */
export const PRODUITS: [string, string, number][] = [
  ['P-104', 'Cahier A4', 12.5],
  ['P-101', 'Stylo bille', 4.9],
  ['P-108', 'Agrafeuse', 89],
  ['P-103', 'Classeur', 23],
  ['P-106', 'Surligneur', 7.5],
  ['P-102', 'Bloc-notes', 15],
  ['P-107', 'Calculatrice', 45],
  ['P-105', 'Lampe de bureau', 129],
];

/** A1:C9 = Référence, Désignation, Prix, plus extra cells. */
export function catalogue(extra: Record<string, CellSpec> = {}, opts: Partial<SheetSpec> = {}): SheetSpec {
  const cells: Record<string, CellSpec> = {
    A1: { v: 'Référence', bold: true },
    B1: { v: 'Désignation', bold: true },
    C1: { v: 'Prix', bold: true },
  };
  PRODUITS.forEach(([ref, nom, prix], i) => {
    cells[`A${i + 2}`] = ref;
    cells[`B${i + 2}`] = nom;
    cells[`C${i + 2}`] = { v: prix, format: 'currency' };
  });
  return { rows: 12, cols: 8, cells: { ...cells, ...extra }, locked: ['A1:C9'], ...opts };
}
