import type { CellSpec, SheetSpec } from '@sdk/sheet';

export const VENDEURS: [saisie: string, region: string, ca: number][] = [
  ['  camille LAURENT', 'Nord', 12500],
  ['hugo petit ', 'Sud', 8900],
  ['INÈS   moreau', 'Est', 15200],
  ['nathan leroy', 'Ouest', 10000],
  [' léa GARNIER', 'Nord', 11800],
  ['farid  ben ali', 'Centre', 13400],
  ['emma roux', 'Sud', 10750],
  ['bilal   NOEL', 'Est', 7400],
];

export const TAUX: [string, number][] = [
  ['Nord', 0.04],
  ['Sud', 0.05],
  ['Est', 0.03],
  ['Ouest', 0.045],
];

const h = (v: string): CellSpec => ({ v, bold: true });

/** Sales A1:C9, results D to F, rate table H1:I5, summaries K, L and N. */
export function suivi(): SheetSpec {
  return {
    rows: 12,
    cols: 15,
    cells: {
      A1: h('Saisie'),
      B1: h('Région'),
      C1: h('CA'),
      D1: h('Vendeur'),
      E1: h('Taux'),
      F1: h('Commission'),
      H1: h('Région'),
      I1: h('Taux'),
      K1: h('Région'),
      L1: h('CA total'),
      N1: h('Primés'),
      ...Object.fromEntries(
        VENDEURS.flatMap(([s, r, ca], i) => [
          [`A${i + 2}`, s],
          [`B${i + 2}`, r],
          [`C${i + 2}`, { v: ca, format: 'currency' as const }],
        ]),
      ),
      ...Object.fromEntries(
        TAUX.flatMap(([r, t], i) => [
          [`H${i + 2}`, r],
          [`I${i + 2}`, { v: t, format: 'percent2' as const }],
        ]),
      ),
    },
    formats: { 'L2:L7': 'currency' },
    columnWidths: { A: 140, D: 130, F: 110, L: 110, N: 130 },
    locked: ['A1:F1', 'A2:C9', 'H1:I5', 'K1:L1', 'N1'],
  };
}
