import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const produits: [string, number][] = [
  ['Clavier', 25],
  ['Souris', 15],
  ['Écran', 180],
  ['Câble', 8],
  ['Casque', 45],
];

/** A4:B8 = products and prices (row 3 holds the headers). */
function lignes(prixCol: string): Record<string, CellSpec> {
  const cells: Record<string, CellSpec> = {};
  produits.forEach(([nom, prix], i) => {
    cells[`A${i + 4}`] = nom;
    cells[`${prixCol}${i + 4}`] = { v: prix, format: 'currency' };
  });
  return cells;
}

export const prixTtc: Exercise = {
  type: 'formula',
  id: 'prix-ttc',
  title: 'Le prix TTC',
  instructions:
    'En {cell:B4}, calcule le prix TTC à partir du prix HT et du taux de TVA en {cell:B1}, puis recopie ta formule jusqu’en {cell:B8}.',
  sheet: {
    rows: 10,
    cols: 3,
    cells: {
      A1: { v: 'Taux de TVA', bold: true },
      B1: { v: 0.2, format: 'percent' },
      A3: { v: 'Prix HT', bold: true },
      B3: { v: 'Prix TTC', bold: true },
      ...Object.fromEntries(
        produits.map(([, prix], i) => [`A${i + 4}`, { v: prix, format: 'currency' as const }]),
      ),
    },
    locked: ['A1:B1', 'A3:B3', 'A4:A8'],
  },
  target: 'B4:B8',
  expected: { formula: '=A4*(1+$B$1)' },
  rules: {
    forbidHardcodedNumbers: { allow: [1] },
    perturb: [{ set: { B1: 0.055 }, label: 'quand le taux de TVA change' }],
  },
  hints: [
    'Le prix TTC, c’est le prix HT multiplié par (1 + taux).',
    'Quand tu recopies vers le bas, la référence au taux ne doit pas bouger.',
    'Bloque le taux avec $ : {f:=A4*(1+$B$1)}.',
  ],
  solution: {
    explanation:
      '{f:=A4*(1+$B$1)} : A4 est relative (elle devient A5, A6… en recopiant) et $B$1 est absolue (elle reste sur le taux).',
    apply: [
      {
        set: Object.fromEntries(produits.map((_, i) => [`B${i + 4}`, `=A${i + 4}*(1+$B$1)`])),
      },
    ],
  },
};

export const corrigerAvecF4: Exercise = {
  type: 'manipulation',
  id: 'corriger-avec-f4',
  title: 'Corriger une recopie avec F4',
  instructions:
    'La formule de {cell:B4} est juste, mais sa recopie est fausse. Modifie {cell:B4} : place le curseur sur B1 et appuie sur {kbd:F4} pour ajouter les $. Recopie ensuite ta formule jusqu’en {cell:B8}.',
  sheet: {
    rows: 10,
    cols: 3,
    cells: {
      A1: { v: 'Remise', bold: true },
      B1: { v: 0.1, format: 'percent' },
      A3: { v: 'Prix', bold: true },
      B3: { v: 'Prix remisé', bold: true },
      ...lignes('A'),
      B4: '=A4*(1-B1)',
      B5: '=A5*(1-B2)',
      B6: '=A6*(1-B3)',
      B7: '=A7*(1-B4)',
      B8: '=A8*(1-B5)',
    },
    locked: ['A1:B1', 'A3:B3', 'A4:A8'],
  },
  checks: [
    { kind: 'formulaShape', range: 'B4:B8', like: '=A4*(1-$B$1)' },
    {
      kind: 'usedAction',
      action: 'f4',
      message: 'Le résultat est bon. Essaie maintenant avec la touche {kbd:F4} pour ajouter les $.',
    },
  ],
  hints: [
    'Double-clique sur {cell:B4} (ou appuie sur {kbd:F2}) pour modifier la formule.',
    'Clique dans la formule juste après B1, puis appuie sur {kbd:F4} : B1 devient $B$1.',
    'Valide avec {kbd:Entrée}, puis tire la poignée de recopie de B4 jusqu’en B8.',
  ],
  solution: {
    explanation: 'Avec {f:=A4*(1-$B$1)} en B4, la recopie garde la remise en B1 sur toutes les lignes.',
    apply: [
      {
        set: {
          B4: '=A4*(1-$B$1)',
          B5: '=A5*(1-$B$1)',
          B6: '=A6*(1-$B$1)',
          B7: '=A7*(1-$B$1)',
          B8: '=A8*(1-$B$1)',
        },
      },
    ],
  },
};

const nombres = Array.from({ length: 10 }, (_, i) => i + 1);
const COLS = 'BCDEFGHIJK';

export const tableMultiplication: Exercise = {
  type: 'formula',
  id: 'table-multiplication',
  title: 'La table de multiplication',
  instructions:
    'Remplis la table de {cell:B2} à {cell:K11} avec une seule formule, écrite en {cell:B2} puis recopiée vers la droite et vers le bas.',
  sheet: {
    rows: 12,
    cols: 11,
    cells: {
      A1: { v: '×', bold: true },
      ...Object.fromEntries(nombres.map((n) => [`A${n + 1}`, { v: n, bold: true }])),
      ...Object.fromEntries(nombres.map((n, i) => [`${COLS[i]}1`, { v: n, bold: true }])),
    },
    locked: ['A1:K1', 'A2:A11'],
  },
  target: 'B2:K11',
  expected: { formula: '=$A2*B$1' },
  rules: {
    forbidHardcodedNumbers: true,
    perturb: [{ set: { A2: 12, B1: 7 }, label: 'quand on change les nombres des en-têtes' }],
  },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=A2*B1',
      message:
        'Sans $, la recopie décale les deux nombres : en {cell:C3}, la formule devient {f:=B3*C2} et multiplie des résultats entre eux. Il faut un seul $ par nombre : devant la colonne A pour le premier, devant la ligne 1 pour le second.',
    },
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=$A$2*$B$1',
      message:
        'Avec deux $ par nombre, toutes les cases calculent 1 × 1. Il ne faut bloquer que la colonne A pour le premier nombre et la ligne 1 pour le second : un seul $ chacun.',
    },
  ],
  hints: [
    'Chaque case multiplie le nombre de sa ligne (colonne A) par celui de sa colonne (ligne 1).',
    'Il faut bloquer la colonne A pour le premier nombre, et la ligne 1 pour le second.',
    'C’est une référence mixte : {f:=$A2*B$1}.',
  ],
  solution: {
    explanation:
      '{f:=$A2*B$1} : dans $A2 la colonne est bloquée (on lit toujours la colonne A), dans B$1 la ligne est bloquée (on lit toujours la ligne 1).',
    apply: [
      {
        set: Object.fromEntries(
          nombres.flatMap((r) => nombres.map((_, c) => [`${COLS[c]}${r + 1}`, `=$A${r + 1}*${COLS[c]}$1`])),
        ),
      },
    ],
  },
};

export const quizMixte: Exercise = {
  type: 'quiz',
  id: 'quiz-mixte',
  title: 'La référence mixte',
  question: 'Tu recopies une formule qui contient {f:=A$1}. Qu’est-ce qui reste fixe ?',
  choices: [
    {
      id: 'a',
      label: 'La colonne A',
      feedback: 'Le $ est devant le 1 : c’est la ligne qui est bloquée, la colonne peut bouger.',
    },
    { id: 'b', label: 'La ligne 1' },
    { id: 'c', label: 'La colonne et la ligne', feedback: 'Il faudrait deux $ : {f:=$A$1}.' },
    { id: 'd', label: 'Rien', feedback: 'Le $ bloque toujours ce qui le suit.' },
  ],
  correct: ['b'],
  hints: ['Le $ bloque ce qui est écrit juste après lui.'],
  solution: {
    explanation:
      'Dans A$1, le $ précède le numéro de ligne : la ligne 1 reste fixe, la colonne A peut changer.',
  },
};

const catalogue: [string, number][] = [
  ['Lampe', 39.9],
  ['Fauteuil', 249],
  ['Tapis', 120],
  ['Casque', 45],
];

export const conversionDevises: Exercise = {
  type: 'challenge',
  id: 'conversion-devises',
  title: 'Prix en devises',
  context:
    'Tu prépares une liste de prix pour des clients étrangers. Les taux de change sont en {cell:B1} (dollar) et {cell:B2} (livre sterling).',
  sheet: {
    rows: 10,
    cols: 4,
    cells: {
      A1: { v: '1 € en $', bold: true },
      B1: 1.08,
      A2: { v: '1 € en £', bold: true },
      B2: 0.85,
      A4: { v: 'Produit', bold: true },
      B4: { v: 'Prix €', bold: true },
      C4: { v: 'Prix $', bold: true },
      D4: { v: 'Prix £', bold: true },
      ...Object.fromEntries(catalogue.map(([n], i) => [`A${i + 5}`, n])),
      ...Object.fromEntries(catalogue.map(([, p], i) => [`B${i + 5}`, p])),
    },
    locked: ['A1:B2', 'A4:D4', 'A5:B8'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:C5:C8}, calcule les prix en dollars (une formule en C5, recopiée).',
      hints: [
        'Prix en dollars = prix en euros × taux du dollar.',
        'Le taux en B1 ne doit pas bouger : {f:=B5*$B$1}.',
      ],
      target: 'C5:C8',
      expected: { formula: '=B5*$B$1' },
      rules: { forbidHardcodedNumbers: true, perturb: [{ set: { B1: 1.2 } }] },
    },
    {
      kind: 'formula',
      instructions: 'En {cell:D5:D8}, calcule les prix en livres.',
      hints: ['Même principe, avec le taux de la livre en B2.'],
      target: 'D5:D8',
      expected: { formula: '=B5*$B$2' },
      rules: { forbidHardcodedNumbers: true, perturb: [{ set: { B2: 0.9 } }] },
    },
    {
      kind: 'answer',
      question: 'Combien coûte le casque en livres ?',
      answer: 38.25,
      tolerance: 0.005,
      hints: ['Lis la valeur calculée sur la ligne du casque, colonne D.'],
    },
  ],
  hints: ['Commence par la colonne des dollars.'],
  solution: {
    explanation:
      'En C5 : {f:=B5*$B$1}, en D5 : {f:=B5*$B$2}, recopiées jusqu’à la ligne 8. Le casque coûte 45 × 0,85 = 38,25 £.',
    apply: [
      {
        set: Object.fromEntries(
          catalogue.flatMap((_, i) => [
            [`C${i + 5}`, `=B${i + 5}*$B$1`],
            [`D${i + 5}`, `=B${i + 5}*$B$2`],
          ]),
        ),
      },
    ],
  },
};
