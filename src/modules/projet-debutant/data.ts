import type { CellSpec, SheetSpec } from '@sdk/sheet';

export type Poste = [nom: string, janvier: number, fevrier: number, mars: number];

export const POSTES: Poste[] = [
  ['Loyer', 750, 750, 750],
  ['Courses', 410, 365, 390],
  ['Transport', 85, 85, 110],
  ['Énergie', 95, 88, 72],
  ['Loisirs', 120, 60, 145],
  ['Assurance', 45, 45, 45],
];

const collator = new Intl.Collator('fr', { sensitivity: 'accent' });
export const POSTES_TRIES = [...POSTES].sort((a, b) => collator.compare(a[0], b[0]));

export const postesCells = (rows: Poste[]): Record<string, CellSpec> =>
  Object.fromEntries(
    rows.flatMap(([n, j, f, m], i) => [
      [`A${i + 2}`, n],
      [`B${i + 2}`, j],
      [`C${i + 2}`, f],
      [`D${i + 2}`, m],
    ]),
  );

/**
 * Budget A1:F7, totals in row 9. Row 8 stays empty so that sorting from a cell of the
 * table sorts only the six expense rows, as in Excel.
 */
export function budget(): SheetSpec {
  return {
    rows: 12,
    cols: 7,
    cells: {
      A1: { v: 'Poste', bold: true },
      B1: { v: 'Janvier', bold: true },
      C1: { v: 'Février', bold: true },
      D1: { v: 'Mars', bold: true },
      E1: { v: 'Total', bold: true },
      F1: { v: 'Part', bold: true },
      A9: { v: 'Total', bold: true },
      ...postesCells(POSTES),
    },
    columnWidths: { A: 100, B: 90, C: 90, D: 90, E: 100 },
    locked: ['A1:F1', 'A9'],
  };
}
