import type { Exercise } from '@sdk/exercises';
import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

const VENTES: [string, string, number][] = [
  ['Nord', 'Janvier', 1200],
  ['Sud', 'Janvier', 850],
  ['Nord', 'Février', 640],
  ['Est', 'Janvier', 1500],
  ['Sud', 'Février', 2100],
  ['Nord', 'Janvier', 980],
  ['Est', 'Février', 400],
  ['Sud', 'Janvier', 1050],
  ['Nord', 'Février', 1730],
];

/** Sales by region and month in A1:C10, with extra cells on the right. */
function ventesSheet(extra: Record<string, CellSpec | string | number>, locked: string[]): SheetSpec {
  return {
    rows: 12,
    cols: 7,
    cells: {
      A1: h('Région'),
      B1: h('Mois'),
      C1: h('Montant'),
      ...Object.fromEntries(
        VENTES.flatMap(([r, m, v], i) => [
          [`A${i + 2}`, r],
          [`B${i + 2}`, m],
          [`C${i + 2}`, { v, format: 'currency' as const }],
        ]),
      ),
      ...extra,
    },
    formats: { 'F1:F6': 'currency' },
    columnWidths: { C: 100, E: 110, F: 110 },
    locked: ['A1:C10', ...locked],
  };
}

const PAR_REGION = (r: number) => `=SUMIF($A$2:$A$10,E${r},$C$2:$C$10)`;

export const caParRegion: Exercise = {
  type: 'formula',
  id: 'ca-par-region',
  title: 'Le chiffre d’affaires par région',
  instructions:
    'En {cell:F2}, avec {fn:SUMIF}, additionne les montants de la région écrite en {cell:E2}, puis recopie jusqu’en {cell:F4}.',
  sheet: ventesSheet({ E1: h('Région'), F1: h('Total'), E2: 'Nord', E3: 'Sud', E4: 'Est' }, [
    'E1:F1',
    'E2:E4',
  ]),
  target: 'F2:F4',
  expected: { formula: PAR_REGION(2) },
  rules: { requireFunctions: ['SUMIF'], perturb: [{ set: { A2: 'Est', C10: 500 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=SUMIF($C$2:$C$10,E2,$A$2:$A$10)',
      message:
        'Dans {fn:SUMIF}, la plage testée vient d’abord (les régions), la plage à additionner en dernier (les montants).',
    },
  ],
  hints: [
    'Dans {fn:SUMIF} : d’abord la plage des régions, puis la région cherchée, enfin la plage des montants.',
    'Les deux plages ne doivent pas bouger : {f:$A$2:$A$10} et {f:$C$2:$C$10}.',
  ],
  solution: {
    explanation: `{f:${PAR_REGION(2)}} : Nord {num:4550} €, Sud {num:4000} €, Est {num:1900} €.`,
    apply: [
      {
        set: Object.fromEntries(
          [2, 3, 4].map((r) => [`F${r}`, { v: PAR_REGION(r), format: 'currency' as const }]),
        ),
      },
    ],
  },
};

export const grosMontants: Exercise = {
  type: 'formula',
  id: 'gros-montants',
  title: 'Les grosses ventes',
  instructions: 'En {cell:F1}, avec {fn:SUMIF}, additionne les montants supérieurs à {num:1000} €.',
  sheet: ventesSheet({ E1: h('> 1 000 €') }, ['E1']),
  target: 'F1',
  expected: { formula: '=SUMIF(C2:C10,">1000")' },
  rules: { requireFunctions: ['SUMIF'], perturb: [{ set: { C3: 1000, C8: 1001 } }] },
  hints: ['Sans troisième argument, la plage testée est celle qu’on additionne.'],
  solution: {
    explanation:
      '{f:=SUMIF(C2:C10,">1000")} : {num:1200} + {num:1500} + {num:2100} + {num:1050} + {num:1730} = {num:7580} €.',
    apply: [{ set: { F1: { v: '=SUMIF(C2:C10,">1000")', format: 'currency' } } }],
  },
};

export const aucuneLigne: Exercise = {
  type: 'quiz',
  id: 'aucune-ligne',
  title: 'Aucune ligne trouvée',
  question:
    'Aucune vente de la colonne A n’est de la région « Ouest ». Que renvoie {f:=SUMIF(A2:A10,"Ouest",C2:C10)} ?',
  choices: [
    { id: 'a', label: '{num:0}' },
    { id: 'b', label: '{err:NA}', feedback: 'Ce n’est pas une recherche : une somme vide vaut 0.' },
    { id: 'c', label: '{err:DIV0}', feedback: 'Il n’y a pas de division dans une somme.' },
  ],
  correct: ['a'],
  hints: ['Que vaut la somme d’aucun nombre ?'],
  solution: {
    explanation:
      'Aucune ligne ne correspond : la somme vaut 0. Vérifie l’orthographe du critère si tu ne t’y attendais pas.',
  },
};

const REGION_MOIS = '=SUMIFS(C2:C10,A2:A10,F1,B2:B10,F2)';

export const regionMois: Exercise = {
  type: 'formula',
  id: 'region-mois',
  title: 'Une région et un mois',
  instructions:
    'En {cell:F3}, avec {fn:SUMIFS}, additionne les montants de la région de {cell:F1} pour le mois de {cell:F2}.',
  sheet: (() => {
    const s = ventesSheet({ E1: h('Région'), F1: 'Nord', E2: h('Mois'), F2: 'Janvier', E3: h('Total') }, [
      'E1:E3',
      'F1:F2',
    ]);
    return { ...s, formats: { F3: 'currency' } };
  })(),
  target: 'F3',
  expected: { formula: REGION_MOIS },
  rules: { requireFunctions: ['SUMIFS'], perturb: [{ set: { F1: 'Sud', F2: 'Février' } }] },
  hints: [
    'La plage à additionner vient en premier : {f:C2:C10}.',
    'Puis une paire par critère : la plage {cell:A2:A10} avec {cell:F1}, et la plage {cell:B2:B10} avec {cell:F2}.',
  ],
  solution: {
    explanation: `{f:${REGION_MOIS}} : {num:1200} + {num:980} = {num:2180} € pour le Nord en janvier.`,
    apply: [{ set: { F3: { v: REGION_MOIS, format: 'currency' } } }],
  },
};

export const ordreArguments: Exercise = {
  type: 'quiz',
  id: 'ordre-arguments',
  title: 'L’ordre des arguments',
  question: 'Quelle formule additionne les montants (C) des ventes du Nord (A) ?',
  choices: [
    { id: 'a', label: '{f:=SUMIF(A2:A10,"Nord",C2:C10)}' },
    { id: 'b', label: '{f:=SUMIFS(C2:C10,A2:A10,"Nord")}' },
    {
      id: 'c',
      label: '{f:=SUMIFS(A2:A10,"Nord",C2:C10)}',
      feedback: 'Dans {fn:SUMIFS}, la plage à additionner vient en premier.',
    },
    {
      id: 'd',
      label: '{f:=SUMIF(C2:C10,"Nord",A2:A10)}',
      feedback: 'Dans {fn:SUMIF}, la plage testée vient en premier.',
    },
  ],
  multiple: true,
  correct: ['a', 'b'],
  hints: ['Deux réponses sont justes.'],
  solution: {
    explanation:
      '{fn:SUMIF} : plage testée, critère, plage à additionner. {fn:SUMIFS} : plage à additionner d’abord.',
  },
};

const FRAIS: [string, string, number, string][] = [
  ['Marc', 'Repas', 32.5, 'Validé'],
  ['Inès', 'Transport', 120, 'Validé'],
  ['Marc', 'Transport', 86, 'En attente'],
  ['Léo', 'Repas', 18.9, 'Validé'],
  ['Inès', 'Repas', 41, 'Refusé'],
  ['Marc', 'Repas', 27, 'Validé'],
  ['Léo', 'Hôtel', 145, 'Validé'],
  ['Inès', 'Hôtel', 98, 'En attente'],
];

export const notesFrais: Exercise = {
  type: 'challenge',
  id: 'notes-frais',
  title: 'Cas réel : les notes de frais',
  context:
    'Le service comptable reçoit les notes de frais de {cell:A1:D9} et ne rembourse que les notes « Validé ».',
  sheet: {
    rows: 11,
    cols: 7,
    cells: {
      A1: h('Salarié'),
      B1: h('Type'),
      C1: h('Montant'),
      D1: h('État'),
      F1: h('Salarié'),
      F2: 'Marc',
      F3: 'Inès',
      F4: 'Léo',
      G1: h('Remboursé'),
      ...Object.fromEntries(
        FRAIS.flatMap(([s, t, m, e], i) => [
          [`A${i + 2}`, s],
          [`B${i + 2}`, t],
          [`C${i + 2}`, { v: m, format: 'currency' as const }],
          [`D${i + 2}`, e],
        ]),
      ),
    },
    formats: { 'G2:G4': 'currency' },
    columnWidths: { D: 100, G: 110 },
    locked: ['A1:D9', 'F1:G1', 'F2:F4'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:G2:G4}, avec {fn:SUMIFS}, additionne les montants « Validé » du salarié de la colonne F.',
      target: 'G2:G4',
      expected: { formula: '=SUMIFS($C$2:$C$9,$A$2:$A$9,F2,$D$2:$D$9,"Validé")' },
      rules: { requireFunctions: ['SUMIFS'], perturb: [{ set: { D4: 'Validé', A2: 'Léo' } }] },
      hints: ['{f:=SUMIFS($C$2:$C$9,$A$2:$A$9,F2,$D$2:$D$9,"Validé")}'],
    },
    {
      kind: 'answer',
      question: 'Combien Marc se fait-il rembourser, en euros ?',
      answer: 59.5,
      hints: ['Ses notes validées : 32,50 € et 27 €.'],
    },
  ],
  hints: ['Deux critères : le salarié et l’état.'],
  solution: {
    explanation:
      '{f:=SUMIFS($C$2:$C$9,$A$2:$A$9,F2,$D$2:$D$9,"Validé")} : Marc {num:59.5} €, Inès {num:120} €, Léo {num:163.9} €.',
    apply: [
      {
        set: Object.fromEntries(
          [2, 3, 4].map((r) => [
            `G${r}`,
            { v: `=SUMIFS($C$2:$C$9,$A$2:$A$9,F${r},$D$2:$D$9,"Validé")`, format: 'currency' as const },
          ]),
        ),
      },
    ],
  },
};
