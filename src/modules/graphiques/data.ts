import type { ChartSpec } from '@sdk/charts';
import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

export const MOIS = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin'];
export const NORD = [42, 38, 51, 47, 55, 60];
export const SUD = [35, 40, 37, 44, 41, 52];

/** A1 title, row 2 empty, A3:B9 months and sales, row 10 the total. */
export function ventesMensuelles(): SheetSpec {
  return {
    name: 'Ventes',
    rows: 12,
    cols: 6,
    cells: {
      A1: h('Ventes 2026 (milliers d’euros)'),
      A3: h('Mois'),
      B3: h('Ventes'),
      ...Object.fromEntries(
        MOIS.flatMap((m, i) => [
          [`A${i + 4}`, m],
          [`B${i + 4}`, NORD[i]!],
        ]),
      ),
      A10: h('Total'),
      B10: '=SUM(B4:B9)',
    },
    columnWidths: { A: 120 },
    locked: ['A1:F12'],
  };
}

/** A1:D7: months, sales in the North and the South, then a comment column. */
export function deuxRegions(): SheetSpec {
  const notes: Record<number, string> = { 2: 'Promotion', 5: 'Nouveau magasin' };
  return {
    name: 'Régions',
    rows: 10,
    cols: 6,
    cells: {
      A1: h('Mois'),
      B1: h('Nord'),
      C1: h('Sud'),
      D1: h('Commentaire'),
      ...Object.fromEntries(
        MOIS.flatMap((m, i) => [
          [`A${i + 2}`, m],
          [`B${i + 2}`, NORD[i]!],
          [`C${i + 2}`, SUD[i]!],
          ...(notes[i] ? [[`D${i + 2}`, notes[i]!]] : []),
        ]),
      ),
    },
    columnWidths: { D: 140 },
    locked: ['A1:F10'],
  };
}

export const HISTOGRAMME: ChartSpec = {
  type: 'column',
  title: 'Histogramme : comparer des catégories',
  categories: MOIS.slice(0, 3),
  series: [
    { name: 'Nord', values: NORD.slice(0, 3) },
    { name: 'Sud', values: SUD.slice(0, 3) },
  ],
};

export const COURBE: ChartSpec = {
  type: 'line',
  title: 'Courbe : suivre une évolution',
  categories: MOIS,
  series: [{ name: 'Nord', values: NORD }],
};

export const SECTEURS: ChartSpec = {
  type: 'pie',
  title: 'Secteurs : les parts d’un total',
  categories: ['Loyer', 'Courses', 'Transport', 'Loisirs'],
  series: [{ name: 'Budget', values: [700, 400, 200, 100] }],
};

export const BARRES: ChartSpec = {
  type: 'bar',
  title: 'Barres : des libellés longs',
  categories: ['Clermont-Ferrand', 'Boulogne-Billancourt', 'Aix-en-Provence'],
  series: [{ name: 'Clients', values: [320, 410, 275] }],
};

export const NUAGE: ChartSpec = {
  type: 'scatter',
  title: 'Nuage de points : relier deux mesures',
  categories: [],
  series: [{ name: 'Note', values: [8, 10, 11, 13, 14, 17], x: [1, 2, 3, 4, 5, 6] }],
  xTitle: 'Heures de révision',
  yTitle: 'Note /20',
};

/** The same two values, with an axis that starts at 95: the difference looks huge. */
export const AXE_TRONQUE: ChartSpec = {
  type: 'column',
  title: 'Satisfaction des clients (%)',
  categories: ['Magasin A', 'Magasin B'],
  series: [{ name: 'Satisfaits', values: [96, 99] }],
  axisMin: 95,
  axisMax: 100,
};

export const AXE_COMPLET: ChartSpec = {
  ...AXE_TRONQUE,
  title: 'Les mêmes données, axe à partir de 0',
  axisMin: 0,
};
