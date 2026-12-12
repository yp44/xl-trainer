import type { Exercise } from '@sdk/exercises';
import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

export const totalFacture: Exercise = {
  type: 'formula',
  id: 'total-facture',
  title: 'Le total d’une facture',
  instructions:
    'En {cell:C8}, avec {fn:SUMPRODUCT}, calcule le total de la facture (quantité × prix unitaire pour chaque ligne), sans colonne intermédiaire.',
  sheet: {
    rows: 9,
    cols: 3,
    cells: {
      A1: h('Article'),
      B1: h('Quantité'),
      C1: h('Prix unitaire'),
      ...Object.fromEntries(
        [
          ['Stylo', 12, 1.5],
          ['Cahier', 5, 3.2],
          ['Règle', 3, 2],
          ['Agrafeuse', 1, 14.9],
          ['Classeur', 8, 3.5],
        ].flatMap(([a, q, p], i) => [
          [`A${i + 2}`, a],
          [`B${i + 2}`, q],
          [`C${i + 2}`, { v: p, format: 'currency' as const }],
        ]),
      ),
      B8: h('Total'),
    },
    formats: { C8: 'currency' },
    columnWidths: { C: 110 },
    locked: ['A1:C6', 'B8'],
  },
  target: 'C8',
  expected: { formula: '=SUMPRODUCT(B2:B6,C2:C6)' },
  rules: { requireFunctions: ['SUMPRODUCT'], perturb: [{ set: { B3: 10, C5: 20 } }] },
  hints: [
    'Une plage pour les quantités, une pour les prix, séparées par une virgule.',
    '{f:=SUMPRODUCT(B2:B6,C2:C6)}',
  ],
  solution: {
    explanation: '{f:=SUMPRODUCT(B2:B6,C2:C6)} : 18 + 16 + 6 + {num:14.9} + 28 = {num:82.9} €.',
    apply: [{ set: { C8: { v: '=SUMPRODUCT(B2:B6,C2:C6)', format: 'currency' } } }],
  },
};

export const moyennePonderee: Exercise = {
  type: 'formula',
  id: 'moyenne-ponderee',
  title: 'Une moyenne pondérée',
  instructions:
    'Chaque note a un coefficient. En {cell:C8}, calcule la moyenne pondérée : la somme des notes × coefficients, divisée par la somme des coefficients.',
  sheet: {
    rows: 9,
    cols: 3,
    cells: {
      A1: h('Matière'),
      B1: h('Note'),
      C1: h('Coefficient'),
      ...Object.fromEntries(
        [
          ['Maths', 14, 4],
          ['Français', 11, 3],
          ['Anglais', 16, 2],
          ['Histoire', 9, 2],
          ['Sport', 18, 1],
        ].flatMap(([m, n, c], i) => [
          [`A${i + 2}`, m],
          [`B${i + 2}`, n],
          [`C${i + 2}`, c],
        ]),
      ),
      B8: h('Moyenne'),
    },
    formats: { C8: 'number' },
    columnWidths: { C: 100 },
    locked: ['A1:C6', 'B8'],
  },
  target: 'C8',
  expected: { formula: '=SUMPRODUCT(B2:B6,C2:C6)/SUM(C2:C6)' },
  rules: { perturb: [{ set: { C2: 6, B5: 12 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=AVERAGE(B2:B6)',
      message:
        'C’est la moyenne simple : chaque note y compte autant. Il faut tenir compte des coefficients.',
    },
  ],
  hints: ['Le numérateur : {f:SUMPRODUCT(B2:B6,C2:C6)}.', 'Divise par {f:SUM(C2:C6)}.'],
  solution: {
    explanation:
      '{f:=SUMPRODUCT(B2:B6,C2:C6)/SUM(C2:C6)} : {num:157} ÷ {num:12} ≈ {num:13.08}, alors que la moyenne simple vaut {num:13.6}.',
    apply: [{ set: { C8: { v: '=SUMPRODUCT(B2:B6,C2:C6)/SUM(C2:C6)', format: 'number' } } }],
  },
};

export const tailles: Exercise = {
  type: 'quiz',
  id: 'tailles',
  title: 'Des plages de tailles différentes',
  question: 'Que renvoie {f:=SUMPRODUCT(B2:B6,C2:C7)} ?',
  choices: [
    {
      id: 'a',
      label: 'La somme des produits des lignes 2 à 6',
      feedback: 'Excel ne complète pas la plage la plus courte.',
    },
    { id: 'b', label: '{err:VALUE}' },
    { id: 'c', label: '{err:NA}', feedback: 'Ce n’est pas une recherche.' },
  ],
  correct: ['b'],
  hints: ['Compte les lignes des deux plages.'],
  solution: { explanation: 'B2:B6 a 5 lignes, C2:C7 en a 6 : {err:VALUE}.' },
};

const VENTES: [string, string, number, number][] = [
  ['Nord', 'Clavier', 12, 25],
  ['Sud', 'Souris', 30, 12],
  ['Nord', 'Écran', 4, 180],
  ['Est', 'Clavier', 8, 25],
  ['Nord', 'Souris', 15, 12],
  ['Sud', 'Écran', 6, 180],
  ['Est', 'Souris', 20, 12],
  ['Nord', 'Clavier', 5, 25],
];

function ventesSheet(extra: Record<string, CellSpec | string | number>, locked: string[]): SheetSpec {
  return {
    rows: 11,
    cols: 7,
    cells: {
      A1: h('Région'),
      B1: h('Produit'),
      C1: h('Quantité'),
      D1: h('Prix'),
      ...Object.fromEntries(
        VENTES.flatMap(([r, p, q, x], i) => [
          [`A${i + 2}`, r],
          [`B${i + 2}`, p],
          [`C${i + 2}`, q],
          [`D${i + 2}`, { v: x, format: 'currency' as const }],
        ]),
      ),
      ...extra,
    },
    formats: { 'G1:G3': 'currency' },
    columnWidths: { F: 100, G: 110 },
    locked: ['A1:D9', ...locked],
  };
}

const NORD = '=SUMPRODUCT((A2:A9=G1)*C2:C9*D2:D9)';

export const caNord: Exercise = {
  type: 'formula',
  id: 'ca-nord',
  title: 'Le chiffre d’affaires d’une région',
  instructions:
    'En {cell:G2}, avec {fn:SUMPRODUCT}, calcule le chiffre d’affaires (quantité × prix) des ventes de la région écrite en {cell:G1}.',
  sheet: ventesSheet({ F1: h('Région'), G1: 'Nord', F2: h('CA') }, ['F1:G1', 'F2']),
  target: 'G2',
  expected: { formula: NORD },
  rules: { requireFunctions: ['SUMPRODUCT'], perturb: [{ set: { G1: 'Sud' } }, { set: { A3: 'Nord' } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=SUMPRODUCT((A2:A9=G1),C2:C9,D2:D9)',
      message:
        'Séparés par des virgules, les booléens comptent pour 0. Multiplie la condition avec * : {f:=SUMPRODUCT((A2:A9=G1)*C2:C9*D2:D9)}.',
    },
  ],
  hints: [
    'La condition {f:=A2:A9=G1} vaut 1 sur les lignes de la région et 0 ailleurs, une fois multipliée.',
    '{f:=SUMPRODUCT((A2:A9=G1)*C2:C9*D2:D9)}',
  ],
  solution: {
    explanation: `{f:${NORD}} : 300 + 720 + 180 + 125 = {num:1325} € pour le Nord.`,
    apply: [{ set: { G2: { v: NORD, format: 'currency' } } }],
  },
};

export const booleensSeuls: Exercise = {
  type: 'quiz',
  id: 'booleens-seuls',
  title: 'Compter avec SOMMEPROD',
  question: 'Quatre des huit lignes de A2:A9 valent « Nord ». Que renvoie {f:=SUMPRODUCT((A2:A9="Nord"))} ?',
  choices: [
    {
      id: 'a',
      label: '{num:4}',
      feedback: 'Sans calcul, {fn:SUMPRODUCT} ne convertit pas {bool:true} en 1.',
    },
    { id: 'b', label: '{num:0}' },
    { id: 'c', label: '{err:VALUE}', feedback: 'Il n’y a pas d’erreur, mais le résultat surprend.' },
  ],
  correct: ['b'],
  hints: ['{fn:SUMPRODUCT} additionne-t-elle des booléens tels quels ?'],
  solution: {
    explanation:
      'Les booléens ne sont pas convertis : 0. Avec {f:=SUMPRODUCT(--(A2:A9="Nord"))} ou {f:=COUNTIF(A2:A9,"Nord")}, on obtient le bon compte.',
  },
};

export const ventesCiblees: Exercise = {
  type: 'challenge',
  id: 'ventes-ciblees',
  title: 'Cas réel : deux conditions',
  context:
    'La direction veut le chiffre d’affaires d’un produit dans une région, sans ajouter de colonne au tableau.',
  sheet: ventesSheet({ F1: h('Région'), G1: 'Nord', F2: h('Produit'), G2: 'Clavier', F3: h('CA') }, [
    'F1:F3',
    'G1:G2',
  ]),
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:G3}, avec {fn:SUMPRODUCT}, calcule le chiffre d’affaires des ventes de la région de {cell:G1} et du produit de {cell:G2}.',
      target: 'G3',
      expected: { formula: '=SUMPRODUCT((A2:A9=G1)*(B2:B9=G2)*C2:C9*D2:D9)' },
      rules: { requireFunctions: ['SUMPRODUCT'], perturb: [{ set: { G1: 'Est', G2: 'Souris' } }] },
      diagnostics: [
        {
          kind: 'ifFormulaEquivalentTo',
          formula: '=SUMPRODUCT((A2:A9=G1),(B2:B9=G2),C2:C9,D2:D9)',
          message:
            'Séparés par des virgules, les booléens comptent pour 0 : multiplie les conditions avec *.',
        },
      ],
      hints: ['Une condition de plus, multipliée : {f:=(B2:B9=G2)}.'],
    },
    {
      kind: 'answer',
      question: 'Quel est le chiffre d’affaires des claviers dans le Nord, en euros ?',
      answer: 425,
      hints: ['(12 + 5) claviers à 25 €.'],
    },
  ],
  hints: ['Multiplier deux conditions revient à exiger les deux (ET).'],
  solution: {
    explanation:
      '{f:=SUMPRODUCT((A2:A9=G1)*(B2:B9=G2)*C2:C9*D2:D9)} : 17 claviers à 25 € font {num:425} € dans le Nord.',
    apply: [{ set: { G3: { v: '=SUMPRODUCT((A2:A9=G1)*(B2:B9=G2)*C2:C9*D2:D9)', format: 'currency' } } }],
  },
};
