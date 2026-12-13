import type { Exercise } from '@sdk/exercises';
import { tableCalculee, tableVentes, ventes } from './data';

const tables = { tables: true };

export const creerTableau: Exercise = {
  type: 'manipulation',
  id: 'creer-tableau',
  title: 'Mettre sous forme de tableau',
  instructions:
    'Transforme les ventes de {cell:A1:D7} en tableau, avec la ligne {cell:A1:D1} comme en-têtes. La colonne Montant, encore vide, en fait partie.',
  sheet: ventes(),
  features: tables,
  checks: [{ kind: 'table', range: 'A1:D7' }],
  hints: [
    'Un tableau se crée depuis une cellule des données, avec « Mettre sous forme de tableau ».',
    'Clique dans {cell:A1:D7}, puis sur « Mettre sous forme de tableau… » : la plage proposée est la zone autour de la cellule active.',
    'Vérifie la plage {cell:A1:D7} et garde « Mon tableau comporte des en-têtes » cochée.',
  ],
  solution: {
    explanation:
      'La plage devient le tableau Tableau1 : la ligne {num:1} porte les noms des colonnes, les lignes {num:2} à {num:7} sont les données.',
    apply: [{ table: { range: 'A1:D7' } }],
  },
};

export const nommerVentes: Exercise = {
  type: 'manipulation',
  id: 'nommer-ventes',
  title: 'Donner un nom au tableau',
  instructions:
    'Le tableau de {cell:A1:D7} s’appelle Tableau1. Renomme-le Ventes, pour que les formules qui l’utilisent soient lisibles.',
  sheet: tableVentes('Tableau1'),
  features: tables,
  checks: [{ kind: 'table', range: 'A1:D7', name: 'Ventes' }],
  hints: [
    'Le nom se change quand la cellule active est dans le tableau.',
    'Clique dans le tableau : la zone « Nom du tableau : » apparaît au-dessus de la grille.',
    'Remplace Tableau1 par Ventes, puis appuie sur Entrée.',
  ],
  solution: {
    explanation:
      'Le nom suit les mêmes règles qu’un nom de plage : pas d’espace, et il commence par une lettre ou _. Les formules qui utilisaient Tableau1 sont mises à jour.',
    apply: [{ renameTable: 'Tableau1', to: 'Ventes' }],
  },
};

export const colonneMontant: Exercise = {
  type: 'formula',
  id: 'colonne-montant',
  title: 'Une colonne calculée',
  instructions:
    'Dans la colonne Montant du tableau Ventes, calcule la quantité multipliée par le prix, avec des références structurées. Une seule formule en {cell:D2} suffit.',
  sheet: tableVentes(),
  features: tables,
  target: 'D2:D7',
  expected: { formula: '=[@Qté]*[@Prix]' },
  rules: {
    requireStructured: true,
    forbidHardcodedNumbers: true,
    perturb: [{ set: { B4: 9, C6: 8 }, label: 'quand une quantité ou un prix change' }],
  },
  hints: [
    'Dans un tableau, [@Prix] désigne la cellule de la colonne Prix sur la même ligne.',
    'Tape = en {cell:D2}, puis clique sur {cell:B2} : le simulateur écrit [@Qté], comme Excel.',
    '{f:=[@Qté]*[@Prix]} : valide, et la formule remplit toute la colonne.',
  ],
  solution: {
    explanation:
      '{f:=[@Qté]*[@Prix]} se lit « la quantité de cette ligne fois le prix de cette ligne ». Le tableau recopie la formule dans toute la colonne : c’est une colonne calculée.',
    apply: [{ type: { D2: '=[@Qté]*[@Prix]' } }],
  },
};

export const arobase: Exercise = {
  type: 'quiz',
  id: 'arobase',
  title: 'Que veut dire [@Prix] ?',
  question:
    'Dans le tableau Ventes, la cellule {cell:D5} contient {f:=[@Qté]*[@Prix]}. Que désigne [@Prix] ?',
  choices: [
    { id: 'a', label: 'La cellule de la colonne Prix sur la ligne {num:5}, c’est-à-dire {cell:C5}' },
    {
      id: 'b',
      label: 'Toute la colonne Prix, de {cell:C2} à {cell:C7}',
      feedback: 'Sans @, Ventes[Prix] désignerait toute la colonne. Le @ limite à la ligne de la formule.',
    },
    {
      id: 'c',
      label: 'La première cellule de la colonne Prix, {cell:C2}',
      feedback: 'Le @ veut dire « cette ligne » : la ligne de la cellule qui contient la formule.',
    },
  ],
  correct: ['a'],
  hints: ['Le @ se lit « sur cette ligne ».'],
  solution: {
    explanation:
      '[@Prix] est l’intersection de la colonne Prix et de la ligne de la formule : {cell:C5} pour {cell:D5}, {cell:C6} pour {cell:D6}.',
  },
};

export const totalVentes: Exercise = {
  type: 'formula',
  id: 'total-ventes',
  title: 'Le total d’une colonne',
  instructions:
    'En {cell:F2}, hors du tableau, calcule la somme de la colonne Montant du tableau Ventes avec une référence structurée.',
  sheet: tableCalculee(),
  features: tables,
  target: 'F2',
  expected: { formula: '=SUM(Ventes[Montant])' },
  rules: {
    requireFunctions: ['SUM'],
    requireStructured: true,
    perturb: [{ set: { B3: 20 }, label: 'quand une quantité change' }],
  },
  hints: [
    'Hors du tableau, on nomme le tableau avant la colonne : NomDuTableau[Colonne].',
    'Tape {f:=SUM(} puis sélectionne {cell:D2:D7} : le simulateur écrit Ventes[Montant].',
    '{f:=SUM(Ventes[Montant])}',
  ],
  solution: {
    explanation:
      '{f:=SUM(Ventes[Montant])} additionne toutes les données de la colonne Montant, sans l’en-tête. Si le tableau grandit, la somme suit.',
    apply: [{ set: { F2: '=SUM(Ventes[Montant])' } }],
  },
};

export const nouvelleLigne: Exercise = {
  type: 'manipulation',
  id: 'nouvelle-ligne',
  title: 'Ajouter une vente',
  instructions:
    'Ajoute une vente juste sous le tableau : en ligne {num:8}, l’article « Agenda », {num:2} exemplaires à {num:12} €. Le tableau doit l’inclure et calculer son montant.',
  sheet: {
    ...tableCalculee(),
    cells: { ...tableCalculee().cells, F2: '=SUM(Ventes[Montant])' },
    locked: ['A1:D1', 'F1:F2'],
  },
  features: tables,
  checks: [
    {
      kind: 'table',
      range: 'A1:D8',
      name: 'Ventes',
      message: 'Le tableau Ventes doit aller jusqu’à la ligne {num:8}.',
    },
    { kind: 'values', cells: { A8: 'Agenda', B8: 2, C8: 12, D8: 24, F2: 138.6 } },
  ],
  hints: [
    'Une saisie juste sous un tableau l’agrandit automatiquement.',
    'Tape Agenda en {cell:A8}, puis {num:2} en {cell:B8} et {num:12} en {cell:C8}.',
    'Ne tape rien en {cell:D8} : la colonne calculée s’en charge.',
  ],
  solution: {
    explanation:
      'Dès la saisie en {cell:A8}, le tableau s’étend à la ligne {num:8} et la colonne Montant reçoit {f:=[@Qté]*[@Prix]}. Le total {f:=SUM(Ventes[Montant])} passe de {num:114.6} à {num:138.6} sans être modifié.',
    apply: [{ type: { A8: 'Agenda', B8: '2', C8: '12' } }],
  },
};

export const copieTotal: Exercise = {
  type: 'quiz',
  id: 'copie-total',
  title: 'Copier une référence structurée',
  question:
    '{cell:F2} contient {f:=SUM(Ventes[Montant])}. Tu copies {cell:F2} avec Ctrl+C et tu colles en {cell:G2} avec Ctrl+V. Quelle formule contient {cell:G2} ?',
  choices: [
    { id: 'a', label: '{f:=SUM(Ventes[Montant])} : la même formule' },
    {
      id: 'b',
      label: 'La somme de la colonne suivante du tableau',
      feedback:
        'Un copier-coller ne décale pas une référence structurée. Seule la recopie vers la droite avec la poignée change de colonne.',
    },
    {
      id: 'c',
      label: '{err:REF}, car il n’y a pas de tableau en colonne G',
      feedback:
        'La formule désigne le tableau par son nom : elle ne dépend pas de la place où elle est collée.',
    },
  ],
  correct: ['a'],
  hints: ['Ventes[Montant] contient-elle une adresse de cellule qui pourrait se décaler ?'],
  solution: {
    explanation:
      'Ventes[Montant] désigne une colonne par son nom, pas par une adresse : le copier-coller garde la formule telle quelle, comme une référence absolue.',
  },
};
