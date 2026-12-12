import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

export const VENTES: [string, string, number][] = [
  ['V-01', 'Paris', 120],
  ['V-02', 'Lyon', 85],
  ['V-03', 'Paris', 45],
  ['V-04', 'Nantes', 210],
  ['V-05', 'Lyon', 150],
  ['V-06', 'Paris', 300],
  ['V-07', 'Nantes', 60],
  ['V-08', 'Lyon', 99],
  ['V-09', 'Paris', 100],
  ['V-10', 'Lyon', 175],
];

/** Sales table in A1:C11, with extra cells on the right. */
export function ventesSheet(extra: Record<string, CellSpec | string | number>, cols = 7): SheetSpec {
  return {
    rows: 13,
    cols,
    cells: {
      A1: h('Vente'),
      B1: h('Ville'),
      C1: h('Montant'),
      ...Object.fromEntries(
        VENTES.flatMap(([id, ville, montant], i) => [
          [`A${i + 2}`, id],
          [`B${i + 2}`, ville],
          [`C${i + 2}`, { v: montant, format: 'currency' as const }],
        ]),
      ),
      ...extra,
    },
    columnWidths: { E: 120 },
    locked: ['A1:C11'],
  };
}
