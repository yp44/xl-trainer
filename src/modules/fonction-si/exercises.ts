import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6, 7];

export const fraisPort: Exercise = {
  type: 'formula',
  id: 'frais-port',
  title: 'Les frais de port',
  instructions:
    'La livraison est offerte à partir de 50 € de commande ; sinon elle coûte le forfait de {cell:F1}. En {cell:C2}, calcule les frais de port, puis recopie jusqu’en {cell:C7}.',
  sheet: {
    rows: 9,
    cols: 6,
    cells: {
      A1: h('Commande'),
      B1: h('Montant'),
      C1: h('Port'),
      E1: h('Forfait'),
      F1: { v: 4.9, format: 'currency' },
      E2: h('Seuil'),
      F2: { v: 50, format: 'currency' },
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, `C-${101 + i}`],
          [`B${r}`, { v: [32, 50, 74.5, 49.99, 120, 18][i]!, format: 'currency' as const }],
        ]),
      ),
    },
    formats: { 'C2:C7': 'currency' },
    locked: ['A1:C1', 'E1:F2', 'A2:B7'],
  },
  target: 'C2:C7',
  expected: { formula: '=IF(B2>=$F$2,0,$F$1)' },
  rules: {
    requireFunctions: ['IF'],
    forbidHardcodedNumbers: { allow: [0] },
    perturb: [{ set: { F1: 6.5, F2: 60 } }],
  },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=IF(B2>$F$2,0,$F$1)',
      message: 'Une commande de 50 € tout juste a droit à la livraison offerte : « à partir de » s’écrit >=.',
    },
  ],
  hints: [
    'Le test : le montant atteint-il le seuil ?',
    '{f:=IF(B2>=$F$2,0,$F$1)}, avec des $ pour que F1 et F2 ne bougent pas.',
  ],
  solution: {
    explanation:
      '{f:=IF(B2>=$F$2,0,$F$1)} : 0 à partir de 50 €, sinon le forfait. La commande à 49,99 € paie le port.',
    apply: [
      {
        set: Object.fromEntries(
          R.map((r) => [`C${r}`, { v: `=IF(B${r}>=$F$2,0,$F$1)`, format: 'currency' as const }]),
        ),
      },
    ],
  },
};

export const sansSinon: Exercise = {
  type: 'quiz',
  id: 'sans-sinon',
  title: 'Sans troisième argument',
  question: '{cell:A1} contient 8. Que renvoie {f:=IF(A1>=10,"Admis")} ?',
  choices: [
    {
      id: 'a',
      label: 'Une cellule vide',
      feedback: 'Pour une cellule vide, il faut écrire "" en troisième argument.',
    },
    { id: 'b', label: '{bool:false}' },
    {
      id: 'c',
      label: '{err:VALUE}',
      feedback: 'Le troisième argument est facultatif : il n’y a pas d’erreur.',
    },
  ],
  correct: ['b'],
  hints: ['Le test est faux et rien n’est prévu dans ce cas.'],
  solution: { explanation: 'Sans troisième argument, un test faux renvoie {bool:false}.' },
};

export const guillemets: Exercise = {
  type: 'quiz',
  id: 'guillemets',
  title: 'Les guillemets',
  question: 'Que renvoie {f:=IF(A1>=10,Admis,"Refusé")}, quand A1 contient 12 ?',
  choices: [
    { id: 'a', label: 'Admis', feedback: 'Sans guillemets, Admis n’est pas un texte pour Excel.' },
    { id: 'b', label: '{err:NAME}' },
    { id: 'c', label: '{err:VALUE}' },
  ],
  correct: ['b'],
  hints: ['Comment Excel lit-il un mot sans guillemets ?'],
  solution: {
    explanation:
      'Sans guillemets, Excel cherche un nom défini « Admis » : il n’existe pas, d’où {err:NAME}. Il faut {f:"Admis"}.',
  },
};

export const stock: Exercise = {
  type: 'challenge',
  id: 'stock',
  title: 'Cas réel : réapprovisionner le stock',
  context: 'Un article doit être commandé quand son stock passe sous son seuil d’alerte.',
  sheet: {
    rows: 9,
    cols: 5,
    cells: {
      A1: h('Article'),
      B1: h('Stock'),
      C1: h('Seuil'),
      D1: h('Action'),
      ...Object.fromEntries(
        [
          ['Vis', 120, 100],
          ['Écrous', 45, 80],
          ['Clous', 300, 150],
          ['Chevilles', 60, 60],
          ['Rondelles', 15, 50],
          ['Boulons', 90, 70],
        ].flatMap(([a, s, t], i) => [
          [`A${i + 2}`, a],
          [`B${i + 2}`, s],
          [`C${i + 2}`, t],
        ]),
      ),
    },
    locked: ['A1:D1', 'A2:C7'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:D2:D7}, affiche « Commander » si le stock est sous le seuil, sinon rien (une cellule vide).',
      target: 'D2:D7',
      expected: { formula: '=IF(B2<C2,"Commander","")' },
      rules: { requireFunctions: ['IF'] },
      hints: ['Le texte vide s’écrit "".'],
    },
    {
      kind: 'answer',
      question: 'Combien d’articles faut-il commander ?',
      answer: 2,
      hints: ['Compte les « Commander ».'],
    },
  ],
  hints: ['« Sous le seuil » : strictement inférieur.'],
  solution: {
    explanation:
      '{f:=IF(B2<C2,"Commander","")} : les écrous et les rondelles. Les chevilles, au seuil exactement, ne sont pas sous le seuil.',
    apply: [{ set: Object.fromEntries(R.map((r) => [`D${r}`, `=IF(B${r}<C${r},"Commander","")`])) }],
  },
};
