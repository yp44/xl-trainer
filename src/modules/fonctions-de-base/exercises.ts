import type { Exercise } from '@sdk/exercises';
import { notesClasse, ventesSemestre } from './data';

export const totalVentes: Exercise = {
  type: 'formula',
  id: 'total-ventes',
  title: 'Le total du semestre',
  instructions: 'En {cell:B8}, calcule le total des ventes du semestre avec la fonction {fn:SUM}.',
  sheet: ventesSemestre(),
  target: 'B8',
  expected: { formula: '=SUM(B2:B7)' },
  rules: {
    requireFunctions: ['SUM'],
    forbidHardcodedNumbers: true,
    perturb: [{ set: { B4: 2000 }, label: 'quand les ventes de mars changent' }],
  },
  hints: [
    'Une fonction s’écrit : =, son nom, puis ses arguments entre parenthèses.',
    'L’argument de {fn:SUM} est la plage des ventes, de B2 à B7.',
    'La formule est {f:=SUM(B2:B7)}.',
  ],
  solution: {
    explanation: '{f:=SUM(B2:B7)} additionne toutes les cellules de B2 à B7, en une seule fonction.',
    apply: [{ set: { B8: '=SUM(B2:B7)' } }],
  },
};

const notes = notesClasse();

export const moyenneNotes: Exercise = {
  type: 'formula',
  id: 'moyenne-notes',
  title: 'La moyenne de la classe',
  instructions:
    'En {cell:B9}, calcule la moyenne des notes avec {fn:AVERAGE}. Attention : Chloé était absente.',
  sheet: { ...notes, cells: { ...notes.cells, A9: { v: 'Moyenne', bold: true } } },
  target: 'B9',
  expected: { formula: '=AVERAGE(B2:B7)' },
  rules: { requireFunctions: ['AVERAGE'], perturb: [{ set: { B3: 15 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=SUM(B2:B7)/6',
      message:
        'Tu divises par 6, mais Chloé est absente : il n’y a que 5 notes. {fn:AVERAGE} ignore le texte et divise par le nombre de notes.',
    },
  ],
  hints: [
    '{fn:AVERAGE} additionne les nombres de la plage et divise par leur nombre.',
    'La formule est {f:=AVERAGE(B2:B7)}.',
  ],
  solution: {
    explanation:
      '{f:=AVERAGE(B2:B7)} ignore le texte « absent » : elle fait la moyenne des 5 notes, soit 63 / 5 = 12,6.',
    apply: [{ set: { B9: '=AVERAGE(B2:B7)' } }],
  },
};

const comptage = {
  ...notes,
  cells: { ...notes.cells, D2: { v: 'Notes', bold: true }, D3: { v: 'Élèves', bold: true } },
};

export const nbNotes: Exercise = {
  type: 'formula',
  id: 'nb-notes',
  title: 'Combien de notes ?',
  instructions: 'En {cell:E2}, compte le nombre de notes avec {fn:COUNT}.',
  sheet: comptage,
  target: 'E2',
  expected: { formula: '=COUNT(B2:B7)' },
  rules: { requireFunctions: ['COUNT'] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=COUNTA(B2:B7)',
      message:
        '{fn:COUNTA} compte aussi le texte « absent ». Pour ne compter que les notes, utilise {fn:COUNT}.',
    },
  ],
  hints: [
    '{fn:COUNT} compte seulement les cellules qui contiennent un nombre.',
    'La formule est {f:=COUNT(B2:B7)}.',
  ],
  solution: {
    explanation:
      '{f:=COUNT(B2:B7)} renvoie 5 : la cellule « absent » contient du texte, elle n’est pas comptée.',
    apply: [{ set: { E2: '=COUNT(B2:B7)' } }],
  },
};

export const nbEleves: Exercise = {
  type: 'formula',
  id: 'nb-eleves',
  title: 'Combien d’élèves ?',
  instructions: 'En {cell:E3}, compte le nombre d’élèves (les noms en colonne A) avec {fn:COUNTA}.',
  sheet: comptage,
  target: 'E3',
  expected: { formula: '=COUNTA(A2:A7)' },
  rules: { requireFunctions: ['COUNTA'] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=COUNT(A2:A7)',
      message:
        '{fn:COUNT} ne compte que les nombres, et les noms sont du texte. Utilise {fn:COUNTA}, qui compte les cellules non vides.',
    },
  ],
  hints: [
    '{fn:COUNTA} compte toutes les cellules non vides : texte, nombres…',
    'La formule est {f:=COUNTA(A2:A7)}.',
  ],
  solution: {
    explanation: '{f:=COUNTA(A2:A7)} compte les 6 cellules non vides de la colonne des noms.',
    apply: [{ set: { E3: '=COUNTA(A2:A7)' } }],
  },
};

export const sommeAuto: Exercise = {
  type: 'manipulation',
  id: 'somme-auto',
  title: 'La somme automatique',
  instructions:
    'Sélectionne {cell:B8}, puis clique sur le bouton {kbd:Σ} (ou appuie sur {kbd:Alt}+{kbd:=}). Vérifie la plage proposée et valide avec {kbd:Entrée}.',
  sheet: ventesSemestre(),
  checks: [
    {
      kind: 'values',
      cells: { B8: '=SUM(B2:B7)' },
      message: 'Le total en {cell:B8} n’est pas encore le bon.',
    },
    {
      kind: 'usedAction',
      action: 'autosum',
      message: 'Le total est bon. Refais-le avec la Somme automatique ({kbd:Σ}) pour découvrir ce raccourci.',
    },
  ],
  hints: [
    'Le bouton {kbd:Σ} est dans la barre d’outils au-dessus de la feuille.',
    'Excel propose la plage des nombres juste au-dessus : B2:B7. Il suffit de valider.',
  ],
  solution: {
    explanation:
      'La Somme automatique écrit {f:=SUM(B2:B7)} pour toi : elle prend les nombres au-dessus de la cellule.',
    apply: [{ set: { B8: '=SUM(B2:B7)' } }],
  },
};

export const quizMoyenneVide: Exercise = {
  type: 'quiz',
  id: 'quiz-moyenne-vide',
  title: 'Une cellule vide dans la moyenne',
  question: 'A1 vaut 10, A2 vaut 20, A3 est vide et A4 vaut 30. Que renvoie {f:=AVERAGE(A1:A4)} ?',
  sheet: { rows: 5, cols: 2, cells: { A1: 10, A2: 20, A4: 30 } },
  choices: [
    { id: 'a', label: '20' },
    {
      id: 'b',
      label: '15',
      feedback:
        'Ce serait le cas si la cellule vide comptait pour 0. {fn:AVERAGE} ignore les cellules vides.',
    },
    {
      id: 'c',
      label: '{err:DIV0}',
      feedback: 'Cette erreur n’apparaît que si la plage ne contient aucun nombre.',
    },
  ],
  correct: ['a'],
  hints: ['Combien de nombres la plage contient-elle vraiment ?'],
  solution: { explanation: '{fn:AVERAGE} ignore A3 : (10 + 20 + 30) / 3 = 20.' },
};
