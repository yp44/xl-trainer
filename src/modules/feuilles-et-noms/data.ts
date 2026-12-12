import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

export const MOIS: [string, number[]][] = [
  ['Janvier', [120, 80, 45]],
  ['Février', [100, 95, 60]],
  ['Mars', [130, 70, 50]],
];

function mois(name: string, values: number[]): SheetSpec {
  return {
    name,
    rows: 6,
    cols: 3,
    cells: {
      A1: h('Produit'),
      B1: h('Ventes'),
      A2: 'Cahiers',
      A3: 'Stylos',
      A4: 'Classeurs',
      B2: values[0]!,
      B3: values[1]!,
      B4: values[2]!,
      A5: h('Total'),
      B5: '=SUM(B2:B4)',
    },
    locked: [],
  };
}

/** A summary sheet « Bilan » and one sheet per month, each with its total in B5. */
export function trimestre(): SheetSpec {
  return {
    name: 'Bilan',
    rows: 7,
    cols: 3,
    cells: {
      A1: h('Mois'),
      B1: h('Ventes'),
      A2: 'Janvier',
      A3: 'Février',
      A4: 'Mars',
      A5: h('Trimestre'),
    },
    locked: ['A1:B1', 'A2:A5'],
    extraSheets: MOIS.map(([n, v]) => mois(n, v)),
  };
}

/** Prices before tax and a VAT rate in B1. */
export function prix(names?: Record<string, string>): SheetSpec {
  return {
    name: 'Prix',
    rows: 8,
    cols: 4,
    cells: {
      A1: h('Taux de TVA'),
      B1: { v: 0.2, format: 'percent' },
      A3: h('Article'),
      B3: h('Prix HT'),
      C3: h('Prix TTC'),
      A4: 'Cahier',
      B4: 4,
      A5: 'Agenda',
      B5: 12,
      A6: 'Trousse',
      B6: 7.5,
      A7: 'Sac',
      B7: 35,
    },
    formats: { 'C4:C7': 'currency' },
    columnWidths: { A: 120 },
    locked: ['A1:C3', 'A4:B7'],
    ...(names ? { names } : {}),
  };
}
