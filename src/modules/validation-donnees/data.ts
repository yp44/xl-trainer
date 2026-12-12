import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

export const ELEVES = ['Alice', 'Bilal', 'Chloé', 'David', 'Emma', 'Farid', 'Gaëlle', 'Hugo'];
export const STATUTS = ['Présent', 'Absent', 'Excusé', 'En retard'];

/**
 * A2:A9 pupils; B note /20, C photo authorisation (Oui/Non), D status, E date the work was handed
 * in: all empty, to be filled in. G2:G5: the list of statuses.
 */
export function classe(): SheetSpec {
  return {
    name: 'Classe',
    rows: 12,
    cols: 8,
    cells: {
      A1: h('Élève'),
      B1: h('Note /20'),
      C1: h('Photo autorisée'),
      D1: h('Statut'),
      E1: h('Rendu le'),
      G1: h('Statuts'),
      ...Object.fromEntries(ELEVES.map((n, i) => [`A${i + 2}`, n])),
      ...Object.fromEntries(STATUTS.map((s, i) => [`G${i + 2}`, s])),
    },
    columnWidths: { A: 80, B: 80, C: 120 },
    formats: { 'E2:E9': 'date' },
    locked: ['A1:E1', 'A2:A9', 'G1:G5'],
  };
}
