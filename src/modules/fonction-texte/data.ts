import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
export const R = [2, 3, 4, 5, 6];

const ARTICLES: [string, number][] = [
  ['Cahier', 12.5],
  ['Stylo', 3],
  ['Agenda', 18.9],
  ['Classeur', 7.25],
  ['Sac', 42],
];

/** A2:B6: articles and prices; C: the label to build. */
export function prix(): SheetSpec {
  return {
    name: 'Prix',
    rows: 8,
    cols: 3,
    cells: {
      A1: h('Article'),
      B1: h('Prix'),
      C1: h('Étiquette'),
      ...Object.fromEntries(
        ARTICLES.flatMap(([a, p], i) => [
          [`A${i + 2}`, a],
          [`B${i + 2}`, { v: p, format: 'currency' }],
        ]),
      ),
    },
    columnWidths: { C: 170 },
    locked: ['A1:C1', 'A2:B6'],
  };
}

const LIVRAISONS: [string, string][] = [
  ['CMD-101', '2026-03-16'],
  ['CMD-102', '2026-03-21'],
  ['CMD-103', '2026-04-02'],
  ['CMD-104', '2026-05-01'],
  ['CMD-105', '2026-12-25'],
];

/** A2:B6: orders and delivery dates; C: the text to build. */
export function livraisons(title = 'Message'): SheetSpec {
  return {
    name: 'Livraisons',
    rows: 8,
    cols: 3,
    cells: {
      A1: h('Commande'),
      B1: h('Livraison'),
      C1: h(title),
      ...Object.fromEntries(
        LIVRAISONS.flatMap(([c, d], i) => [
          [`A${i + 2}`, c],
          [`B${i + 2}`, { v: d, format: 'date' }],
        ]),
      ),
    },
    columnWidths: { C: 220 },
    locked: ['A1:C1', 'A2:B6'],
  };
}
