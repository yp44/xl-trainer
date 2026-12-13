import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

export const ARTICLES: [string, number, number][] = [
  ['Stylo', 12, 1.5],
  ['Cahier', 8, 3.2],
  ['Classeur', 5, 4.9],
  ['Règle', 10, 1.2],
  ['Trousse', 3, 7.5],
  ['Gomme', 15, 0.8],
];

/** A1:D7: Article, Qté, Prix, Montant (empty), sales of a stationery shop. F1: label of the total. */
export function ventes(): SheetSpec {
  return {
    name: 'Ventes',
    rows: 14,
    cols: 8,
    cells: {
      A1: h('Article'),
      B1: h('Qté'),
      C1: h('Prix'),
      D1: h('Montant'),
      F1: h('Total'),
      ...Object.fromEntries(
        ARTICLES.flatMap(([a, q, p], i) => [
          [`A${i + 2}`, a],
          [`B${i + 2}`, q],
          [`C${i + 2}`, p],
        ]),
      ),
    },
    formats: { 'C2:D9': 'currency', F2: 'currency' },
    locked: ['A1:D1', 'F1'],
  };
}

/** The same data as a table named Ventes. */
export function tableVentes(name = 'Ventes'): SheetSpec {
  return { ...ventes(), tables: [{ range: 'A1:D7', name }] };
}

/** Table Ventes with its calculated column Montant. */
export function tableCalculee(): SheetSpec {
  return {
    ...ventes(),
    tables: [{ range: 'A1:D7', name: 'Ventes', calculated: { Montant: '=[@Qté]*[@Prix]' } }],
  };
}
