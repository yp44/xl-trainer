import type { CellSpec, SheetSpec } from '@sdk/sheet';

export const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin'];
export const VENTES = [1250, 980, 1420, 1105, 1630, 1565];

/** A1:B7 = months and sales, A8 = "Total". */
export function ventesSemestre(): SheetSpec {
  const cells: Record<string, CellSpec> = {
    A1: { v: 'Mois', bold: true },
    B1: { v: 'Ventes', bold: true },
    A8: { v: 'Total', bold: true },
  };
  MOIS.forEach((m, i) => {
    cells[`A${i + 2}`] = m;
    cells[`B${i + 2}`] = { v: VENTES[i]!, format: 'currency' };
  });
  return { rows: 10, cols: 4, cells, locked: ['A1:B7', 'A8'] };
}

/** A1:B7 = students and grades; one student is absent (text in the grades). */
export function notesClasse(): SheetSpec {
  const eleves: [string, number | string][] = [
    ['Alice', 14],
    ['Bilal', 9],
    ['Chloé', 'absent'],
    ['David', 17],
    ['Emma', 12],
    ['Farid', 11],
  ];
  const cells: Record<string, CellSpec> = { A1: { v: 'Élève', bold: true }, B1: { v: 'Note', bold: true } };
  eleves.forEach(([n, note], i) => {
    cells[`A${i + 2}`] = n;
    cells[`B${i + 2}`] = note;
  });
  return { rows: 10, cols: 5, cells, locked: ['A1:B7'] };
}
