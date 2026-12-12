import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

export const ARTICLES: [string, number][] = [
  ['Stylos', 12],
  ['Cahiers', 8],
  ['Règles', 5],
  ['Gommes', 9],
];

/** Stock of office supplies A1:B6, total in B6. */
export function fournitures(): SheetSpec {
  return {
    name: 'Feuil1',
    rows: 10,
    cols: 5,
    cells: {
      A1: h('Article'),
      B1: h('Quantité'),
      ...Object.fromEntries(
        ARTICLES.flatMap(([a, q], i) => [
          [`A${i + 2}`, a],
          [`B${i + 2}`, q],
        ]),
      ),
      A6: h('Total'),
      B6: '=SUM(B2:B5)',
    },
    locked: ['A1:B6'],
  };
}

/** Averages A1:D4 computed from a helper column C. */
export function moyennes(): SheetSpec {
  return {
    name: 'Feuil1',
    rows: 8,
    cols: 5,
    cells: {
      A1: h('Élève'),
      B1: h('Points'),
      C1: h('Épreuves'),
      D1: h('Moyenne'),
      A2: 'Léa',
      B2: 45,
      C2: 5,
      D2: '=B2/C2',
      A3: 'Hugo',
      B3: 38,
      C3: 4,
      D3: '=B3/C3',
      A4: 'Inès',
      B4: 52,
      C4: 4,
      D4: '=B4/C4',
    },
    locked: ['A1:D4'],
  };
}

/** January sales on Feuil1 and a summary sheet that reads them. */
export function classeur(): SheetSpec {
  return {
    ...fournitures(),
    extraSheets: [
      {
        name: 'Bilan',
        rows: 6,
        cols: 4,
        cells: { A1: h('Total de janvier'), A2: '=Feuil1!B6' },
        locked: [],
      },
    ],
  };
}
