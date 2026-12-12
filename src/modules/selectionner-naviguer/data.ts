import type { SheetSpec } from '@sdk/sheet';

const vendeurs = [
  'Dupont',
  'Leroy',
  'Garcia',
  'Bernard',
  'Fournier',
  'Morel',
  'Girard',
  'André',
  'Mercier',
  'Blanc',
  'Guérin',
  'Martin',
];
const regions = ['Nord', 'Sud', 'Est', 'Ouest'];

/** Sales table A1:D13: month, salesperson, region, amount. */
export function ventes(): SheetSpec {
  const mois = ['janvier', 'février', 'mars'];
  return {
    rows: 16,
    cols: 6,
    cells: {
      A1: { v: 'Mois', bold: true },
      B1: { v: 'Vendeur', bold: true },
      C1: { v: 'Région', bold: true },
      D1: { v: 'Montant', bold: true },
      ...Object.fromEntries(
        vendeurs.flatMap((v, i) => [
          [`A${i + 2}`, mois[i % 3]!],
          [`B${i + 2}`, v],
          [`C${i + 2}`, regions[i % 4]!],
          [`D${i + 2}`, { v: 400 + ((i * 137) % 900), format: 'currency' as const }],
        ]),
      ),
    },
  };
}

/** A long list in A1:A40 so that its end is out of sight. */
export function longueListe(): SheetSpec {
  return {
    rows: 45,
    cols: 4,
    cells: {
      A1: { v: 'Ticket', bold: true },
      ...Object.fromEntries(Array.from({ length: 39 }, (_, i) => [`A${i + 2}`, 1001 + i])),
    },
  };
}
