import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const ELEVES = ['Alice', 'Bilal', 'Chloé', 'David', 'Emma', 'Farid', 'Inès'];
const NOTES: CellSpec[] = [14, 'absent', 9.5, 16, 0, 12, 11];

export const moyenneClasse: Exercise = {
  type: 'formula',
  id: 'moyenne-classe',
  title: 'La moyenne de la classe',
  instructions: 'En {cell:B9}, calcule la moyenne des notes de la classe.',
  sheet: {
    rows: 11,
    cols: 3,
    cells: {
      A1: h('Élève'),
      B1: h('Note'),
      A9: h('Moyenne'),
      ...Object.fromEntries(
        ELEVES.flatMap((e, i) => [
          [`A${i + 2}`, e],
          [`B${i + 2}`, NOTES[i]!],
        ]),
      ),
    },
    formats: { B9: 'number' },
    locked: ['A1:B8', 'A9'],
  },
  target: 'B9',
  expected: { formula: '=AVERAGE(B2:B8)' },
  rules: { requireFunctions: ['AVERAGE'], forbidHardcodedNumbers: true, perturb: [{ set: { B5: 20 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=SUM(B2:B8)/7',
      message: 'Diviser par 7 compte l’élève absent. {fn:AVERAGE} ne divise que par le nombre de notes.',
    },
  ],
  hints: ['{fn:AVERAGE} ignore le texte « absent » mais compte le 0 d’Emma.'],
  solution: {
    explanation:
      '{f:=AVERAGE(B2:B8)} : {num:62.5} points pour 6 notes, soit environ {num:10.42}. Bilal, absent, ne compte pas.',
    apply: [{ set: { B9: { v: '=AVERAGE(B2:B8)', format: 'number' } } }],
  },
};

export const videOuZero: Exercise = {
  type: 'quiz',
  id: 'vide-ou-zero',
  title: 'Un vide et un zéro',
  question:
    '{cell:A1} contient 10, {cell:A2} est vide, {cell:A3} contient 0 et {cell:A4} contient 20. Que renvoie {f:=AVERAGE(A1:A4)} ?',
  sheet: { rows: 5, cols: 2, cells: { A1: 10, A3: 0, A4: 20 }, locked: ['A1:A4'] },
  choices: [
    { id: 'a', label: '{num:7.5}', feedback: 'La cellule vide n’est pas comptée : on divise par 3.' },
    { id: 'b', label: '{num:10}' },
    { id: 'c', label: '{num:15}', feedback: 'Le zéro, lui, est compté.' },
  ],
  correct: ['b'],
  hints: ['Combien de nombres y a-t-il vraiment ?'],
  solution: { explanation: 'Trois nombres : 10, 0 et 20. (10 + 0 + 20) ÷ 3 = {num:10}.' },
};

export const aucunNombre: Exercise = {
  type: 'quiz',
  id: 'aucun-nombre',
  title: 'Aucune note',
  question: 'Toutes les cellules de {cell:B2:B5} contiennent « absent ». Que renvoie {f:=AVERAGE(B2:B5)} ?',
  choices: [
    { id: 'a', label: '{num:0}', feedback: 'Il n’y a rien à diviser : Excel signale une erreur.' },
    {
      id: 'b',
      label: '{err:VALUE}',
      feedback: 'Le texte d’une plage est ignoré sans erreur ; le problème vient de la division.',
    },
    { id: 'c', label: '{err:DIV0}' },
  ],
  correct: ['c'],
  hints: ['Par combien faudrait-il diviser ?'],
  solution: { explanation: 'Aucun nombre : la somme est divisée par 0, d’où {err:DIV0}.' },
};

export const bulletin: Exercise = {
  type: 'challenge',
  id: 'bulletin',
  title: 'Cas réel : le bulletin',
  context:
    'Chaque élève a passé trois contrôles. Une case vide signale un contrôle manqué, qui ne doit pas compter.',
  sheet: {
    rows: 8,
    cols: 5,
    cells: {
      A1: h('Élève'),
      B1: h('Contrôle 1'),
      C1: h('Contrôle 2'),
      D1: h('Contrôle 3'),
      E1: h('Moyenne'),
      A2: 'Alice',
      B2: 14,
      C2: 12,
      D2: 16,
      A3: 'Bilal',
      B3: 8,
      D3: 11,
      A4: 'Chloé',
      B4: 15,
      C4: 17,
      D4: 13,
      A5: 'David',
      B5: 9,
      C5: 0,
      D5: 12,
    },
    formats: { 'E2:E5': 'number' },
    columnWidths: { B: 90, C: 90, D: 90 },
    locked: ['A1:E1', 'A2:D5'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:E2:E5}, calcule la moyenne de chaque élève.',
      target: 'E2:E5',
      expected: { formula: '=AVERAGE(B2:D2)' },
      rules: { requireFunctions: ['AVERAGE'] },
      hints: ['{f:=AVERAGE(B2:D2)}, recopiée vers le bas.'],
    },
    {
      kind: 'answer',
      question: 'Quelle est la moyenne de Bilal, qui a manqué un contrôle ?',
      answer: 9.5,
      hints: ['La case vide ne compte pas : (8 + 11) ÷ 2.'],
    },
  ],
  hints: ['Vide : ignoré. Zéro : compté.'],
  solution: {
    explanation:
      '{f:=AVERAGE(B2:D2)} recopiée. Bilal : {num:9.5} (deux notes). David : {num:7}, car son 0 compte.',
    apply: [
      {
        set: Object.fromEntries(
          [2, 3, 4, 5].map((r) => [`E${r}`, { v: `=AVERAGE(B${r}:D${r})`, format: 'number' as const }]),
        ),
      },
    ],
  },
};
