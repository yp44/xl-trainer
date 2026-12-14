import type { Exercise } from '@sdk/exercises';
import { AXE_TRONQUE, deuxRegions, MOIS, NORD, ventesMensuelles } from './data';

export const typeEvolution: Exercise = {
  type: 'quiz',
  id: 'type-evolution',
  title: 'Montrer une évolution',
  question:
    'Tu veux montrer comment le chiffre d’affaires a évolué mois après mois sur un an. Quel type de graphique choisis-tu ?',
  choices: [
    { id: 'a', label: 'Courbes' },
    {
      id: 'b',
      label: 'Secteurs',
      feedback: 'Les secteurs montrent les parts d’un total, pas une évolution dans le temps.',
    },
    {
      id: 'c',
      label: 'Nuage de points',
      feedback:
        'Le nuage de points relie deux mesures numériques ; les mois sont des étiquettes dans l’ordre.',
    },
  ],
  correct: ['a'],
  hints: ['Le temps se lit de gauche à droite : quel graphique relie les points dans l’ordre ?'],
  solution: {
    explanation:
      'Une courbe relie les mois dans l’ordre : on voit d’un coup d’œil les hausses, les baisses et la tendance.',
  },
};

export const typeParts: Exercise = {
  type: 'quiz',
  id: 'type-parts',
  title: 'Montrer les parts d’un total',
  question:
    'Ton budget mensuel se répartit en quatre postes : loyer, courses, transport et loisirs. Tu veux montrer la part de chacun dans le total. Quel type choisis-tu ?',
  choices: [
    { id: 'a', label: 'Courbes', feedback: 'Une courbe montre une évolution ; ici, il n’y a pas de temps.' },
    { id: 'b', label: 'Secteurs' },
    {
      id: 'c',
      label: 'Nuage de points',
      feedback: 'Il n’y a qu’une mesure, le montant : rien à relier.',
    },
  ],
  correct: ['b'],
  hints: ['Les quatre postes forment ensemble un tout, le budget.'],
  solution: {
    explanation:
      'Les secteurs découpent un total en parts. Ils restent lisibles avec peu de catégories et des valeurs positives.',
  },
};

export const typeRelation: Exercise = {
  type: 'quiz',
  id: 'type-relation',
  title: 'Relier deux mesures',
  question:
    'Pour chaque élève, tu as le nombre d’heures de révision et la note obtenue. Tu veux voir si plus de révision va avec une meilleure note. Quel type choisis-tu ?',
  choices: [
    {
      id: 'a',
      label: 'Histogramme',
      feedback: 'Un histogramme compare des catégories ; ici, les deux valeurs sont des nombres.',
    },
    { id: 'b', label: 'Secteurs', feedback: 'Il n’y a pas de total à découper en parts.' },
    { id: 'c', label: 'Nuage de points' },
  ],
  correct: ['c'],
  hints: ['Chaque élève donne deux nombres : un pour l’axe horizontal, un pour l’axe vertical.'],
  solution: {
    explanation:
      'Le nuage de points place chaque élève selon ses heures (horizontalement) et sa note (verticalement). Si les points montent vers la droite, les deux vont ensemble.',
  },
};

export const typeLibelles: Exercise = {
  type: 'quiz',
  id: 'type-libelles',
  title: 'Des noms de villes trop longs',
  question:
    'Tu compares le nombre de clients de douze villes aux noms longs (Boulogne-Billancourt, Clermont-Ferrand…). Les noms se chevauchent sous un histogramme. Quel type est plus lisible ?',
  choices: [
    { id: 'a', label: 'Barres' },
    {
      id: 'b',
      label: 'Courbes',
      feedback: 'Les villes ne suivent pas un ordre dans le temps : les relier n’a pas de sens.',
    },
    {
      id: 'c',
      label: 'Secteurs',
      feedback: 'Douze parts sont difficiles à comparer, et les étiquettes restent longues.',
    },
  ],
  correct: ['a'],
  hints: ['Où y a-t-il de la place pour écrire un nom long : sous une colonne, ou à gauche d’une barre ?'],
  solution: {
    explanation:
      'Les barres sont des colonnes couchées : les noms s’écrivent à gauche, sur une ligne. On compare toujours les longueurs.',
  },
};

export const plageTotal: Exercise = {
  type: 'manipulation',
  id: 'plage-total',
  title: 'Sélectionner les données d’un graphique',
  instructions:
    'Avant de créer un graphique des ventes par mois, sélectionne les données à représenter : les mois et les ventes, avec leurs en-têtes, mais pas la ligne du total.',
  sheet: ventesMensuelles(),
  checks: [
    {
      kind: 'selection',
      range: 'A3:B9',
      message:
        'Pas encore : il faut les en-têtes Mois et Ventes, les six mois, et rien d’autre (ni le titre, ni le total).',
    },
  ],
  hints: [
    'Le total n’est pas un mois : dans un graphique, il écraserait les autres colonnes.',
    'Commence la sélection sur l’en-tête Mois.',
    'Sélectionne {cell:A3:B9}.',
  ],
  solution: {
    explanation:
      'Avec {cell:A3:B9}, Excel prend la colonne Mois pour les étiquettes et l’en-tête Ventes pour le nom de la série. Le total, {num:293}, ferait une colonne bien plus haute que les mois et les écraserait.',
    apply: [{ select: 'A3:B9' }],
  },
};

export const plageColonnes: Exercise = {
  type: 'manipulation',
  id: 'plage-colonnes',
  title: 'Deux séries, sans les commentaires',
  instructions:
    'Sélectionne les données d’un histogramme qui compare le Nord et le Sud mois par mois, sans la colonne des commentaires.',
  sheet: deuxRegions(),
  checks: [
    {
      kind: 'selection',
      range: 'A1:C7',
      message:
        'Pas encore : il faut la colonne des mois et les deux régions, avec leurs en-têtes, sans les commentaires.',
    },
  ],
  hints: [
    'Les commentaires sont du texte : ils ne se représentent pas dans un graphique.',
    'La sélection commence à l’en-tête Mois et s’arrête à la colonne Sud.',
    'Sélectionne {cell:A1:C7}.',
  ],
  solution: {
    explanation:
      'Avec {cell:A1:C7}, Excel crée deux séries, Nord et Sud, avec les mois comme étiquettes. Chaque mois montre deux colonnes côte à côte.',
    apply: [{ select: 'A1:C7' }],
  },
};

export const axeTronque: Exercise = {
  type: 'quiz',
  id: 'axe-tronque',
  title: 'Un axe qui ne part pas de zéro',
  question:
    'Dans ce graphique, la colonne du magasin B est environ quatre fois plus haute que celle du magasin A. Que peux-tu en conclure ?',
  chart: AXE_TRONQUE,
  choices: [
    {
      id: 'a',
      label: 'B a environ quatre fois plus de clients satisfaits que A',
      feedback: 'Regarde où commence l’axe vertical : à {num:95}, pas à {num:0}.',
    },
    { id: 'b', label: 'B fait un peu mieux que A : {num:99} % contre {num:96} %' },
    {
      id: 'c',
      label: 'Rien : un graphique ne permet pas de comparer deux valeurs',
      feedback: 'On peut comparer, à condition de lire les valeurs sur l’axe.',
    },
  ],
  correct: ['b'],
  hints: ['Lis les nombres de l’axe vertical, en bas et en haut.'],
  solution: {
    explanation:
      'L’axe commence à {num:95} : il grossit l’écart. {num:99} % contre {num:96} %, c’est trois points d’écart.',
  },
};

export const lireCourbe: Exercise = {
  type: 'quiz',
  id: 'lire-courbe',
  title: 'Lire une courbe',
  question: 'D’après cette courbe des ventes du Nord, entre quels mois les ventes baissent-elles ?',
  chart: {
    type: 'line',
    title: 'Ventes du Nord (milliers d’euros)',
    categories: MOIS,
    series: [{ name: 'Nord', values: NORD }],
  },
  multiple: true,
  choices: [
    { id: 'a', label: 'Entre janvier et février' },
    { id: 'b', label: 'Entre mars et avril' },
    {
      id: 'c',
      label: 'Entre mai et juin',
      feedback: 'La courbe monte entre mai et juin : de {num:55} à {num:60}.',
    },
    {
      id: 'd',
      label: 'Entre février et mars',
      feedback: 'La courbe monte entre février et mars : de {num:38} à {num:51}.',
    },
  ],
  correct: ['a', 'b'],
  hints: ['Une baisse, c’est un segment qui descend vers la droite. Il y en a deux.'],
  solution: {
    explanation:
      'La courbe descend deux fois : de {num:42} à {num:38} entre janvier et février, puis de {num:51} à {num:47} entre mars et avril.',
  },
};
