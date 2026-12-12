import type { Exercise } from '@sdk/exercises';
import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const col = (c: string, from: number, values: CellSpec[]) =>
  Object.fromEntries(values.map((v, i) => [`${c}${from + i}`, v]));
const formulas = (
  c: string,
  rows: number[],
  f: (r: number) => string,
  extra: Partial<CellSpec & object> = {},
) => Object.fromEntries(rows.map((r) => [`${c}${r}`, { v: f(r), ...extra } as CellSpec]));
const R = [2, 3, 4, 5, 6];

function tableau(headers: string[], columns: CellSpec[][], formats: SheetSpec['formats'] = {}): SheetSpec {
  const letters = 'ABCDEFG';
  const cells: Record<string, CellSpec> = {};
  headers.forEach((t, j) => (cells[`${letters[j]}1`] = h(t)));
  columns.forEach((values, j) => Object.assign(cells, col(letters[j]!, 2, values)));
  const n = columns[0]!.length;
  return {
    rows: n + 4,
    cols: headers.length + 1,
    cells,
    formats,
    columnWidths: { A: 100 },
    locked: [`A1:${letters[headers.length - 1]}1`, `A2:${letters[columns.length - 1]}${n + 1}`],
  };
}

export const prixAuCentime: Exercise = {
  type: 'formula',
  id: 'prix-au-centime',
  title: 'Au centime près',
  instructions:
    'En {cell:D2}, calcule le prix à payer (prix au kilo × poids), arrondi au centime, c’est-à-dire à 2 décimales. Recopie jusqu’en {cell:D6}.',
  sheet: tableau(
    ['Fruit', 'Prix au kg', 'Poids (kg)', 'À payer'],
    [
      ['Pommes', 'Poires', 'Cerises', 'Raisin', 'Bananes'],
      [3.49, 2.99, 5.8, 4.25, 1.95],
      [1.235, 0.87, 0.455, 2.13, 0.615],
    ],
    { 'B2:B6': 'currency', 'D2:D6': 'currency' },
  ),
  target: 'D2:D6',
  expected: { formula: '=ROUND(B2*C2,2)' },
  rules: {
    requireFunctions: ['ROUND'],
    forbidHardcodedNumbers: { allow: [2] },
    perturb: [{ set: { C3: 1.115, B4: 2.005 } }],
  },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=B2*C2',
      message:
        'Le format Monétaire affiche deux décimales, mais la valeur n’est pas arrondie. Utilise {fn:ROUND} avec 2 décimales.',
    },
  ],
  hints: [
    '{fn:ROUND} a deux arguments : le nombre à arrondir et le nombre de décimales.',
    'La formule est {f:=ROUND(B2*C2,2)}.',
  ],
  solution: {
    explanation:
      '{f:=ROUND(B2*C2,2)} : 3,49 × 1,235 = 4,31015, arrondi à 4,31. La cellule contient vraiment 4,31, et plus seulement à l’affichage.',
    apply: [{ set: formulas('D', R, (r) => `=ROUND(B${r}*C${r},2)`, { format: 'currency' }) }],
  },
};

export const arrondiNegatif: Exercise = {
  type: 'quiz',
  id: 'arrondi-negatif',
  title: 'Arrondir -2,5',
  question: 'Que renvoie {f:=ROUND(-2.5,0)} ?',
  choices: [
    {
      id: 'a',
      label: '{num:-2}',
      feedback: 'Excel arrondit un 5 en s’éloignant de zéro, même pour un nombre négatif.',
    },
    { id: 'b', label: '{num:-3}' },
    { id: 'c', label: '{num:-2.5}', feedback: 'Avec 0 décimale, le résultat est un entier.' },
  ],
  correct: ['b'],
  hints: ['Pour un 5, Excel s’éloigne de zéro.'],
  solution: {
    explanation:
      '{f:=ROUND(-2.5,0)} donne {num:-3} : un 5 s’arrondit en s’éloignant de zéro, comme {f:=ROUND(2.5,0)} donne {num:3}.',
  },
};

export const cartons: Exercise = {
  type: 'formula',
  id: 'cartons',
  title: 'Combien de cartons ?',
  instructions:
    'En {cell:D2}, calcule le nombre de cartons nécessaires pour expédier les articles : un carton entamé compte comme un carton entier. Recopie jusqu’en {cell:D6}.',
  sheet: tableau(
    ['Article', 'Quantité', 'Par carton', 'Cartons'],
    [
      ['Bols', 'Verres', 'Assiettes', 'Tasses', 'Plats'],
      [250, 96, 130, 45, 300],
      [24, 12, 20, 6, 25],
    ],
  ),
  target: 'D2:D6',
  expected: { formula: '=ROUNDUP(B2/C2,0)' },
  rules: { forbidHardcodedNumbers: { allow: [0] }, perturb: [{ set: { B3: 97, B5: 43 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=ROUND(B2/C2,0)',
      message:
        '{fn:ROUND} arrondit au plus proche : pour 250 bols, 10,4 cartons donnent 10, et il manque un carton. Il faut toujours arrondir vers le haut.',
    },
  ],
  hints: [
    'Divise la quantité par le nombre d’articles par carton.',
    'Arrondis toujours vers le haut : {fn:ROUNDUP} avec 0 décimale.',
  ],
  solution: {
    explanation:
      '{f:=ROUNDUP(B2/C2,0)} : 250 ÷ 24 = 10,42, soit 11 cartons. Le dernier carton n’est pas plein.',
    apply: [{ set: formulas('D', R, (r) => `=ROUNDUP(B${r}/C${r},0)`) }],
  },
};

export const entNegatif: Exercise = {
  type: 'quiz',
  id: 'ent-negatif',
  title: 'L’entier de -2,5',
  question: 'Que renvoie {f:=INT(-2.5)} ?',
  choices: [
    {
      id: 'a',
      label: '{num:-2}',
      feedback: 'C’est le résultat de {f:=ROUNDDOWN(-2.5,0)}, qui va vers zéro.',
    },
    { id: 'b', label: '{num:-3}' },
    { id: 'c', label: '{err:NUM}', feedback: '{fn:INT} accepte les nombres négatifs.' },
  ],
  correct: ['b'],
  hints: ['{fn:INT} renvoie l’entier inférieur ou égal. Quel entier est juste en dessous de -2,5 ?'],
  solution: {
    explanation:
      '{fn:INT} renvoie l’entier inférieur : {num:-3}, car -3 est plus petit que -2,5. {f:=ROUNDDOWN(-2.5,0)} donnerait {num:-2}.',
  },
};

export const multipleDe5: Exercise = {
  type: 'formula',
  id: 'multiple-de-5',
  title: 'Par tranches de 5 minutes',
  instructions:
    'Le temps des interventions est facturé par tranches de 5 minutes, au plus proche. En {cell:C2}, arrondis la durée au multiple de 5 le plus proche avec {fn:MROUND}. Recopie jusqu’en {cell:C6}.',
  sheet: tableau(
    ['Intervention', 'Minutes', 'Facturé'],
    [
      ['Réglage', 'Dépannage', 'Installation', 'Contrôle', 'Formation'],
      [23, 41, 57.5, 12, 88],
    ],
  ),
  target: 'C2:C6',
  expected: { formula: '=MROUND(B2,5)' },
  rules: {
    requireFunctions: ['MROUND'],
    forbidHardcodedNumbers: { allow: [5] },
    perturb: [{ set: { B3: 47.5 } }],
  },
  hints: ['{fn:MROUND} a deux arguments : le nombre et le multiple.', 'La formule est {f:=MROUND(B2,5)}.'],
  solution: {
    explanation: '{f:=MROUND(B2,5)} : 23 donne 25, 41 donne 40 et 57,5, à mi-chemin, s’éloigne de zéro : 60.',
    apply: [{ set: formulas('C', R, (r) => `=MROUND(B${r},5)`) }],
  },
};

export const centaines: Exercise = {
  type: 'formula',
  id: 'centaines',
  title: 'À la centaine près',
  instructions:
    'Pour une présentation, arrondis le nombre d’habitants de chaque commune à la centaine la plus proche avec {fn:ROUND}, en {cell:C2:C6}.',
  sheet: tableau(
    ['Commune', 'Habitants', 'Arrondi'],
    [
      ['Valmont', 'Belcourt', 'Saint-Ours', 'Les Prés', 'Roche'],
      [15432, 8750, 23049, 1251, 990],
    ],
  ),
  target: 'C2:C6',
  expected: { formula: '=ROUND(B2,-2)' },
  rules: {
    requireFunctions: ['ROUND'],
    forbidHardcodedNumbers: { allow: [-2, 2] },
    perturb: [{ set: { B4: 23050 } }],
  },
  hints: [
    'Un nombre de décimales négatif arrondit à gauche de la virgule.',
    '-1 arrondit à la dizaine, -2 à la centaine.',
  ],
  solution: {
    explanation: '{f:=ROUND(B2,-2)} : 15 432 devient 15 400, 8 750 devient 8 800 et 990 devient 1 000.',
    apply: [{ set: formulas('C', R, (r) => `=ROUND(B${r},-2)`) }],
  },
};

const LIGNES: [string, number, number][] = [
  ['Vis', 3, 2.345],
  ['Écrous', 7, 1.125],
  ['Rondelles', 5, 0.875],
  ['Chevilles', 12, 0.415],
  ['Crochets', 4, 3.333],
];

function factureSheet(): SheetSpec {
  const t = tableau(
    ['Article', 'Quantité', 'Prix unitaire', 'Montant'],
    [LIGNES.map((l) => l[0]), LIGNES.map((l) => l[1]), LIGNES.map((l) => l[2])],
    { 'D2:D7': 'number' },
  );
  return { ...t, cells: { ...t.cells, A7: h('Total') }, locked: ['A1:D1', 'A2:C6', 'A7'] };
}

export const facture: Exercise = {
  type: 'challenge',
  id: 'facture',
  title: 'Défi : la facture qui ne tombe pas juste',
  context:
    'Les prix unitaires ont trois décimales. Sans arrondi, le client qui additionne les montants affichés ne retrouverait pas le total : à toi de faire une facture juste.',
  sheet: factureSheet(),
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:D2:D6}, calcule le montant de chaque ligne (quantité × prix unitaire), arrondi au centime.',
      target: 'D2:D6',
      expected: { formula: '=ROUND(B2*C2,2)' },
      rules: { requireFunctions: ['ROUND'], forbidHardcodedNumbers: { allow: [2] } },
      hints: ['{f:=ROUND(B2*C2,2)} en D2, puis recopie.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:D7}, calcule le total de la facture.',
      target: 'D7',
      expected: { formula: '=SUM(D2:D6)' },
      rules: { requireFunctions: ['SUM'] },
      hints: ['Additionne les montants arrondis.'],
    },
    {
      kind: 'answer',
      question: 'Quel est le total de la facture ?',
      answer: 37.61,
      hints: ['Lis la valeur de D7.'],
    },
  ],
  hints: ['Sans arrondi, les montants affichés et le total ne correspondent pas.'],
  solution: {
    explanation:
      'Sans arrondi, le total vaut 37,597 et s’affiche 37,60, alors que les lignes affichées font 37,61. Avec {f:=ROUND(B2*C2,2)} sur chaque ligne, le total {f:=SUM(D2:D6)} vaut exactement 37,61.',
    apply: [{ set: { ...formulas('D', R, (r) => `=ROUND(B${r}*C${r},2)`), D7: '=SUM(D2:D6)' } }],
  },
};
