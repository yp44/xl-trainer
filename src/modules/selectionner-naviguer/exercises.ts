import type { Exercise } from '@sdk/exercises';
import { longueListe, ventes } from './data';

const lectureSeule = { edit: false, fillHandle: false, copyPaste: false, autosum: false };

export const selectionnerPlage: Exercise = {
  type: 'manipulation',
  id: 'selectionner-plage',
  title: 'Sélectionner une plage',
  instructions:
    'Sélectionne la plage {cell:B2:D6} : clique sur B2 et, sans relâcher, glisse jusqu’à D6. Au clavier : sélectionne B2, puis {kbd:Maj}+flèches.',
  sheet: ventes(),
  features: lectureSeule,
  checks: [{ kind: 'selection', range: 'B2:D6' }],
  hints: ['Une plage va d’un coin à l’autre : B2 en haut à gauche, D6 en bas à droite.'],
  solution: { explanation: 'B2:D6 désigne le rectangle qui va de B2 à D6.', apply: [{ select: 'B2:D6' }] },
};

export const compterCellules: Exercise = {
  type: 'quiz',
  id: 'compter-cellules',
  title: 'Combien de cellules ?',
  question: 'Combien de cellules contient la plage B2:D6 ?',
  choices: [
    {
      id: 'a',
      label: '5',
      feedback: 'Tu as compté les lignes (2 à 6). Il y a aussi trois colonnes : B, C et D.',
    },
    { id: 'b', label: '3', feedback: 'Tu as compté les colonnes. Il y a aussi cinq lignes : 2 à 6.' },
    { id: 'c', label: '15' },
    { id: 'd', label: '12', feedback: 'Compte les lignes de 2 à 6 inclus : il y en a cinq, pas quatre.' },
  ],
  correct: ['c'],
  hints: ['Compte les colonnes, compte les lignes, puis multiplie.'],
  solution: { explanation: 'B2:D6 a 3 colonnes (B, C, D) et 5 lignes (2 à 6) : 3 × 5 = 15 cellules.' },
};

export const derniereLigne: Exercise = {
  type: 'manipulation',
  id: 'derniere-ligne',
  title: 'Aller au bout des données',
  instructions:
    'La liste de tickets continue bien plus bas. Sélectionne {cell:A1}, puis appuie sur {kbd:Ctrl}+{kbd:↓} pour aller au dernier ticket.',
  sheet: longueListe(),
  features: lectureSeule,
  checks: [
    {
      kind: 'selection',
      range: 'A40',
      message:
        'Sélectionne la dernière cellule remplie de la colonne A. {kbd:Ctrl}+{kbd:↓} y va directement.',
    },
  ],
  hints: ['{kbd:Ctrl}+{kbd:↓} saute jusqu’à la dernière cellule remplie avant une cellule vide.'],
  solution: {
    explanation: 'Depuis A1, {kbd:Ctrl}+{kbd:↓} saute à la fin du bloc de données : A40, le dernier ticket.',
    apply: [{ select: 'A40' }],
  },
};

export const selectionnerColonne: Exercise = {
  type: 'manipulation',
  id: 'selectionner-colonne',
  title: 'Sélectionner une colonne entière',
  instructions:
    'Sélectionne toute la colonne C : clique sur une cellule de la colonne C, puis appuie sur {kbd:Ctrl}+{kbd:Espace}.',
  sheet: { ...ventes(), rows: 12 },
  features: lectureSeule,
  checks: [
    {
      kind: 'selection',
      range: 'C1:C12',
      message:
        'Sélectionne toute la colonne C, de la première à la dernière ligne : {kbd:Ctrl}+{kbd:Espace}.',
    },
  ],
  hints: ['{kbd:Ctrl}+{kbd:Espace} sélectionne la colonne, {kbd:Maj}+{kbd:Espace} la ligne.'],
  solution: {
    explanation: '{kbd:Ctrl}+{kbd:Espace} étend la sélection à toute la colonne de la cellule active.',
    apply: [{ select: 'C1:C12' }],
  },
};

export const ctrlFlecheTrou: Exercise = {
  type: 'quiz',
  id: 'ctrl-fleche-trou',
  title: 'Ctrl+flèche et cellule vide',
  question:
    'Dans la feuille ci-dessous, A6 est vide. Tu es en A1 et tu appuies sur {kbd:Ctrl}+{kbd:↓}. Où arrives-tu ?',
  sheet: {
    rows: 12,
    cols: 2,
    cells: Object.fromEntries([1, 2, 3, 4, 5, 7, 8, 9, 10].map((r) => [`A${r}`, r * 10])),
  },
  choices: [
    {
      id: 'a',
      label: 'A10',
      feedback: 'Le saut s’arrête au premier trou : il ne va pas jusqu’au bout de la colonne.',
    },
    { id: 'b', label: 'A5' },
    {
      id: 'c',
      label: 'A6',
      feedback: 'Excel s’arrête sur la dernière cellule remplie avant le vide, pas sur la cellule vide.',
    },
  ],
  correct: ['b'],
  hints: ['Essaie dans la feuille : sélectionne A1 puis {kbd:Ctrl}+{kbd:↓}.'],
  solution: {
    explanation:
      '{kbd:Ctrl}+{kbd:↓} s’arrête à la dernière cellule remplie du bloc : A5. Un nouvel appui saute à A7, le début du bloc suivant.',
  },
};

export const tableauVentes: Exercise = {
  type: 'challenge',
  id: 'tableau-ventes',
  title: 'Défi : le tableau des ventes',
  context: 'Voici les ventes du trimestre. Explore le tableau au clavier.',
  sheet: ventes(),
  features: lectureSeule,
  tasks: [
    {
      kind: 'manipulation',
      instructions: 'Sélectionne tout le tableau, en-têtes compris.',
      checks: [{ kind: 'selection', range: 'A1:D13', message: 'Sélectionne tout le tableau : de A1 à D13.' }],
      hints: ['Clique dans le tableau puis {kbd:Ctrl}+{kbd:A} : Excel sélectionne le bloc de données.'],
    },
    {
      kind: 'answer',
      question: 'Combien de cellules contient ta sélection ?',
      answer: 52,
      hints: ['Compte les colonnes et les lignes du tableau.'],
    },
    {
      kind: 'answer',
      question: 'Quel est le nom du vendeur sur la dernière ligne du tableau ?',
      answer: 'Martin',
      hints: ['Sélectionne B1 puis {kbd:Ctrl}+{kbd:↓}.'],
    },
  ],
  hints: ['La zone Nom affiche la cellule active ; {kbd:Ctrl}+{kbd:↓} saute à la fin d’une colonne.'],
  solution: {
    explanation:
      'Le tableau va de A1 à D13 : 4 colonnes × 13 lignes = 52 cellules. Le dernier vendeur, en B13, est Martin.',
    apply: [{ select: 'A1:D13' }],
  },
};
