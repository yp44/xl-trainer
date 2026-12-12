/**
 * Shared realistic datasets (docs/MODULE_SDK.md §8). Values are fixed (no randomness) so that
 * exercises and their tests are reproducible.
 */
import type { CellSpec, SheetSpec } from './sheet';

const REGIONS = ['Nord', 'Sud', 'Est', 'Ouest'];
const SELLERS = ['Camille', 'Lucas', 'Inès', 'Hugo', 'Léa', 'Nathan'];
const MONTHS = ['Janvier', 'Février', 'Mars'];
const AMOUNTS = [
  1250, 830, 2400, 615, 1780, 950, 3100, 420, 1340, 2210, 760, 1890, 505, 2650, 1120, 980, 1460, 2075, 690,
  1530,
];

/** Sales: A1:D(n+1) = Région, Vendeur, Mois, Montant. */
export function salesDataset({ rows = 9 }: { rows?: number } = {}): SheetSpec {
  const cells: Record<string, CellSpec> = {
    A1: { v: 'Région', bold: true },
    B1: { v: 'Vendeur', bold: true },
    C1: { v: 'Mois', bold: true },
    D1: { v: 'Montant', bold: true },
  };
  for (let i = 0; i < rows; i++) {
    const r = i + 2;
    cells[`A${r}`] = REGIONS[i % REGIONS.length]!;
    cells[`B${r}`] = SELLERS[(i * 5 + 1) % SELLERS.length]!;
    cells[`C${r}`] = MONTHS[Math.floor(i / Math.ceil(rows / MONTHS.length)) % MONTHS.length]!;
    cells[`D${r}`] = AMOUNTS[i % AMOUNTS.length]!;
  }
  return { rows: Math.max(rows + 4, 12), cols: 8, cells };
}

const STUDENTS = ['Alice', 'Bilal', 'Chloé', 'David', 'Emma', 'Farid', 'Gabrielle', 'Hamza', 'Jade', 'Karim'];
const GRADES = [
  [14, 12, 15],
  [9, 11, 8],
  [17, 15, 16],
  [11, 8, 12],
  [13, 16, 14],
  [7, 10, 9],
  [19, 17, 18],
  [12, 13, 10],
  [15, 9, 13],
  [10, 14, 11],
];

/** Grades out of 20: A1:D(n+1) = Élève, Maths, Français, Histoire. */
export function gradesDataset({ rows = 8 }: { rows?: number } = {}): SheetSpec {
  const cells: Record<string, CellSpec> = {
    A1: { v: 'Élève', bold: true },
    B1: { v: 'Maths', bold: true },
    C1: { v: 'Français', bold: true },
    D1: { v: 'Histoire', bold: true },
  };
  for (let i = 0; i < Math.min(rows, STUDENTS.length); i++) {
    const r = i + 2;
    cells[`A${r}`] = STUDENTS[i]!;
    GRADES[i]!.forEach((g, j) => (cells[`${'BCD'[j]}${r}`] = g));
  }
  return { rows: Math.max(rows + 4, 12), cols: 8, cells };
}

export const data = { salesDataset, gradesDataset };
