import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6];

const CATALOGUE: [string, string, number][] = [
  ['R-30', 'Agrafeuse', 14.9],
  ['R-12', 'Classeur', 3.5],
  ['R-47', 'Feutres', 6.2],
  ['R-05', 'Ramette', 4.75],
  ['R-21', 'Trieur', 9.9],
  ['R-38', 'Calculatrice', 19],
];

const TARIF = (r: number) => `=VLOOKUP(A${r},$E$2:$G$7,3,FALSE)`;

export const tarifProduit: Exercise = {
  type: 'formula',
  id: 'tarif-produit',
  title: 'Le prix d’une référence',
  instructions:
    'En {cell:B2}, avec {fn:VLOOKUP}, cherche en correspondance exacte le prix de la référence de {cell:A2} dans le catalogue {cell:E2:G7}. Recopie jusqu’en {cell:B6}.',
  sheet: {
    rows: 9,
    cols: 7,
    cells: {
      A1: h('Référence'),
      B1: h('Prix'),
      E1: h('Réf.'),
      F1: h('Article'),
      G1: h('Prix'),
      ...Object.fromEntries(R.map((r, i) => [`A${r}`, ['R-47', 'R-12', 'R-38', 'R-05', 'R-30'][i]!])),
      ...Object.fromEntries(
        CATALOGUE.flatMap(([ref, art, prix], i) => [
          [`E${i + 2}`, ref],
          [`F${i + 2}`, art],
          [`G${i + 2}`, { v: prix, format: 'currency' as const }],
        ]),
      ),
    },
    formats: { 'B2:B6': 'currency' },
    columnWidths: { F: 110 },
    locked: ['A1:B1', 'A2:A6', 'E1:G7'],
  },
  target: 'B2:B6',
  expected: { formula: TARIF(2) },
  rules: { requireFunctions: ['VLOOKUP'], perturb: [{ set: { A3: 'R-21', G4: 7 } }] },
  hints: [
    'Le tableau commence par la colonne des références : {cell:E2:G7}. Le prix est sa 3e colonne.',
    'Sans 4e argument, la recherche est approchée et peut se tromper sur un catalogue non trié : ajoute {bool:false}.',
  ],
  solution: {
    explanation: `{f:${TARIF(2)}} : {bool:false} demande une correspondance exacte, et les $ gardent le catalogue fixe.`,
    apply: [
      { set: Object.fromEntries(R.map((r) => [`B${r}`, { v: TARIF(r), format: 'currency' as const }])) },
    ],
  },
};

export const defautApproche: Exercise = {
  type: 'quiz',
  id: 'defaut-approche',
  title: 'Le 4e argument oublié',
  question: 'Que fait {f:=VLOOKUP(A2,$E$2:$G$7,3)} sur un catalogue non trié ?',
  choices: [
    {
      id: 'a',
      label: 'Une recherche exacte, comme avec {bool:false}',
      feedback: 'Sans 4e argument, Excel prend {bool:true} : la recherche approchée.',
    },
    { id: 'b', label: 'Une recherche approchée, qui peut renvoyer une mauvaise ligne sans erreur' },
    {
      id: 'c',
      label: 'Toujours {err:NA}',
      feedback: 'Il n’y a pas forcément d’erreur, c’est bien le danger.',
    },
  ],
  correct: ['b'],
  hints: ['Quelle est la valeur par défaut du 4e argument ?'],
  solution: {
    explanation:
      'Par défaut, le 4e argument vaut {bool:true} : recherche approchée, prévue pour un tableau trié. Sur un tableau non trié, le résultat peut être faux sans prévenir.',
  },
};

const ZONE = (r: number) => `=HLOOKUP(B${r},$E$1:$H$2,2,FALSE)`;

export const fraisZone: Exercise = {
  type: 'formula',
  id: 'frais-zone',
  title: 'Un barème horizontal',
  instructions:
    'Le barème {cell:E1:H2} donne le tarif de chaque zone, en ligne. En {cell:C2}, avec {fn:HLOOKUP}, renvoie le tarif de la zone du colis. Recopie jusqu’en {cell:C6}.',
  sheet: {
    rows: 8,
    cols: 8,
    cells: {
      A1: h('Colis'),
      B1: h('Zone'),
      C1: h('Tarif'),
      E1: 'A',
      F1: 'B',
      G1: 'C',
      H1: 'D',
      E2: { v: 5, format: 'currency' },
      F2: { v: 8.5, format: 'currency' },
      G2: { v: 12, format: 'currency' },
      H2: { v: 18, format: 'currency' },
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, `P-${51 + i}`],
          [`B${r}`, ['C', 'A', 'D', 'B', 'C'][i]!],
        ]),
      ),
    },
    formats: { 'C2:C6': 'currency' },
    locked: ['A1:C1', 'A2:B6', 'E1:H2'],
  },
  target: 'C2:C6',
  expected: { formula: ZONE(2) },
  rules: { requireFunctions: ['HLOOKUP'], perturb: [{ set: { B3: 'D', F2: 9 } }] },
  hints: [
    'La ligne 1 du barème contient les zones, la ligne 2 les tarifs.',
    '{f:=HLOOKUP(B2,$E$1:$H$2,2,FALSE)}',
  ],
  solution: {
    explanation: `{f:${ZONE(2)}} : la 2e ligne du barème, pour la colonne de la zone.`,
    apply: [
      { set: Object.fromEntries(R.map((r) => [`C${r}`, { v: ZONE(r), format: 'currency' as const }])) },
    ],
  },
};

export const versLaGauche: Exercise = {
  type: 'quiz',
  id: 'vers-la-gauche',
  title: 'Chercher vers la gauche',
  question:
    'Les noms sont en colonne A et les matricules en colonne C. Peux-tu retrouver un nom à partir d’un matricule avec {fn:VLOOKUP}, sans réorganiser le tableau ?',
  choices: [
    {
      id: 'a',
      label: 'Oui, avec un numéro de colonne négatif',
      feedback: 'Un numéro inférieur à 1 donne {err:VALUE}.',
    },
    { id: 'b', label: 'Pas directement : il faut {fn:XLOOKUP} ou {fn:INDEX} avec {fn:MATCH}' },
    {
      id: 'c',
      label: 'Oui, avec {bool:true} en 4e argument',
      feedback: 'Le 4e argument règle l’exactitude, pas le sens.',
    },
  ],
  correct: ['b'],
  hints: ['Dans quelle colonne {fn:VLOOKUP} cherche-t-elle ?'],
  solution: {
    explanation:
      '{fn:VLOOKUP} cherche toujours dans la première colonne du tableau et renvoie une colonne à sa droite. Pour aller à gauche : {fn:XLOOKUP}, ou {fn:INDEX} avec {fn:MATCH}.',
  },
};

export const colonneTropGrande: Exercise = {
  type: 'quiz',
  id: 'colonne-trop-grande',
  title: 'Une colonne de trop',
  question: 'Que renvoie {f:=VLOOKUP("R-12",E2:G7,4,FALSE)}, si le tableau {cell:E2:G7} n’a que 3 colonnes ?',
  choices: [
    {
      id: 'a',
      label: '{err:NA}',
      feedback: 'La référence est trouvée : c’est la colonne qui pose problème.',
    },
    { id: 'b', label: '{err:REF}' },
    { id: 'c', label: '{err:VALUE}', feedback: '{err:VALUE} correspond à un numéro inférieur à 1.' },
  ],
  correct: ['b'],
  hints: ['La 4e colonne existe-t-elle dans le tableau ?'],
  solution: { explanation: 'La colonne 4 n’existe pas dans un tableau de 3 colonnes : {err:REF}.' },
};

const REMISE = (r: number) => `=VLOOKUP(B${r},$E$2:$F$5,2,TRUE)`;

export const remiseTranche: Exercise = {
  type: 'challenge',
  id: 'remise-tranche',
  title: 'Cas réel : la remise par tranche',
  context:
    'La remise dépend du montant de la commande : 0 % en dessous de {num:500} €, 5 % à partir de {num:500} €, 8 % à partir de {num:1000} €, 12 % à partir de {num:2000} €. Le barème {cell:E2:F5} est trié par seuil croissant.',
  sheet: {
    rows: 8,
    cols: 6,
    cells: {
      A1: h('Client'),
      B1: h('Montant'),
      C1: h('Remise'),
      E1: h('À partir de'),
      F1: h('Remise'),
      E2: { v: 0, format: 'currency' },
      E3: { v: 500, format: 'currency' },
      E4: { v: 1000, format: 'currency' },
      E5: { v: 2000, format: 'currency' },
      F2: { v: 0, format: 'percent' },
      F3: { v: 0.05, format: 'percent' },
      F4: { v: 0.08, format: 'percent' },
      F5: { v: 0.12, format: 'percent' },
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, ['Atelier Lune', 'Brico+', 'Café Sol', 'Dupont SA', 'Épicerie Max'][i]!],
          [`B${r}`, { v: [740, 2500, 120, 1000, 1999][i]!, format: 'currency' as const }],
        ]),
      ),
    },
    formats: { 'C2:C6': 'percent' },
    columnWidths: { A: 110, E: 100 },
    locked: ['A1:C1', 'A2:B6', 'E1:F5'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:C2:C6}, avec {fn:VLOOKUP} en recherche approchée, renvoie la remise de chaque commande.',
      target: 'C2:C6',
      expected: { formula: REMISE(2) },
      rules: { requireFunctions: ['VLOOKUP'], perturb: [{ set: { B4: 500, F4: 0.1 } }] },
      hints: [
        'Ici, la recherche approchée est voulue : elle prend le plus grand seuil inférieur ou égal au montant.',
        '{f:=VLOOKUP(B2,$E$2:$F$5,2,TRUE)}',
      ],
    },
    {
      kind: 'answer',
      question: 'Quelle remise obtient Épicerie Max, en % (écris seulement le nombre) ?',
      answer: 8,
      hints: ['{num:1999} € est au-dessus de {num:1000} € mais sous {num:2000} €.'],
    },
  ],
  hints: ['Le barème est trié : c’est le cas où la recherche approchée est utile.'],
  solution: {
    explanation: `{f:${REMISE(2)}} : {num:740} € donne 5 %, {num:2500} € donne 12 %, {num:120} € donne 0 %, {num:1000} € tout juste donne 8 %, {num:1999} € donne 8 %.`,
    apply: [
      { set: Object.fromEntries(R.map((r) => [`C${r}`, { v: REMISE(r), format: 'percent' as const }])) },
    ],
  },
};
