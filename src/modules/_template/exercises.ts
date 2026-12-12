// Les exercices du module, un exemple de chaque type (docs/MODULE_SDK.md §6).
// Règles à respecter :
// - les formules sont écrites une seule fois, en syntaxe anglaise canonique (=SUM(A1:A3)) ;
//   l'application les affiche en français ou en anglais selon le choix de l'élève ;
// - les textes utilisent le texte enrichi : {cell:B2}, {fn:SUM}, {f:=SUM(D2:D6)}, {kbd:Entrée} ;
// - l'id d'un exercice ne change jamais après publication (clé de progression) ;
// - chaque résultat attendu doit être exactement celui d'Excel 365.
import type { Exercise } from '@sdk/exercises';
import { listeDeCourses } from './data';

// 1. Exercice de formule : l'élève écrit une formule, comparée par sa valeur au résultat attendu.
export const premierMontant: Exercise = {
  type: 'formula',
  id: 'premier-montant',
  title: 'Le montant du pain',
  instructions: 'En {cell:D2}, calcule le montant du pain : la quantité multipliée par le prix unitaire.',
  sheet: listeDeCourses(),
  target: 'D2',
  expected: { formula: '=B2*C2' },
  rules: {
    // Refuse 2*1.2 : la formule doit utiliser les cellules.
    forbidHardcodedNumbers: true,
    // Rejoue la formule de l'élève avec d'autres données pour vérifier qu'elle est générale.
    perturb: [{ set: { B2: 5 }, label: 'quand la quantité change' }],
  },
  // Messages ciblés pour les erreurs fréquentes (en plus des diagnostics automatiques).
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=B2+C2',
      message: 'Tu as additionné la quantité et le prix. Le montant est leur produit : utilise *.',
    },
  ],
  // Indices progressifs : du plus général au plus précis.
  hints: [
    'La quantité est en {cell:B2}, le prix unitaire en {cell:C2}.',
    'Dans Excel, la multiplication s’écrit avec * .',
    'La formule est {f:=B2*C2}.',
  ],
  solution: {
    explanation: '{f:=B2*C2} multiplie la quantité (2) par le prix unitaire (1,20 €) : 2,40 €.',
    // Ce que le bouton « Voir la solution » écrit dans la feuille.
    apply: [{ set: { D2: '=B2*C2' } }],
  },
};

// 2. QCM : une ou plusieurs bonnes réponses, avec un retour pour chaque mauvaise réponse.
export const quizReference: Exercise = {
  type: 'quiz',
  id: 'quiz-reference',
  title: 'Pourquoi des références ?',
  question: 'Pourquoi écrire {f:=B2*C2} plutôt que le résultat 2,4 ?',
  choices: [
    { id: 'a', label: 'Pour que le calcul soit plus rapide', feedback: 'La vitesse est la même.' },
    { id: 'b', label: 'Pour que le résultat se mette à jour quand une donnée change' },
    {
      id: 'c',
      label: 'Parce qu’Excel refuse les nombres tapés',
      feedback: 'Excel accepte un nombre tapé, mais il ne se recalcule jamais.',
    },
  ],
  correct: ['b'],
  hints: ['Que se passe-t-il si tu changes la quantité en {cell:B2} ?'],
  solution: {
    explanation: 'Une formule qui utilise des références est recalculée dès qu’une donnée change.',
  },
};

// 3. Manipulation : l'élève agit sur la feuille ; des vérifications contrôlent le résultat.
export const recopierMontants: Exercise = {
  type: 'manipulation',
  id: 'recopier-montants',
  title: 'Recopier la formule',
  instructions:
    'La formule de {cell:D2} est écrite. Recopie-la jusqu’en {cell:D6} avec la poignée de recopie (le petit carré en bas à droite de la cellule).',
  sheet: { ...listeDeCourses(), cells: { ...listeDeCourses().cells, D2: '=B2*C2' } },
  checks: [
    // Une formule canonique dans `values` : la cellule doit avoir la même valeur que cette formule.
    {
      kind: 'values',
      cells: { D3: '=B3*C3', D4: '=B4*C4', D5: '=B5*C5', D6: '=B6*C6' },
      message: 'Les montants de {cell:D3:D6} ne sont pas encore tous calculés.',
    },
    // Vérifie que l'élève a bien utilisé la poignée de recopie.
    { kind: 'usedAction', action: 'fillHandle' },
  ],
  hints: [
    'Sélectionne {cell:D2}, puis fais glisser le petit carré vert jusqu’en {cell:D6}.',
    'La recopie décale les références : en {cell:D3}, la formule devient {f:=B3*C3}.',
  ],
  solution: {
    explanation:
      'En recopiant {f:=B2*C2} vers le bas, Excel écrit {f:=B3*C3}, {f:=B4*C4}… jusqu’à la ligne 6.',
    apply: [{ set: { D3: '=B3*C3', D4: '=B4*C4', D5: '=B5*C5', D6: '=B6*C6' } }],
  },
};

// 4. Défi : plusieurs tâches enchaînées sur la même feuille, sans indice de méthode.
export const totalCourses: Exercise = {
  type: 'challenge',
  id: 'total-courses',
  title: 'Défi : le total des courses',
  context: 'Tu fais les comptes de la semaine. Les montants de chaque article restent à calculer.',
  sheet: { ...listeDeCourses(), cells: { ...listeDeCourses().cells, A7: { v: 'Total', bold: true } } },
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:D2:D6}, calcule le montant de chaque article.',
      target: 'D2:D6',
      expected: { formula: '=B2*C2' },
      rules: { forbidHardcodedNumbers: true },
      hints: ['Écris la formule en {cell:D2}, puis recopie-la.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:D7}, calcule le total avec {fn:SUM}.',
      target: 'D7',
      expected: { formula: '=SUM(D2:D6)' },
      rules: { requireFunctions: ['SUM'] },
      hints: ['{fn:SUM} additionne une plage : {f:=SUM(D2:D6)}.'],
    },
    {
      kind: 'answer',
      question: 'Combien coûtent les courses, en euros ?',
      answer: 19.75,
      tolerance: 0.005,
    },
  ],
  hints: ['Commence par les montants : le total en dépend.'],
  solution: {
    explanation: 'Montants : {f:=B2*C2} recopiée jusqu’en ligne 6 ; total : {f:=SUM(D2:D6)}, soit 19,75 €.',
    apply: [
      {
        set: {
          D2: '=B2*C2',
          D3: '=B3*C3',
          D4: '=B4*C4',
          D5: '=B5*C5',
          D6: '=B6*C6',
          D7: '=SUM(D2:D6)',
        },
      },
    ],
  },
};
