import type { Exercise } from '@sdk/exercises';

export const montantCommande: Exercise = {
  type: 'formula',
  id: 'montant-commande',
  title: 'Le montant d’une commande',
  instructions:
    'En {cell:B3}, calcule le montant de la commande : la quantité ({cell:B1}) multipliée par le prix ({cell:B2}).',
  sheet: {
    rows: 6,
    cols: 3,
    cells: {
      A1: { v: 'Quantité', bold: true },
      B1: 3,
      A2: { v: 'Prix unitaire', bold: true },
      B2: { v: 24, format: 'currency' },
      A3: { v: 'Montant', bold: true },
    },
    formats: { B3: 'currency' },
    locked: ['A1:B2', 'A3'],
  },
  target: 'B3',
  expected: { formula: '=B1*B2' },
  rules: {
    forbidHardcodedNumbers: true,
    perturb: [{ set: { B1: 5 }, label: 'quand la quantité change' }],
  },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=B1+B2',
      message: 'Tu as additionné. Pour multiplier, utilise l’astérisque * .',
    },
  ],
  hints: [
    'Une formule commence par le signe =.',
    'La multiplication s’écrit avec * : clique sur B1, tape *, clique sur B2.',
    'La formule est {f:=B1*B2}.',
  ],
  solution: {
    explanation:
      '{f:=B1*B2} multiplie 3 par 24 : 72. Si la quantité change, le montant est recalculé tout seul.',
    apply: [{ set: { B3: '=B1*B2' } }],
  },
};

export const moyenneDeuxNotes: Exercise = {
  type: 'formula',
  id: 'moyenne-deux-notes',
  title: 'La moyenne de deux notes',
  instructions: 'En {cell:C2}, calcule la moyenne des deux notes, sans utiliser de fonction.',
  sheet: {
    rows: 5,
    cols: 4,
    cells: {
      A1: { v: 'Note 1', bold: true },
      B1: { v: 'Note 2', bold: true },
      C1: { v: 'Moyenne', bold: true },
      A2: 14,
      B2: 9,
    },
    locked: ['A1:C1', 'A2:B2'],
  },
  target: 'C2',
  expected: { formula: '=(A2+B2)/2' },
  rules: {
    forbidFunctions: ['AVERAGE'],
    forbidHardcodedNumbers: { allow: [2, 0.5] },
    perturb: [{ set: { A2: 18 }, label: 'avec une autre première note' }],
  },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=A2+B2/2',
      message:
        'La division passe avant l’addition : ta formule divise seulement B2 par 2. Mets l’addition entre parenthèses.',
    },
  ],
  hints: [
    'La moyenne de deux nombres : leur somme divisée par 2.',
    'Excel fait les divisions avant les additions. Il faut des parenthèses.',
    'La formule est {f:=(A2+B2)/2}.',
  ],
  solution: {
    explanation: '{f:=(A2+B2)/2} additionne d’abord les deux notes (23), puis divise par 2 : {num:11.5}.',
    apply: [{ set: { C2: '=(A2+B2)/2' } }],
  },
};

export const priorite: Exercise = {
  type: 'quiz',
  id: 'priorite',
  title: 'L’ordre des calculs',
  question: 'Que vaut {f:=2+3*4} ?',
  choices: [
    { id: 'a', label: '20', feedback: 'La multiplication passe avant l’addition : 3 × 4 d’abord.' },
    { id: 'b', label: '14' },
    { id: 'c', label: '24', feedback: '24 = 2 × 3 × 4 : le + reste une addition. 3 × 4 = 12, puis 2 + 12.' },
  ],
  correct: ['b'],
  hints: ['Comme en mathématiques : la multiplication avant l’addition.'],
  solution: {
    explanation: 'Excel calcule d’abord 3 × 4 = 12, puis 2 + 12 = 14. Pour 20, il faudrait {f:=(2+3)*4}.',
  },
};

export const moinsPuissance: Exercise = {
  type: 'quiz',
  id: 'moins-puissance',
  title: 'Un piège d’Excel',
  question: 'Que vaut {f:=-2^2} dans Excel ?',
  choices: [
    { id: 'a', label: '4' },
    {
      id: 'b',
      label: '-4',
      feedback:
        'C’est la réponse des mathématiques, mais dans Excel le signe moins placé devant un nombre passe avant la puissance.',
    },
    { id: 'c', label: '{err:VALUE}', feedback: 'La formule est valide : elle donne un nombre.' },
  ],
  correct: ['a'],
  hints: ['Excel applique d’abord le signe moins au 2, puis la puissance.'],
  solution: {
    explanation: 'Excel lit (-2)², soit 4. Pour obtenir -4, écris {f:=-(2^2)} ou {f:=0-2^2}.',
  },
};

export const nomComplet: Exercise = {
  type: 'formula',
  id: 'nom-complet',
  title: 'Assembler un prénom et un nom',
  instructions: 'En {cell:C2}, assemble le prénom et le nom, séparés par une espace, avec l’opérateur &.',
  sheet: {
    rows: 5,
    cols: 4,
    cells: {
      A1: { v: 'Prénom', bold: true },
      B1: { v: 'Nom', bold: true },
      C1: { v: 'Nom complet', bold: true },
      A2: 'Marie',
      B2: 'Curie',
    },
    columnWidths: { C: 140 },
    locked: ['A1:C1', 'A2:B2'],
  },
  target: 'C2',
  expected: { formula: '=A2&" "&B2' },
  rules: { perturb: [{ set: { A2: 'Pierre' }, label: 'avec un autre prénom' }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=A2&B2',
      message: 'Il manque l’espace entre le prénom et le nom : ajoute " " entre les deux.',
    },
  ],
  hints: [
    '& colle deux textes l’un à l’autre.',
    'Une espace s’écrit entre guillemets : " ".',
    'La formule est {f:=A2&" "&B2}.',
  ],
  solution: {
    explanation: '{f:=A2&" "&B2} colle le prénom, une espace et le nom : « Marie Curie ».',
    apply: [{ set: { C2: '=A2&" "&B2' } }],
  },
};

export const comparaison: Exercise = {
  type: 'formula',
  id: 'comparaison',
  title: 'Objectif dépassé ?',
  instructions:
    'En {cell:B3}, écris une formule qui renvoie {bool:true} si le chiffre d’affaires ({cell:B2}) dépasse strictement l’objectif ({cell:B1}), {bool:false} sinon.',
  sheet: {
    rows: 5,
    cols: 3,
    cells: {
      A1: { v: 'Objectif', bold: true },
      B1: { v: 10000, format: 'currency' },
      A2: { v: 'Chiffre d’affaires', bold: true },
      B2: { v: 12500, format: 'currency' },
      A3: { v: 'Objectif dépassé ?', bold: true },
    },
    columnWidths: { A: 150 },
    locked: ['A1:B2', 'A3'],
  },
  target: 'B3',
  expected: { formula: '=B2>B1' },
  rules: {
    perturb: [
      { set: { B2: 10000 }, label: 'quand le chiffre d’affaires est égal à l’objectif' },
      { set: { B2: 8000 }, label: 'quand l’objectif n’est pas atteint' },
    ],
  },
  hints: [
    'Une comparaison s’écrit avec > , < , >= , <= , = ou <>.',
    '« Dépasse strictement » se traduit par > .',
    'La formule est {f:=B2>B1}.',
  ],
  solution: {
    explanation:
      '{f:=B2>B1} compare les deux montants et renvoie {bool:true} car 12 500 est plus grand que 10 000.',
    apply: [{ set: { B3: '=B2>B1' } }],
  },
};

export const factureSimple: Exercise = {
  type: 'challenge',
  id: 'facture-simple',
  title: 'Défi : une facture simple',
  context: 'Tu prépares la facture d’un client qui achète trois chaises. Le taux de TVA est en {cell:B4}.',
  sheet: {
    rows: 7,
    cols: 4,
    cells: {
      A1: { v: 'Article', bold: true },
      B1: { v: 'Quantité', bold: true },
      C1: { v: 'Prix unitaire', bold: true },
      D1: { v: 'Montant', bold: true },
      A2: 'Chaise',
      B2: 3,
      C2: { v: 24.5, format: 'currency' },
      A3: { v: 'TVA', bold: true },
      A4: { v: 'Taux de TVA', bold: true },
      B4: { v: 0.2, format: 'percent' },
      A5: { v: 'Total TTC', bold: true },
    },
    formats: { D2: 'currency', D3: 'currency', D5: 'currency' },
    locked: ['A1:D1', 'A2:C2', 'A3:A5', 'B4'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:D2}, calcule le montant des chaises.',
      target: 'D2',
      expected: { formula: '=B2*C2' },
      rules: { forbidHardcodedNumbers: true },
      hints: ['Quantité × prix unitaire.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:D3}, calcule la TVA : le montant multiplié par le taux.',
      target: 'D3',
      expected: { formula: '=D2*B4' },
      rules: { forbidHardcodedNumbers: true },
      hints: ['Le taux est en B4 : utilise la cellule plutôt que 20 %.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:D5}, calcule le total TTC.',
      target: 'D5',
      expected: { formula: '=D2+D3' },
      hints: ['Le total TTC est le montant plus la TVA.'],
    },
    {
      kind: 'answer',
      question: 'Combien le client paie-t-il, en euros ?',
      answer: 88.2,
      tolerance: 0.005,
    },
  ],
  hints: ['Chaque calcul utilise les cellules des calculs précédents.'],
  solution: {
    explanation:
      'Montant : {f:=B2*C2} = {num:73.5} ; TVA : {f:=D2*B4} = {num:14.7} ; total : {f:=D2+D3} = {num:88.2} €.',
    apply: [{ set: { D2: '=B2*C2', D3: '=D2*B4', D5: '=D2+D3' } }],
  },
};
