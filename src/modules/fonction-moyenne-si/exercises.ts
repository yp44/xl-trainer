import type { Exercise } from '@sdk/exercises';
import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

const SCORES: [string, string, string, number][] = [
  ['Alice', 'Bleue', 'Junior', 14],
  ['Bruno', 'Rouge', 'Senior', 11],
  ['Chloé', 'Bleue', 'Senior', 17],
  ['David', 'Verte', 'Junior', 9],
  ['Emma', 'Rouge', 'Junior', 15],
  ['Farid', 'Bleue', 'Junior', 12],
  ['Gaëlle', 'Verte', 'Senior', 16],
  ['Hugo', 'Rouge', 'Senior', 13],
];

/** Quiz scores in A1:D9, with extra cells on the right. */
function scoresSheet(
  extra: Record<string, CellSpec | string | number>,
  locked: string[],
  formats = {},
): SheetSpec {
  return {
    rows: 11,
    cols: 8,
    cells: {
      A1: h('Joueur'),
      B1: h('Équipe'),
      C1: h('Niveau'),
      D1: h('Score'),
      ...Object.fromEntries(
        SCORES.flatMap(([j, e, n, s], i) => [
          [`A${i + 2}`, j],
          [`B${i + 2}`, e],
          [`C${i + 2}`, n],
          [`D${i + 2}`, s],
        ]),
      ),
      ...extra,
    },
    formats,
    columnWidths: { F: 110, G: 110 },
    locked: ['A1:D9', ...locked],
  };
}

const MOY = (r: number) => `=AVERAGEIF($B$2:$B$9,F${r},$D$2:$D$9)`;

export const moyenneEquipe: Exercise = {
  type: 'formula',
  id: 'moyenne-equipe',
  title: 'La moyenne de chaque équipe',
  instructions:
    'En {cell:G2}, avec {fn:AVERAGEIF}, calcule le score moyen de l’équipe écrite en {cell:F2}, puis recopie jusqu’en {cell:G4}.',
  sheet: scoresSheet(
    { F1: h('Équipe'), G1: h('Moyenne'), F2: 'Bleue', F3: 'Rouge', F4: 'Verte' },
    ['F1:G1', 'F2:F4'],
    {
      'G2:G4': 'number',
    },
  ),
  target: 'G2:G4',
  expected: { formula: MOY(2) },
  rules: { requireFunctions: ['AVERAGEIF'], perturb: [{ set: { B2: 'Verte', D9: 20 } }] },
  hints: [
    'Comme pour {fn:SUMIF} : la plage testée (les équipes) d’abord, la plage des scores en dernier.',
    'D’abord la plage des équipes, puis l’équipe cherchée, enfin la plage des scores, avec des $ sur les plages.',
  ],
  solution: {
    explanation: `{f:${MOY(2)}} : Bleue {num:14.33}, Rouge {num:13}, Verte {num:12.5}.`,
    apply: [
      { set: Object.fromEntries([2, 3, 4].map((r) => [`G${r}`, { v: MOY(r), format: 'number' as const }])) },
    ],
  },
};

export const aucuneEquipe: Exercise = {
  type: 'quiz',
  id: 'aucune-equipe',
  title: 'Une équipe sans joueur',
  question: 'Aucun joueur n’est dans l’équipe « Jaune ». Que renvoie {f:=AVERAGEIF(B2:B9,"Jaune",D2:D9)} ?',
  choices: [
    { id: 'a', label: '{num:0}', feedback: 'C’est le cas de {fn:SUMIF}, pas d’une moyenne.' },
    { id: 'b', label: '{err:DIV0}' },
    { id: 'c', label: '{err:NA}' },
  ],
  correct: ['b'],
  hints: ['Une moyenne divise une somme par un nombre de lignes. Combien de lignes ici ?'],
  solution: {
    explanation:
      'Aucune ligne : la moyenne divise par 0, d’où {err:DIV0}. {fn:IFERROR} peut afficher autre chose.',
  },
};

const MOY_ENS = '=AVERAGEIFS(D2:D9,B2:B9,G1,C2:C9,G2)';

export const moyenneEquipeNiveau: Exercise = {
  type: 'formula',
  id: 'moyenne-equipe-niveau',
  title: 'Deux critères',
  instructions:
    'En {cell:G3}, avec {fn:AVERAGEIFS}, calcule le score moyen des joueurs de l’équipe de {cell:G1} et du niveau de {cell:G2}.',
  sheet: scoresSheet(
    { F1: h('Équipe'), G1: 'Bleue', F2: h('Niveau'), G2: 'Junior', F3: h('Moyenne') },
    ['F1:F3', 'G1:G2'],
    { G3: 'number' },
  ),
  target: 'G3',
  expected: { formula: MOY_ENS },
  rules: { requireFunctions: ['AVERAGEIFS'], perturb: [{ set: { G1: 'Rouge', G2: 'Senior' } }] },
  hints: ['La plage des scores en premier, puis une paire plage-critère par condition.'],
  solution: {
    explanation: `{f:${MOY_ENS}} : Alice 14 et Farid 12, soit 13.`,
    apply: [{ set: { G3: { v: MOY_ENS, format: 'number' } } }],
  },
};

const MAXI = (r: number) => `=MAXIFS($D$2:$D$9,$B$2:$B$9,F${r})`;
const MINI = (r: number) => `=MINIFS($D$2:$D$9,$B$2:$B$9,F${r})`;

export const meilleureNote: Exercise = {
  type: 'challenge',
  id: 'meilleure-note',
  title: 'Le meilleur et le moins bon',
  context: 'Pour chaque équipe de {cell:F2:F4}, on veut le meilleur et le moins bon score.',
  sheet: scoresSheet(
    { F1: h('Équipe'), G1: h('Meilleur'), H1: h('Moins bon'), F2: 'Bleue', F3: 'Rouge', F4: 'Verte' },
    ['F1:H1', 'F2:F4'],
  ),
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:G2:G4}, avec {fn:MAXIFS}, calcule le meilleur score de l’équipe de la colonne F.',
      target: 'G2:G4',
      expected: { formula: MAXI(2) },
      rules: { requireFunctions: ['MAXIFS'], perturb: [{ set: { B2: 'Rouge', D2: 20, B5: 'Rouge' } }] },
      hints: ['{f:=MAXIFS($D$2:$D$9,$B$2:$B$9,F2)} : la plage des scores en premier.'],
    },
    {
      kind: 'formula',
      instructions:
        'En {cell:H2:H4}, avec {fn:MINIFS}, calcule le moins bon score de l’équipe de la colonne F.',
      target: 'H2:H4',
      expected: { formula: MINI(2) },
      rules: { requireFunctions: ['MINIFS'], perturb: [{ set: { B2: 'Verte', D2: 5, B5: 'Rouge' } }] },
      hints: ['{fn:MINIFS} s’écrit comme {fn:MAXIFS}.'],
    },
  ],
  hints: ['Les plages ne bougent pas quand tu recopies : pense aux $.'],
  solution: {
    explanation: `{f:${MAXI(2)}} et {f:${MINI(2)}}. Bleue : 17 et 12. Rouge : 15 et 11. Verte : 16 et 9.`,
    apply: [
      {
        set: Object.fromEntries(
          [2, 3, 4].flatMap((r) => [
            [`G${r}`, MAXI(r)],
            [`H${r}`, MINI(r)],
          ]),
        ),
      },
    ],
  },
};

export const maxSansLigne: Exercise = {
  type: 'quiz',
  id: 'max-sans-ligne',
  title: 'Un maximum sans ligne',
  question: 'Que renvoie {f:=MAXIFS(D2:D9,B2:B9,"Jaune")} si aucun joueur n’est dans l’équipe Jaune ?',
  choices: [
    { id: 'a', label: '{num:0}' },
    { id: 'b', label: '{err:DIV0}', feedback: 'Un maximum ne divise rien.' },
    { id: 'c', label: '{err:NA}', feedback: '{fn:MAXIFS} ne renvoie pas d’erreur dans ce cas.' },
  ],
  correct: ['a'],
  hints: ['Relis l’encadré de l’explication.'],
  solution: { explanation: 'Sans ligne correspondante, {fn:MAXIFS} renvoie 0.' },
};

const DELAIS: [string, string, number][] = [
  ['L-01', 'Rapide', 2],
  ['L-02', 'Éco', 6],
  ['L-03', 'Rapide', 1],
  ['L-04', 'Éco', 9],
  ['L-05', 'Standard', 4],
  ['L-06', 'Éco', 5],
  ['L-07', 'Rapide', 3],
  ['L-08', 'Standard', 4],
];

const DELAI_MOY = (r: number) => `=IFERROR(AVERAGEIF($B$2:$B$9,E${r},$C$2:$C$9),"-")`;

export const delaisLivraison: Exercise = {
  type: 'challenge',
  id: 'delais-livraison',
  title: 'Cas réel : les délais de livraison',
  context:
    'Chaque livraison de {cell:A1:C9} a une offre et un délai en jours. L’offre « Express » n’a encore rien livré.',
  sheet: {
    rows: 11,
    cols: 7,
    cells: {
      A1: h('Livraison'),
      B1: h('Offre'),
      C1: h('Jours'),
      E1: h('Offre'),
      F1: h('Délai moyen'),
      G1: h('Délai max'),
      E2: 'Rapide',
      E3: 'Standard',
      E4: 'Éco',
      E5: 'Express',
      ...Object.fromEntries(
        DELAIS.flatMap(([l, o, j], i) => [
          [`A${i + 2}`, l],
          [`B${i + 2}`, o],
          [`C${i + 2}`, j],
        ]),
      ),
    },
    formats: { 'F2:F5': 'number' },
    columnWidths: { F: 110, G: 100 },
    locked: ['A1:C9', 'E1:G1', 'E2:E5'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:F2:F5}, calcule le délai moyen de chaque offre. Une offre sans livraison doit afficher « - ».',
      target: 'F2:F5',
      expected: { formula: DELAI_MOY(2) },
      rules: { perturb: [{ set: { B9: 'Express' } }] },
      hints: ['{fn:AVERAGEIF} donne {err:DIV0} pour Express : entoure-la de {fn:IFERROR}.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:G2:G4}, calcule le délai le plus long de chaque offre.',
      target: 'G2:G4',
      expected: { formula: '=MAXIFS($C$2:$C$9,$B$2:$B$9,E2)' },
      rules: { perturb: [{ set: { C3: 1, C6: 7 } }] },
      hints: ['{f:=MAXIFS($C$2:$C$9,$B$2:$B$9,E2)}'],
    },
  ],
  hints: ['Les plages ne bougent pas quand tu recopies.'],
  solution: {
    explanation: `{f:${DELAI_MOY(2)}} : Rapide 2 jours, Standard 4, Éco {num:6.67}, Express « - ». Délais max : 3, 4 et 9 jours.`,
    apply: [
      {
        set: {
          ...Object.fromEntries([2, 3, 4, 5].map((r) => [`F${r}`, DELAI_MOY(r)])),
          ...Object.fromEntries([2, 3, 4].map((r) => [`G${r}`, `=MAXIFS($C$2:$C$9,$B$2:$B$9,E${r})`])),
        },
      },
    ],
  },
};
