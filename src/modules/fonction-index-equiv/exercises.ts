import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

const CLASSEMENT: [string, number][] = [
  ['Nadia', 1840],
  ['Louis', 1795],
  ['Emma', 1720],
  ['Karim', 1690],
  ['Zoé', 1655],
  ['Tom', 1610],
];

const classementCells = Object.fromEntries(
  CLASSEMENT.flatMap(([n, p], i) => [
    [`A${i + 2}`, n],
    [`B${i + 2}`, p],
  ]),
);

export const nieme: Exercise = {
  type: 'formula',
  id: 'nieme',
  title: 'Le joueur à un rang donné',
  instructions:
    'Le classement {cell:A2:B7} est trié. En {cell:E2}, avec {fn:INDEX}, renvoie le nom du joueur classé au rang écrit en {cell:E1}.',
  sheet: {
    rows: 9,
    cols: 5,
    cells: { A1: h('Joueur'), B1: h('Points'), D1: h('Rang'), E1: 3, D2: h('Joueur'), ...classementCells },
    locked: ['A1:B7', 'D1:E1', 'D2'],
  },
  target: 'E2',
  expected: { formula: '=INDEX(A2:A7,E1)' },
  rules: {
    requireFunctions: ['INDEX'],
    forbidHardcodedNumbers: { allow: [1] },
    perturb: [{ set: { E1: 5 } }, { set: { E1: 1 } }],
  },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=INDEX(A1:A7,E1)',
      message: 'La position se compte depuis le début de la plage : commence la plage en A2, sous l’en-tête.',
    },
  ],
  hints: ['La plage des noms est {cell:A2:A7} ; la position est {cell:E1}.'],
  solution: {
    explanation: '{f:=INDEX(A2:A7,E1)} : la 3e cellule de {cell:A2:A7} est {cell:A4}, Emma.',
    apply: [{ set: { E2: '=INDEX(A2:A7,E1)' } }],
  },
};

export const indexHorsPlage: Exercise = {
  type: 'quiz',
  id: 'index-hors-plage',
  title: 'Une position trop grande',
  question: 'Que renvoie {f:=INDEX(A2:A7,8)} ?',
  choices: [
    { id: 'a', label: 'Une cellule vide', feedback: '{fn:INDEX} ne sort pas de sa plage.' },
    {
      id: 'b',
      label: '{err:NA}',
      feedback: 'Ce n’est pas une recherche : la position est hors de la plage.',
    },
    { id: 'c', label: '{err:REF}' },
  ],
  correct: ['c'],
  hints: ['{cell:A2:A7} contient combien de cellules ?'],
  solution: { explanation: 'A2:A7 n’a que 6 cellules : la position 8 donne {err:REF}.' },
};

export const positionClient: Exercise = {
  type: 'formula',
  id: 'rang-joueur',
  title: 'Le rang d’un joueur',
  instructions:
    'En {cell:E2}, avec {fn:MATCH} ou {fn:XMATCH}, renvoie le rang (la position dans le classement) du joueur écrit en {cell:E1}.',
  sheet: {
    rows: 9,
    cols: 5,
    cells: {
      A1: h('Joueur'),
      B1: h('Points'),
      D1: h('Joueur'),
      E1: 'Karim',
      D2: h('Rang'),
      ...classementCells,
    },
    locked: ['A1:B7', 'D1:E1', 'D2'],
  },
  target: 'E2',
  expected: { formula: '=MATCH(E1,A2:A7,0)' },
  rules: { perturb: [{ set: { E1: 'Louis' } }, { set: { E1: 'Tom' } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=MATCH(E1,A2:A7)',
      message:
        'Sans 3e argument, {fn:MATCH} fait une recherche approchée, prévue pour des données triées. Les noms ne le sont pas : ajoute 0.',
    },
  ],
  hints: [
    'Le 3e argument 0 demande une correspondance exacte.',
    '{f:=MATCH(E1,A2:A7,0)}, ou {f:=XMATCH(E1,A2:A7)}, exact par défaut.',
  ],
  solution: {
    explanation: '{f:=MATCH(E1,A2:A7,0)} : Karim est 4e. {f:=XMATCH(E1,A2:A7)} donne le même résultat.',
    apply: [{ set: { E2: '=MATCH(E1,A2:A7,0)' } }],
  },
};

export const equivDefaut: Exercise = {
  type: 'quiz',
  id: 'equiv-defaut',
  title: 'EQUIV sans 3e argument',
  question: '{cell:A1:A3} contient 10, 20 et 30. Que renvoie {f:=MATCH(25,A1:A3)} ?',
  choices: [
    { id: 'a', label: '{err:NA}', feedback: 'Sans 3e argument, la recherche n’est pas exacte.' },
    { id: 'b', label: '{num:2}' },
    { id: 'c', label: '{num:3}', feedback: 'Le type 1 prend la plus grande valeur inférieure ou égale.' },
  ],
  correct: ['b'],
  hints: ['Par défaut, le type vaut 1 : plus grande valeur inférieure ou égale.'],
  solution: {
    explanation: 'Le type 1 par défaut prend la plus grande valeur ≤ 25, soit 20, en position 2.',
  },
};

const PRODUITS: [string, string, number][] = [
  ['Stylo', 'P-01', 1.5],
  ['Cahier', 'P-02', 3.2],
  ['Règle', 'P-03', 2],
  ['Gomme', 'P-04', 0.8],
  ['Compas', 'P-05', 6.5],
];

const ARTICLE = (r: number) => `=INDEX($A$2:$A$6,MATCH(E${r},$B$2:$B$6,0))`;

export const prixParNom: Exercise = {
  type: 'formula',
  id: 'article-par-code',
  title: 'INDEX et EQUIV : chercher vers la gauche',
  instructions:
    'En {cell:F2}, avec {fn:INDEX} et {fn:MATCH}, renvoie le nom de l’article dont le code est écrit en {cell:E2}. Le nom est à gauche du code. Recopie jusqu’en {cell:F4}.',
  sheet: {
    rows: 8,
    cols: 6,
    cells: {
      A1: h('Article'),
      B1: h('Code'),
      C1: h('Prix'),
      E1: h('Code'),
      F1: h('Article'),
      E2: 'P-03',
      E3: 'P-05',
      E4: 'P-01',
      ...Object.fromEntries(
        PRODUITS.flatMap(([a, c, p], i) => [
          [`A${i + 2}`, a],
          [`B${i + 2}`, c],
          [`C${i + 2}`, { v: p, format: 'currency' as const }],
        ]),
      ),
    },
    locked: ['A1:C6', 'E1:F1', 'E2:E4'],
  },
  target: 'F2:F4',
  expected: { formula: ARTICLE(2) },
  rules: {
    requireFunctions: ['INDEX', 'MATCH'],
    perturb: [{ set: { E3: 'P-04', A5: 'Taille-crayon' } }, { set: { E3: 'P-01', E4: 'P-02' } }],
  },
  hints: [
    '{fn:MATCH} trouve la ligne du code : {f:MATCH(E2,$B$2:$B$6,0)}.',
    '{fn:INDEX} lit le nom à cette ligne : {f:=INDEX($A$2:$A$6,MATCH(E2,$B$2:$B$6,0))}.',
  ],
  solution: {
    explanation: `{f:${ARTICLE(2)}} : les deux plages commencent à la même ligne, donc la position trouvée vaut pour les deux, même si la colonne renvoyée est à gauche.`,
    apply: [{ set: Object.fromEntries([2, 3, 4].map((r) => [`F${r}`, ARTICLE(r)])) }],
  },
};

const GRILLE = '=INDEX($B$2:$D$5,MATCH(G1,$A$2:$A$5,0),MATCH(G2,$B$1:$D$1,0))';

export const grilleTarifs: Exercise = {
  type: 'challenge',
  id: 'grille-tarifs',
  title: 'Cas réel : une grille à double entrée',
  context:
    'La grille {cell:A1:D5} donne le prix d’un abonnement selon la durée (en ligne) et la formule (en colonne).',
  sheet: {
    rows: 7,
    cols: 7,
    cells: {
      A1: h('Durée'),
      B1: h('Essentiel'),
      C1: h('Plus'),
      D1: h('Premium'),
      A2: '1 mois',
      A3: '3 mois',
      A4: '6 mois',
      A5: '12 mois',
      ...Object.fromEntries(
        [
          [9, 14, 22],
          [25, 39, 60],
          [48, 75, 115],
          [90, 140, 216],
        ].flatMap((row, i) => row.map((v, j) => [`${'BCD'[j]}${i + 2}`, { v, format: 'currency' as const }])),
      ),
      F1: h('Durée'),
      G1: '6 mois',
      F2: h('Formule'),
      G2: 'Plus',
      F3: h('Prix'),
    },
    formats: { G3: 'currency' },
    columnWidths: { B: 90, F: 80 },
    locked: ['A1:D5', 'F1:F3', 'G1:G2'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:G3}, renvoie le prix pour la durée de {cell:G1} et la formule de {cell:G2}, avec {fn:INDEX} et deux {fn:MATCH}.',
      target: 'G3',
      expected: { formula: GRILLE },
      rules: {
        requireFunctions: ['INDEX', 'MATCH'],
        perturb: [{ set: { G1: '12 mois', G2: 'Premium' } }, { set: { G1: '1 mois', G2: 'Essentiel' } }],
      },
      hints: [
        'Le premier {fn:MATCH} cherche la durée dans {cell:A2:A5}, le second la formule dans {cell:B1:D1}.',
        '{f:=INDEX(B2:D5,MATCH(G1,A2:A5,0),MATCH(G2,B1:D1,0))}',
      ],
    },
    {
      kind: 'answer',
      question: 'Combien coûte la formule Premium sur 3 mois, en euros ?',
      answer: 60,
      hints: ['Ligne « 3 mois », colonne « Premium ».'],
    },
  ],
  hints: ['{fn:INDEX} accepte un numéro de ligne et un numéro de colonne.'],
  solution: {
    explanation: `{f:${GRILLE}} : 6 mois en Plus coûte {num:75} €.`,
    apply: [{ set: { G3: { v: GRILLE, format: 'currency' } } }],
  },
};
