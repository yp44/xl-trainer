import type { Exercise } from '@sdk/exercises';
import type { CellSpec, SheetSpec } from '@sdk/sheet';

function table(
  headers: string[],
  rows: (string | number)[][],
  extra: Record<string, CellSpec> = {},
): SheetSpec {
  const cells: Record<string, CellSpec> = { ...extra };
  headers.forEach((h, j) => (cells[`${'ABCDE'[j]}1`] = { v: h, bold: true }));
  rows.forEach((r, i) => r.forEach((v, j) => (cells[`${'ABCDE'[j]}${i + 2}`] = v)));
  const last = 'ABCDE'[headers.length - 1];
  return {
    rows: rows.length + 4,
    cols: headers.length + 1,
    cells,
    locked: [`A1:${last}1`, `A2:${'ABCDE'[headers.length - 2]}${rows.length + 1}`],
  };
}

export const admis: Exercise = {
  type: 'formula',
  id: 'admis',
  title: 'Admis ou refusé',
  instructions:
    'En {cell:C2}, affiche « Admis » si la moyenne est au moins égale à 10, sinon « Refusé ». Recopie jusqu’en {cell:C7}.',
  sheet: table(
    ['Élève', 'Moyenne', 'Résultat'],
    [
      ['Alice', 14.5],
      ['Bilal', 9.5],
      ['Chloé', 10],
      ['David', 7],
      ['Emma', 12],
      ['Farid', 16],
    ],
  ),
  target: 'C2:C7',
  expected: { formula: '=IF(B2>=10,"Admis","Refusé")' },
  rules: {
    requireFunctions: ['IF'],
    forbidHardcodedNumbers: { allow: [10] },
    perturb: [{ set: { B3: 10, B4: 9.9 } }],
  },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=IF(B2>10,"Admis","Refusé")',
      message: 'Chloé a 10 tout juste : elle doit être « Admis ». Utilise >= (au moins égal) au lieu de >.',
    },
  ],
  hints: [
    '{fn:IF} a trois arguments : le test, le résultat si le test est vrai, le résultat s’il est faux.',
    'Le test est B2>=10. Les textes s’écrivent entre guillemets.',
    'La formule est {f:=IF(B2>=10,"Admis","Refusé")}.',
  ],
  solution: {
    explanation:
      '{f:=IF(B2>=10,"Admis","Refusé")} : si B2 est supérieure ou égale à 10, on affiche « Admis », sinon « Refusé ».',
    apply: [
      {
        set: Object.fromEntries([2, 3, 4, 5, 6, 7].map((r) => [`C${r}`, `=IF(B${r}>=10,"Admis","Refusé")`])),
      },
    ],
  },
};

export const prime: Exercise = {
  type: 'formula',
  id: 'prime',
  title: 'Qui touche la prime ?',
  instructions:
    'Un vendeur touche la prime si son chiffre d’affaires dépasse 10 000 € ET s’il a au moins 2 ans d’ancienneté. En {cell:D2}, affiche « Oui » ou « Non », puis recopie jusqu’en {cell:D7}.',
  sheet: table(
    ['Vendeur', 'CA', 'Ancienneté', 'Prime'],
    [
      ['Camille', 12500, 3],
      ['Lucas', 8900, 5],
      ['Inès', 15200, 1],
      ['Hugo', 10000, 4],
      ['Léa', 11800, 2],
      ['Nathan', 7400, 1],
    ],
  ),
  target: 'D2:D7',
  expected: { formula: '=IF(AND(B2>10000,C2>=2),"Oui","Non")' },
  rules: { requireFunctions: ['IF'], perturb: [{ set: { B3: 10500, C4: 2 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=IF(OR(B2>10000,C2>=2),"Oui","Non")',
      message: 'Les deux conditions doivent être vraies en même temps : c’est {fn:AND}, pas {fn:OR}.',
    },
  ],
  hints: [
    '{fn:AND} renvoie {bool:true} seulement si toutes ses conditions sont vraies.',
    'Le test de {fn:IF} est {f:AND(B2>10000,C2>=2)}.',
    'La formule est {f:=IF(AND(B2>10000,C2>=2),"Oui","Non")}.',
  ],
  solution: {
    explanation:
      '{f:=IF(AND(B2>10000,C2>=2),"Oui","Non")} : {fn:AND} vérifie les deux conditions, {fn:IF} choisit le texte.',
    apply: [
      {
        set: Object.fromEntries(
          [2, 3, 4, 5, 6, 7].map((r) => [`D${r}`, `=IF(AND(B${r}>10000,C${r}>=2),"Oui","Non")`]),
        ),
      },
    ],
  },
};

export const mention: Exercise = {
  type: 'formula',
  id: 'mention',
  title: 'La mention',
  instructions:
    'En {cell:C2}, affiche la mention : « Très bien » à partir de 16, « Bien » à partir de 14, « Assez bien » à partir de 12, sinon « Sans mention ». Recopie jusqu’en {cell:C7}.',
  sheet: table(
    ['Élève', 'Moyenne', 'Mention'],
    [
      ['Alice', 17],
      ['Bilal', 14],
      ['Chloé', 12.5],
      ['David', 9],
      ['Emma', 15.5],
      ['Farid', 11],
    ],
  ),
  target: 'C2:C7',
  expected: { formula: '=IFS(B2>=16,"Très bien",B2>=14,"Bien",B2>=12,"Assez bien",TRUE,"Sans mention")' },
  rules: { perturb: [{ set: { B5: 16, B7: 12 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=IF(B2>=12,"Assez bien",IF(B2>=14,"Bien",IF(B2>=16,"Très bien","Sans mention")))',
      message:
        'L’ordre des tests compte : Excel s’arrête au premier test vrai. Avec 17, B2>=12 est déjà vrai. Commence par la condition la plus exigeante (16).',
    },
  ],
  hints: [
    'Teste d’abord 16, puis 14, puis 12 : le premier test vrai l’emporte.',
    'Avec {fn:IFS}, termine par {bool:true} pour le cas « sinon ».',
    'Par exemple : {f:=IFS(B2>=16,"Très bien",B2>=14,"Bien",B2>=12,"Assez bien",TRUE,"Sans mention")}.',
  ],
  solution: {
    explanation:
      '{f:=IFS(B2>=16,"Très bien",B2>=14,"Bien",B2>=12,"Assez bien",TRUE,"Sans mention")}. Avec des {fn:IF} imbriqués : {f:=IF(B2>=16,"Très bien",IF(B2>=14,"Bien",IF(B2>=12,"Assez bien","Sans mention")))}.',
    apply: [
      {
        set: Object.fromEntries(
          [2, 3, 4, 5, 6, 7].map((r) => [
            `C${r}`,
            `=IFS(B${r}>=16,"Très bien",B${r}>=14,"Bien",B${r}>=12,"Assez bien",TRUE,"Sans mention")`,
          ]),
        ),
      },
    ],
  },
};

export const sierreur: Exercise = {
  type: 'formula',
  id: 'sierreur',
  title: 'Éviter #DIV/0!',
  instructions:
    'En {cell:D2}, calcule le prix moyen (chiffre d’affaires ÷ quantité). Quand la quantité est 0, affiche « Pas de vente » au lieu de l’erreur. Recopie jusqu’en {cell:D6}.',
  sheet: table(
    ['Produit', 'CA', 'Quantité', 'Prix moyen'],
    [
      ['Thé', 240, 48],
      ['Café', 615, 82],
      ['Cacao', 0, 0],
      ['Tisane', 96, 24],
      ['Sirop', 150, 20],
    ],
  ),
  target: 'D2:D6',
  expected: { formula: '=IFERROR(B2/C2,"Pas de vente")' },
  rules: { perturb: [{ set: { C3: 0, B3: 0 } }] },
  hints: [
    '{fn:IFERROR} renvoie le calcul s’il marche, sinon la valeur de secours.',
    'La formule est {f:=IFERROR(B2/C2,"Pas de vente")}.',
  ],
  solution: {
    explanation:
      '{f:=IFERROR(B2/C2,"Pas de vente")}. Attention : {fn:IFERROR} masque toutes les erreurs, même une vraie faute de frappe. Garde-la pour les cas prévus.',
    apply: [
      {
        set: Object.fromEntries(
          [2, 3, 4, 5, 6].map((r) => [`D${r}`, `=IFERROR(B${r}/C${r},"Pas de vente")`]),
        ),
      },
    ],
  },
};

export const quizCasse: Exercise = {
  type: 'quiz',
  id: 'quiz-casse',
  title: 'Majuscules et minuscules',
  question: 'A1 contient « OUI ». Que renvoie {f:=IF(A1="oui",1,2)} ?',
  choices: [
    { id: 'a', label: '1' },
    {
      id: 'b',
      label: '2',
      feedback: 'Les comparaisons de texte ignorent les majuscules : "OUI" = "oui" est vrai.',
    },
    { id: 'c', label: '{err:VALUE}', feedback: 'Comparer deux textes est permis : il n’y a pas d’erreur.' },
  ],
  correct: ['a'],
  hints: ['Pour Excel, « OUI » et « oui » sont-ils différents ?'],
  solution: {
    explanation:
      'Le test A1="oui" est {bool:true}, car Excel ne distingue pas majuscules et minuscules : la formule renvoie 1.',
  },
};

const vendeurs: [string, number][] = [
  ['Camille', 24500],
  ['Lucas', 18200],
  ['Inès', 31000],
  ['Hugo', 20000],
  ['Léa', 15800],
];

export const TOTAL_COMMISSIONS = vendeurs.reduce((t, [, ca]) => t + ca * (ca >= 20000 ? 0.05 : 0.03), 0);

export const commissions: Exercise = {
  type: 'challenge',
  id: 'commissions',
  title: 'Les commissions des vendeurs',
  context:
    'Tu calcules les commissions du mois. Un vendeur qui atteint le seuil en {cell:B1} touche le taux haut ({cell:B3}), sinon le taux bas ({cell:B2}).',
  sheet: {
    rows: 12,
    cols: 4,
    cells: {
      A1: { v: 'Seuil', bold: true },
      B1: { v: 20000, format: 'currency' },
      A2: { v: 'Taux bas', bold: true },
      B2: { v: 0.03, format: 'percent' },
      A3: { v: 'Taux haut', bold: true },
      B3: { v: 0.05, format: 'percent' },
      A5: { v: 'Vendeur', bold: true },
      B5: { v: 'CA', bold: true },
      C5: { v: 'Taux', bold: true },
      D5: { v: 'Commission', bold: true },
      ...Object.fromEntries(vendeurs.map(([n], i) => [`A${i + 6}`, n])),
      ...Object.fromEntries(
        vendeurs.map(([, ca], i) => [`B${i + 6}`, { v: ca, format: 'currency' as const }]),
      ),
    },
    locked: ['A1:B3', 'A5:D5', 'A6:B10'],
    formats: { 'C6:C10': 'percent', 'D6:D10': 'currency' },
  },
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:C6:C10}, affiche le taux de chaque vendeur avec {fn:IF}.',
      hints: [
        'Compare le CA au seuil, puis choisis le taux haut ou le taux bas.',
        'Bloque le seuil et les taux avec $.',
      ],
      target: 'C6:C10',
      expected: { formula: '=IF(B6>=$B$1,$B$3,$B$2)' },
      rules: { requireFunctions: ['IF'], forbidHardcodedNumbers: true, perturb: [{ set: { B1: 18000 } }] },
    },
    {
      kind: 'formula',
      instructions: 'En {cell:D6:D10}, calcule la commission (CA × taux).',
      hints: ['La commission, c’est le CA multiplié par le taux de la même ligne.'],
      target: 'D6:D10',
      expected: { formula: '=B6*C6' },
    },
    {
      kind: 'answer',
      question: 'Quel est le montant total des commissions (en euros) ?',
      answer: TOTAL_COMMISSIONS,
      tolerance: 0.005,
      hints: ['Tu peux l’obtenir avec {f:=SUM(D6:D10)} dans une cellule libre.'],
    },
  ],
  hints: ['Commence par le taux : la commission en dépend.'],
  solution: {
    explanation:
      'Taux : {f:=IF(B6>=$B$1,$B$3,$B$2)} ; commission : {f:=B6*C6}. Le total des commissions est la somme de D6:D10.',
    apply: [
      {
        set: Object.fromEntries(
          vendeurs.flatMap((_, i) => [
            [`C${i + 6}`, `=IF(B${i + 6}>=$B$1,$B$3,$B$2)`],
            [`D${i + 6}`, `=B${i + 6}*C${i + 6}`],
          ]),
        ),
      },
    ],
  },
};
