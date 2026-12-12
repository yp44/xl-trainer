import type { Exercise } from '@sdk/exercises';
import { commande } from './data';

const ligne = <T>(col: string, from: number, to: number, f: (r: number) => T) =>
  Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [`${col}${from + i}`, f(from + i)]));

const MOIS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
// Excel recognises the day and month names of its own language: the sheet uses the English
// names when the functions are in English.
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const mot = (fr: string[], en: string[], i: number) => ({ v: fr[i]!, en: en[i]! });

export const recopierFormule: Exercise = {
  type: 'manipulation',
  id: 'recopier-formule',
  title: 'Recopier une formule',
  instructions:
    'La formule de {cell:D2} calcule le montant du premier produit. Recopie-la jusqu’en {cell:D10} avec la poignée de recopie : le petit carré en bas à droite de la cellule.',
  sheet: { ...commande(), cells: { ...commande().cells, D2: '=B2*C2' } },
  checks: [
    { kind: 'formulaShape', range: 'D2:D10', like: '=B2*C2' },
    {
      kind: 'usedAction',
      action: 'fillHandle',
      message: 'Les montants sont justes. Refais-le avec la poignée de recopie : c’est bien plus rapide.',
    },
  ],
  hints: [
    'Sélectionne D2, puis fais glisser le petit carré jusqu’en D10.',
    'Un double-clic sur la poignée recopie jusqu’à la fin des données de la colonne voisine.',
  ],
  solution: {
    explanation:
      'La recopie décale les références d’une ligne à chaque cellule : D3 contient {f:=B3*C3}, D10 {f:=B10*C10}.',
    apply: [{ set: ligne('D', 3, 10, (r) => `=B${r}*C${r}`) }],
  },
};

export const formuleEnD5: Exercise = {
  type: 'quiz',
  id: 'formule-en-d5',
  title: 'Après la recopie',
  question:
    '{cell:D2} contient {f:=B2*C2}. Tu la recopies vers le bas jusqu’en D10. Que contient {cell:D5} ?',
  choices: [
    {
      id: 'a',
      label: '{f:=B2*C2}',
      feedback: 'La recopie décale les références : chaque ligne utilise ses propres cellules.',
    },
    { id: 'b', label: '{f:=B5*C5}' },
    {
      id: 'c',
      label: '{f:=B3*C3}',
      feedback: 'D5 est trois lignes sous D2 : les références descendent de trois lignes.',
    },
  ],
  correct: ['b'],
  hints: ['De D2 à D5, on descend de trois lignes.'],
  solution: {
    explanation: 'De D2 à D5, la formule descend de trois lignes, et ses références aussi : {f:=B5*C5}.',
  },
};

export const mois: Exercise = {
  type: 'manipulation',
  id: 'mois',
  title: 'Les douze mois',
  instructions:
    '{cell:A2} contient le premier mois de l’année. Avec la poignée de recopie, crée la liste des douze mois jusqu’en {cell:A13}.',
  sheet: {
    rows: 15,
    cols: 3,
    cells: { A1: { v: 'Mois', bold: true }, A2: mot(MOIS, MONTHS, 0) },
    locked: ['A1'],
  },
  checks: [
    {
      kind: 'values',
      cells: Object.fromEntries(MOIS.map((_, i) => [`A${i + 2}`, mot(MOIS, MONTHS, i)])),
      message: 'La liste doit aller du premier mois, en A2, au douzième, en A13.',
    },
    { kind: 'usedAction', action: 'fillHandle' },
  ],
  hints: ['Sélectionne A2 et tire la poignée vers le bas jusqu’à la ligne 13.'],
  solution: {
    explanation:
      'Excel reconnaît les noms de mois de sa langue : la recopie du premier mois donne la suite, jusqu’au douzième.',
    apply: [{ set: Object.fromEntries(MOIS.map((_, i) => [`A${i + 2}`, mot(MOIS, MONTHS, i)])) }],
  },
};

export const seriePas: Exercise = {
  type: 'manipulation',
  id: 'serie-pas',
  title: 'Une série de 5 en 5',
  instructions:
    '{cell:B2} et {cell:B3} contiennent 5 et 10. Sélectionne les deux cellules, puis tire la poignée jusqu’en {cell:B11} pour continuer la série.',
  sheet: { rows: 14, cols: 3, cells: { B1: { v: 'Palier', bold: true }, B2: 5, B3: 10 }, locked: ['B1'] },
  checks: [
    {
      kind: 'values',
      cells: ligne('B', 2, 11, (r) => (r - 1) * 5),
      message: 'La série doit aller de 5 à 50, de 5 en 5, jusqu’en B11.',
    },
    { kind: 'usedAction', action: 'fillHandle' },
  ],
  hints: [
    'Il faut sélectionner les deux premiers nombres : Excel en déduit le pas.',
    'Avec un seul nombre sélectionné, la recopie le copie sans l’augmenter.',
  ],
  solution: {
    explanation: 'Avec 5 et 10 sélectionnés, Excel calcule le pas (5) et continue : 15, 20… 50.',
    apply: [{ set: ligne('B', 4, 11, (r) => (r - 1) * 5) }],
  },
};

export const nombreSeul: Exercise = {
  type: 'quiz',
  id: 'nombre-seul',
  title: 'Recopier un seul nombre',
  question:
    'Tu tapes 7 en {cell:A1}, puis tu tires la poignée jusqu’en A5, sans touche du clavier. Qu’obtiens-tu ?',
  choices: [
    { id: 'a', label: '7 dans toutes les cellules' },
    {
      id: 'b',
      label: '7, 8, 9, 10, 11',
      feedback:
        'Avec un seul nombre, Excel le copie. Pour une série, maintiens {kbd:Ctrl} pendant la recopie, ou donne les deux premiers nombres.',
    },
    {
      id: 'c',
      label: 'Rien : il faut deux nombres',
      feedback: 'La recopie fonctionne : elle copie simplement le nombre.',
    },
  ],
  correct: ['a'],
  hints: ['Excel ne peut pas deviner le pas à partir d’un seul nombre.'],
  solution: {
    explanation: 'Un seul nombre est copié tel quel. {kbd:Ctrl} pendant la recopie donne la série 7, 8, 9…',
  },
};

export const jours: Exercise = {
  type: 'manipulation',
  id: 'jours',
  title: 'Les jours de la semaine',
  instructions:
    '{cell:B1} contient le premier jour de la semaine. Recopie vers la droite jusqu’en {cell:H1} pour obtenir toute la semaine.',
  sheet: {
    rows: 4,
    cols: 9,
    cells: { A1: { v: 'Semaine', bold: true }, B1: mot(JOURS, DAYS, 0) },
    locked: ['A1'],
  },
  checks: [
    {
      kind: 'values',
      cells: Object.fromEntries(JOURS.map((_, i) => [`${'BCDEFGH'[i]}1`, mot(JOURS, DAYS, i)])),
      message: 'La semaine doit compter sept jours, de B1 à H1.',
    },
    { kind: 'usedAction', action: 'fillHandle' },
  ],
  hints: ['La poignée se tire aussi vers la droite.'],
  solution: {
    explanation:
      'Comme les mois, les jours de la semaine forment une liste qu’Excel prolonge, jusqu’au septième jour.',
    apply: [{ set: Object.fromEntries(JOURS.map((_, i) => [`${'BCDEFGH'[i]}1`, mot(JOURS, DAYS, i)])) }],
  },
};

const heures = [8, 7, 8, 6, 4];
const tarifs = [40, 40, 30, 30, 35];

export const planning: Exercise = {
  type: 'challenge',
  id: 'planning',
  title: 'Défi : le planning de la semaine',
  context:
    'Tu prépares le planning d’un intervenant pour la semaine. Les heures et le tarif horaire de chaque jour sont donnés.',
  sheet: {
    rows: 9,
    cols: 5,
    cells: {
      A1: { v: 'Jour', bold: true },
      B1: { v: 'Heures', bold: true },
      C1: { v: 'Tarif horaire', bold: true },
      D1: { v: 'Coût', bold: true },
      A2: mot(JOURS, DAYS, 0),
      ...Object.fromEntries(heures.map((h, i) => [`B${i + 2}`, h])),
      ...Object.fromEntries(tarifs.map((t, i) => [`C${i + 2}`, { v: t, format: 'currency' as const }])),
    },
    formats: { 'D2:D6': 'currency' },
    locked: ['A1:D1', 'B2:C6'],
  },
  tasks: [
    {
      kind: 'manipulation',
      instructions:
        'En {cell:A2:A6}, complète les cinq jours travaillés, à partir du jour écrit en {cell:A2}.',
      checks: [
        {
          kind: 'values',
          cells: Object.fromEntries(JOURS.slice(0, 5).map((_, i) => [`A${i + 2}`, mot(JOURS, DAYS, i)])),
          message: 'Il faut les cinq premiers jours de la semaine, de A2 à A6.',
        },
      ],
      hints: ['La poignée de recopie prolonge les jours de la semaine.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:D2:D6}, calcule le coût de chaque jour : heures × tarif horaire.',
      target: 'D2:D6',
      expected: { formula: '=B2*C2' },
      rules: { forbidHardcodedNumbers: true },
      hints: ['Écris la formule en D2, puis recopie-la jusqu’en D6.'],
    },
    {
      kind: 'answer',
      question: 'Combien coûte la semaine, en euros ?',
      answer: 1160,
      hints: ['Additionne les coûts des cinq jours.'],
    },
  ],
  hints: ['Chaque jour a son propre tarif : la formule doit le suivre quand tu la recopies.'],
  solution: {
    explanation:
      'Jours : recopie du premier jour jusqu’en A6. Coûts : {f:=B2*C2} recopiée jusqu’en D6 (320, 280, 240, 180 et 140 €). Total : 1 160 €.',
    apply: [
      {
        set: {
          ...Object.fromEntries(JOURS.slice(1, 5).map((_, i) => [`A${i + 3}`, mot(JOURS, DAYS, i + 1)])),
          ...ligne('D', 2, 6, (r) => `=B${r}*C${r}`),
        },
      },
    ],
  },
};
