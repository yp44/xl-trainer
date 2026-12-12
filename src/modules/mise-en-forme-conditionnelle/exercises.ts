import type { Exercise } from '@sdk/exercises';
import { deuxRegles, notes, stock, taches } from './data';

const cf = { conditional: true };

export const notesRouges: Exercise = {
  type: 'manipulation',
  id: 'notes-rouges',
  title: 'Les notes sous la moyenne',
  instructions:
    'Mets en évidence les notes de {cell:B2:B9} inférieures à {num:10}, avec « Remplissage rouge clair avec texte rouge foncé ».',
  sheet: notes(),
  features: cf,
  checks: [
    {
      kind: 'conditionalFormat',
      range: 'B2:B9',
      like: { kind: 'lessThan', values: ['10'], style: 'rougeClair' },
      perturb: [{ set: { B2: 9.99, B3: 10, B6: 10.01 }, label: 'quand les notes changent' }],
    },
  ],
  hints: [
    'Une règle de mise en forme conditionnelle colore les cellules selon leur valeur.',
    'Sélectionne {cell:B2:B9}, puis Mise en forme conditionnelle, « Inférieur à… » (dans Excel, sous « Règles de mise en surbrillance des cellules »).',
    'Tape {num:10} et garde « Remplissage rouge clair avec texte rouge foncé ».',
  ],
  solution: {
    explanation:
      'La règle « Inférieur à 10 » sur {cell:B2:B9} colore {num:8.5}, {num:9} et {num:6}. {num:10} n’est pas inférieur à {num:10} : il reste blanc.',
    apply: [{ conditional: { range: 'B2:B9', kind: 'lessThan', values: ['10'], style: 'rougeClair' } }],
  },
};

export const celluleVide: Exercise = {
  type: 'quiz',
  id: 'cellule-vide',
  title: 'Une note pas encore saisie',
  question:
    '{cell:B2:B9} a la règle « Inférieur à {num:10} » en rouge. La note de {cell:B5} est effacée : la cellule est vide. Est-elle colorée ?',
  choices: [
    { id: 'a', label: 'Oui : une cellule vide compte comme {num:0}' },
    {
      id: 'b',
      label: 'Non : une cellule vide n’a pas de valeur',
      feedback: 'Excel compare comme dans une formule : vide, c’est {num:0} face à un nombre.',
    },
    {
      id: 'c',
      label: 'Non : la règle est supprimée avec la valeur',
      feedback: 'Effacer le contenu ne touche pas aux règles de mise en forme.',
    },
  ],
  correct: ['a'],
  hints: ['Que donne {f:=B5<10} quand {cell:B5} est vide ?'],
  solution: {
    explanation:
      'Comme {f:=B5<10} renvoie {bool:TRUE} pour une cellule vide, la règle colore la cellule. Pour l’éviter, on utilise une règle avec une formule écrite pour la cellule active {cell:B2} : {f:=AND(B2<>"",B2<10)}.',
  },
};

export const rupture: Exercise = {
  type: 'manipulation',
  id: 'rupture',
  title: 'Repérer les ruptures',
  instructions:
    'Dans {cell:B2:B7}, mets en évidence en jaune (« Remplissage jaune avec texte jaune foncé ») tous les états qui contiennent le mot « rupture ».',
  sheet: stock(),
  features: cf,
  checks: [
    {
      kind: 'conditionalFormat',
      range: 'B2:B7',
      like: { kind: 'textContains', values: ['rupture'], style: 'jaune' },
      perturb: [{ set: { B2: 'Rupture totale', B3: 'En stock' }, label: 'quand les états changent' }],
    },
  ],
  hints: [
    '« Rupture » et « Rupture partielle » ne sont pas égaux, mais tous les deux contiennent le mot.',
    'Utilise la règle « Texte qui contient… ».',
    'Sélectionne {cell:B2:B7}, « Texte qui contient… », tape rupture et choisis le jaune.',
  ],
  solution: {
    explanation:
      '« Texte qui contient » ne tient pas compte des majuscules : « Rupture » et « Rupture partielle » sont colorés.',
    apply: [{ conditional: { range: 'B2:B7', kind: 'textContains', values: ['rupture'], style: 'jaune' } }],
  },
};

export const ligneEnRetard: Exercise = {
  type: 'manipulation',
  id: 'ligne-en-retard',
  title: 'Toute la ligne en rouge',
  instructions:
    'Colore en rouge (« Remplissage rouge clair avec texte rouge foncé ») toute la ligne (colonnes A à C) des tâches dont le statut est « En retard », avec une règle basée sur une formule.',
  sheet: taches(),
  features: cf,
  checks: [
    {
      kind: 'conditionalFormat',
      range: 'A2:C8',
      like: { kind: 'formula', values: ['=$C2="En retard"'], style: 'rougeClair' },
      perturb: [{ set: { C2: 'Terminé', C3: 'En retard' }, label: 'quand un statut change' }],
    },
  ],
  hints: [
    'La règle s’applique à toute la plage des tâches, mais doit toujours lire la colonne du statut.',
    'Sélectionne {cell:A2:C8} depuis {cell:A2}, puis « Nouvelle règle : utiliser une formule… » (dans Excel : Nouvelle règle…, « Utiliser une formule pour déterminer pour quelles cellules le format sera appliqué »).',
    'Écris la formule pour la ligne 2 et fige la colonne C avec $ : {f:=$C2="En retard"}.',
  ],
  solution: {
    explanation:
      '{f:=$C2="En retard"} est écrite pour {cell:A2}. Sur chaque cellule de la plage, $C reste en colonne C et le 2 suit la ligne.',
    apply: [
      { conditional: { range: 'A2:C8', kind: 'formula', values: ['=$C2="En retard"'], style: 'rougeClair' } },
    ],
  },
};

export const quelleReference: Exercise = {
  type: 'quiz',
  id: 'quelle-reference',
  title: 'La bonne référence dans la règle',
  question:
    'Tu sélectionnes {cell:A2:C8} (cellule active {cell:A2}) et tu veux colorer chaque ligne dont le statut, en colonne C, est « Terminé ». Quelle formule écris-tu ?',
  choices: [
    { id: 'a', label: '{f:=$C2="Terminé"}' },
    {
      id: 'b',
      label: '{f:=C2="Terminé"}',
      feedback:
        'Sans $, la colonne se décale : {cell:B2} lirait {cell:D2}. Seule la colonne A serait colorée.',
    },
    {
      id: 'c',
      label: '{f:=$C$2="Terminé"}',
      feedback: 'Avec $C$2, toutes les lignes lisent le statut de la ligne 2.',
    },
    {
      id: 'd',
      label: '{f:=$C8="Terminé"}',
      feedback: 'La formule s’écrit pour la cellule active, en ligne 2 : la ligne 2 lirait {cell:C8}.',
    },
  ],
  correct: ['a'],
  hints: ['La colonne doit rester C, la ligne doit suivre la cellule colorée.'],
  solution: {
    explanation:
      '{f:=$C2="Terminé"} : $C fige la colonne du statut, et le 2, écrit pour la cellule active, devient 3, 4… sur les lignes suivantes.',
  },
};

export const priorite: Exercise = {
  type: 'manipulation',
  id: 'priorite',
  title: 'Remettre les règles dans l’ordre',
  instructions:
    '{cell:B2:B9} a deux règles : « Supérieur à {num:10} » en jaune et « Supérieur à {num:15} » en vert. Les notes au-dessus de {num:15} devraient être vertes, mais elles sont jaunes. Corrige l’ordre des règles, sans les supprimer.',
  sheet: deuxRegles(),
  features: cf,
  checks: [
    {
      kind: 'conditionalFormat',
      range: 'B2:B9',
      like: [
        { kind: 'greaterThan', values: ['15'], style: 'vert' },
        { kind: 'greaterThan', values: ['10'], style: 'jaune' },
      ],
      perturb: [{ set: { B3: 16, B5: 11 }, label: 'quand les notes changent' }],
      message: 'Les notes au-dessus de 15 doivent être vertes, celles entre 10 et 15 jaunes.',
    },
    {
      kind: 'custom',
      id: 'deux-regles',
      check: (s) => ({
        // The two rules of the exercise, the « > 15 » one (second at the start) now first
        ok:
          s.conditionalRuleOrigins.length === 2 &&
          s.conditionalRuleOrigins[0] === 1 &&
          s.conditionalRuleOrigins[1] === 0,
        message:
          'Garde les deux règles de départ, sans en supprimer ni en ajouter : change seulement leur ordre.',
      }),
    },
  ],
  hints: [
    'Une note de {num:17} remplit les deux règles : c’est la règle placée le plus haut qui donne sa couleur.',
    'Ouvre Mise en forme conditionnelle, « Gérer les règles… ».',
    'Monte la règle « Valeur de la cellule > 15 » au-dessus de l’autre.',
  ],
  solution: {
    explanation:
      'La règle « > 15 » doit passer en premier : {num:17} et {num:15.5} deviennent verts, {num:14} et {num:12} restent jaunes.',
    apply: [{ moveRule: 1, delta: -1 }],
  },
};
