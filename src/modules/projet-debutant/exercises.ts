import type { Exercise } from '@sdk/exercises';
import { budget, POSTES_TRIES, postesCells } from './data';

const rows = [2, 3, 4, 5, 6, 7];

export const pourquoiAbsolue: Exercise = {
  type: 'quiz',
  id: 'pourquoi-absolue',
  title: 'La part de chaque poste',
  question:
    'Le total général est en {cell:E9}. Tu écris en {cell:F2} la part du premier poste, puis tu la recopies jusqu’en F7. Quelle formule écrire en F2 ?',
  choices: [
    {
      id: 'a',
      label: '{f:=E2/E9}',
      feedback: 'Recopiée, elle deviendrait {f:=E3/E10} : E10 est vide, d’où {err:DIV0}.',
    },
    { id: 'b', label: '{f:=E2/$E$9}' },
    {
      id: 'c',
      label: '{f:=$E$2/$E$9}',
      feedback: 'Toutes les lignes calculeraient alors la part du premier poste.',
    },
  ],
  correct: ['b'],
  hints: ['Quelle référence doit suivre la ligne, et laquelle doit rester fixe ?'],
  solution: {
    explanation:
      'E2 doit suivre la ligne du poste, E9 doit rester fixe : {f:=E2/$E$9}. Recopiée en F3, elle devient {f:=E3/$E$9}.',
  },
};

export const budgetTrimestre: Exercise = {
  type: 'challenge',
  id: 'budget-trimestre',
  title: 'Défi : le budget du trimestre',
  context:
    'Voici tes dépenses de janvier à mars. Complète le budget, tâche par tâche, en commençant par le tri.',
  sheet: budget(),
  features: { sort: true, formats: true },
  tasks: [
    {
      kind: 'manipulation',
      instructions:
        'Trie les postes de {cell:A2:D7} par ordre alphabétique, en gardant chaque ligne entière.',
      checks: [
        {
          kind: 'sorted',
          range: 'A1:D7',
          by: [{ col: 'A', order: 'asc' }],
          header: true,
          message: 'Les postes doivent aller d’Assurance à Transport, sous la ligne d’en-tête.',
        },
      ],
      hints: ['Clique sur une cellule du tableau, puis Trier… : colonne Poste, ordre Croissant.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:E2:E7}, calcule le total du trimestre de chaque poste.',
      target: 'E2:E7',
      expected: { formula: '=SUM(B2:D2)' },
      rules: { requireFunctions: ['SUM'], forbidHardcodedNumbers: true },
      hints: ['{f:=SUM(B2:D2)} en E2, puis recopie jusqu’en E7.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:B9:E9}, calcule le total de chaque colonne.',
      target: 'B9:E9',
      expected: { formula: '=SUM(B2:B7)' },
      rules: { requireFunctions: ['SUM'], forbidHardcodedNumbers: true },
      hints: ['{f:=SUM(B2:B7)} en B9, puis recopie vers la droite jusqu’en E9.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:F2:F7}, calcule la part de chaque poste dans le total général de {cell:E9}.',
      target: 'F2:F7',
      expected: { formula: '=E2/$E$9' },
      rules: { forbidHardcodedNumbers: true },
      hints: ['Le total général ne doit pas bouger quand tu recopies : {f:=E2/$E$9}.'],
    },
    {
      kind: 'manipulation',
      instructions:
        'Affiche les montants de {cell:B2:E7} et les totaux de {cell:B9:E9} au format Monétaire, et les parts de {cell:F2:F7} au format Pourcentage.',
      checks: [
        { kind: 'format', range: 'B2:E7', format: 'currency' },
        { kind: 'format', range: 'B9:E9', format: 'currency' },
        { kind: 'format', range: 'F2:F7', format: 'percent' },
      ],
      hints: ['Sélectionne chaque plage, puis choisis le format dans le menu des formats.'],
    },
    {
      kind: 'answer',
      question: 'Combien as-tu dépensé en tout, sur le trimestre, pour les loisirs ?',
      answer: 325,
      hints: ['Regarde la colonne Total, sur la ligne Loisirs.'],
    },
  ],
  hints: ['Trie avant d’écrire les formules.'],
  solution: {
    explanation:
      'Tri par poste. E2 : {f:=SUM(B2:D2)}. B9 : {f:=SUM(B2:B7)}. F2 : {f:=E2/$E$9}. Formats Monétaire et Pourcentage. Le trimestre coûte 4 410 €, dont 325 € de loisirs.',
    apply: [
      {
        set: {
          ...Object.fromEntries(
            Object.entries(postesCells(POSTES_TRIES)).map(([a, v]) => [
              a,
              typeof v === 'number' ? { v, format: 'currency' as const } : v,
            ]),
          ),
          ...Object.fromEntries(
            rows.map((r) => [`E${r}`, { v: `=SUM(B${r}:D${r})`, format: 'currency' as const }]),
          ),
          ...Object.fromEntries(
            ['B', 'C', 'D', 'E'].map((c) => [
              `${c}9`,
              { v: `=SUM(${c}2:${c}7)`, format: 'currency' as const },
            ]),
          ),
          ...Object.fromEntries(rows.map((r) => [`F${r}`, { v: `=E${r}/$E$9`, format: 'percent' as const }])),
        },
      },
    ],
  },
};
