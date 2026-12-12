import type { Exercise } from '@sdk/exercises';

export const quizEgal: Exercise = {
  type: 'quiz',
  id: 'quiz-egal',
  title: 'Commencer une formule',
  question: 'Que tapes-tu en premier pour écrire une formule ?',
  choices: [
    {
      id: 'a',
      label: 'Le nom de la fonction',
      feedback: 'Sans signe = devant, Excel garde ce que tu tapes comme du texte.',
    },
    { id: 'b', label: 'Le signe =' },
    { id: 'c', label: 'Une parenthèse', feedback: 'Les parenthèses viennent après le nom de la fonction.' },
  ],
  correct: ['b'],
  hints: ['Regarde la barre de formule de la feuille de démonstration.'],
  solution: { explanation: 'Une formule commence toujours par le signe =, par exemple {f:=B2+B3}.' },
};

export const totalVentes: Exercise = {
  type: 'formula',
  id: 'total-ventes',
  title: 'Le total des ventes',
  instructions: 'En {cell:B5}, calcule le total des ventes de B2 à B4 avec une formule.',
  sheet: {
    rows: 7,
    cols: 4,
    cells: {
      A1: { v: 'Jour', bold: true },
      B1: { v: 'Ventes', bold: true },
      A2: 'Lundi',
      B2: 20,
      A3: 'Mardi',
      B3: 25,
      A4: 'Mercredi',
      B4: 30,
      A5: { v: 'Total', bold: true },
    },
    locked: ['A1:B4'],
  },
  target: 'B5',
  expected: { formula: '=SUM(B2:B4)' },
  rules: {
    forbidHardcodedNumbers: true,
    perturb: [{ set: { B3: 40 }, label: 'quand les ventes de mardi changent' }],
  },
  hints: [
    'Commence par le signe =.',
    'La fonction {fn:SUM} additionne une plage.',
    'La formule a la forme {f:=SUM(B2:B4)}.',
  ],
  solution: {
    explanation:
      '{f:=SUM(B2:B4)} additionne les cellules de B2 à B4. Si une vente change, le total se met à jour tout seul.',
    apply: [{ set: { B5: '=SUM(B2:B4)' } }],
  },
};
