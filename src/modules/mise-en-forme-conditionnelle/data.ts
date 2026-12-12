import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

export const NOTES: [string, number][] = [
  ['Alice', 14],
  ['Bilal', 8.5],
  ['Chloé', 10],
  ['David', 9],
  ['Emma', 17],
  ['Farid', 12],
  ['Gaëlle', 6],
  ['Hugo', 15.5],
];

/** A2:B9: pupils and their marks out of 20. */
export function notes(): SheetSpec {
  return {
    name: 'Notes',
    rows: 11,
    cols: 4,
    cells: {
      A1: h('Élève'),
      B1: h('Note /20'),
      ...Object.fromEntries(
        NOTES.flatMap(([n, v], i) => [
          [`A${i + 2}`, n],
          [`B${i + 2}`, v],
        ]),
      ),
    },
    locked: ['A1:B9'],
  };
}

export const STOCK: [string, string][] = [
  ['Cahier A4', 'En stock'],
  ['Stylo bleu', 'Rupture'],
  ['Classeur', 'En stock'],
  ['Agenda', 'Rupture partielle'],
  ['Trousse', 'Commandé'],
  ['Règle 30 cm', 'En stock'],
];

/** A2:B7: products and their stock status. */
export function stock(): SheetSpec {
  return {
    name: 'Stock',
    rows: 9,
    cols: 3,
    cells: {
      A1: h('Article'),
      B1: h('État du stock'),
      ...Object.fromEntries(
        STOCK.flatMap(([a, e], i) => [
          [`A${i + 2}`, a],
          [`B${i + 2}`, e],
        ]),
      ),
    },
    columnWidths: { B: 150 },
    locked: ['A1:B7'],
  };
}

export const TACHES: [string, string, string][] = [
  ['Devis client', 'Inès', 'En retard'],
  ['Réunion équipe', 'Marc', 'Terminé'],
  ['Mise à jour du site', 'Léa', 'En cours'],
  ['Facturation', 'Inès', 'En retard'],
  ['Inventaire', 'Paul', 'En cours'],
  ['Rapport mensuel', 'Marc', 'Terminé'],
  ['Commande fournitures', 'Léa', 'En retard'],
];

/** A2:C8: tasks, owner and status. */
export function taches(): SheetSpec {
  return {
    name: 'Tâches',
    rows: 10,
    cols: 4,
    cells: {
      A1: h('Tâche'),
      B1: h('Responsable'),
      C1: h('Statut'),
      ...Object.fromEntries(
        TACHES.flatMap(([t, r, s], i) => [
          [`A${i + 2}`, t],
          [`B${i + 2}`, r],
          [`C${i + 2}`, s],
        ]),
      ),
    },
    columnWidths: { A: 170 },
    locked: ['A1:C8'],
  };
}

/**
 * Marks with two rules on B2:B9, in the wrong order: « > 10 » (yellow) comes first, so the
 * « > 15 » rule (green) never shows.
 */
export function deuxRegles(): SheetSpec {
  return {
    ...notes(),
    conditional: [
      { range: 'B2:B9', kind: 'greaterThan', values: ['10'], style: 'jaune' },
      { range: 'B2:B9', kind: 'greaterThan', values: ['15'], style: 'vert' },
    ],
  };
}
