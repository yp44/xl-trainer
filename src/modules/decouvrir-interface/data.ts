import type { SheetSpec } from '@sdk/sheet';

/** A small order list: number, customer, amount (A1:C8). */
export function commandes(): SheetSpec {
  const lignes: [number, string, number][] = [
    [101, 'Durand', 120],
    [102, 'Petit', 75.5],
    [103, 'Lefèvre', 240],
    [104, 'Moreau', 32],
    [105, 'Martin', 98],
    [106, 'Bernard', 410],
    [107, 'Roux', 64.9],
  ];
  return {
    rows: 12,
    cols: 6,
    cells: {
      A1: { v: 'N°', bold: true },
      B1: { v: 'Client', bold: true },
      C1: { v: 'Montant', bold: true },
      ...Object.fromEntries(
        lignes.flatMap(([n, client, montant], i) => [
          [`A${i + 2}`, n],
          [`B${i + 2}`, client],
          [`C${i + 2}`, { v: montant, format: 'currency' as const }],
        ]),
      ),
    },
  };
}
