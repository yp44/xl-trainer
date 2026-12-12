import type { Exercise } from '@sdk/exercises';

export const saisirValeurs: Exercise = {
  type: 'manipulation',
  id: 'saisir-valeurs',
  title: 'Saisir quatre valeurs',
  instructions:
    'Complète la fiche : en {cell:B2} le texte Clavier, en {cell:B3} le nombre 25, en {cell:B4} le prix {num:12.5} et en {cell:B5} la date {date:2026-03-12}. Valide chaque saisie avec {kbd:Entrée}.',
  sheet: {
    rows: 8,
    cols: 3,
    cells: {
      A1: { v: 'Commande', bold: true },
      A2: 'Article',
      A3: 'Quantité',
      A4: 'Prix unitaire',
      A5: 'Date',
    },
    columnWidths: { A: 120, B: 120 },
    locked: ['A1:A5'],
  },
  checks: [
    { kind: 'values', cells: { B2: 'Clavier' }, message: 'En {cell:B2}, tape le texte Clavier.' },
    {
      kind: 'values',
      cells: { B3: 25 },
      message: 'En {cell:B3}, tape le nombre 25, sans apostrophe : il doit s’aligner à droite.',
    },
    {
      kind: 'values',
      cells: { B4: 12.5 },
      message:
        'En {cell:B4}, le prix doit être un nombre. Le séparateur décimal est la virgule avec les fonctions en français, le point avec les fonctions en anglais : tape {num:12.5}.',
    },
    {
      kind: 'values',
      cells: { B5: { v: '2026-03-12', format: 'date' } },
      message:
        'En {cell:B5}, tape la date exactement sous la forme {date:2026-03-12} : jour/mois/année avec les fonctions en français, mois/jour/année avec les fonctions en anglais.',
    },
  ],
  hints: [
    'Un nombre ou une date bien saisis s’alignent à droite ; un texte s’aligne à gauche.',
    'Tape exactement {num:12.5} pour le prix et {date:2026-03-12} pour la date.',
  ],
  solution: {
    explanation:
      'Clavier est un texte (aligné à gauche). 25, {num:12.5} et {date:2026-03-12} sont des nombres pour Excel (alignés à droite) : une date est un nombre affiché comme une date.',
    apply: [{ set: { B2: 'Clavier', B3: 25, B4: 12.5, B5: { v: '2026-03-12', format: 'date' } } }],
  },
};

export const dateOuTexte: Exercise = {
  type: 'quiz',
  id: 'date-ou-texte',
  title: 'Une date, c’est quoi ?',
  question: 'Tu tapes {date:2026-03-12} dans une cellule vide. Qu’enregistre Excel ?',
  choices: [
    {
      id: 'a',
      label: 'Le texte tel que tu l’as tapé',
      feedback: 'La date s’aligne à droite, comme un nombre : Excel l’a reconnue, ce n’est pas un texte.',
    },
    { id: 'b', label: 'Un nombre, affiché sous forme de date' },
    {
      id: 'c',
      label: 'Une formule qui divise des nombres',
      feedback: 'Sans signe = au début, ce n’est pas une formule.',
    },
  ],
  correct: ['b'],
  hints: ['Regarde de quel côté de la cellule s’aligne une date.'],
  solution: {
    explanation:
      'Excel enregistre une date comme un nombre : un numéro de série (le 1er janvier 1900 vaut 1). Le format d’affichage la montre comme une date.',
  },
};

export const corrigerFaute: Exercise = {
  type: 'manipulation',
  id: 'corriger-faute',
  title: 'Corriger une faute',
  instructions:
    'En {cell:A3}, « Pomes » est mal écrit. Sélectionne A3, appuie sur {kbd:F2} pour modifier la cellule, ajoute le m manquant et valide avec {kbd:Entrée}.',
  sheet: {
    rows: 8,
    cols: 3,
    cells: {
      A1: { v: 'Fruit', bold: true },
      B1: { v: 'Quantité', bold: true },
      A2: 'Poires',
      A3: 'Pomes',
      A4: 'Cerises',
      A5: 'Abricots',
      B2: 12,
      B3: 30,
      B4: 8,
      B5: 15,
    },
    locked: ['A1:B1', 'B2:B5'],
  },
  checks: [
    { kind: 'values', cells: { A3: 'Pommes' }, message: '{cell:A3} doit contenir « Pommes ».' },
    {
      kind: 'values',
      cells: { A2: 'Poires', A4: 'Cerises', A5: 'Abricots' },
      message: 'Les autres fruits ont changé. Annule avec {kbd:Ctrl}+{kbd:Z} ou recommence l’exercice.',
    },
  ],
  hints: [
    '{kbd:F2} ouvre la cellule sans effacer son contenu, curseur à la fin. Un double-clic aussi, curseur à l’endroit cliqué.',
    'Si tu tapes directement sans {kbd:F2}, le nouveau texte remplace tout : il faut alors écrire Pommes en entier.',
  ],
  solution: {
    explanation:
      '{kbd:F2} (ou un double-clic) place le curseur dans la cellule : tu corriges sans tout retaper. {kbd:Échap} annule la modification en cours.',
    apply: [{ set: { A3: 'Pommes' } }],
  },
};

export const codePostal: Exercise = {
  type: 'manipulation',
  id: 'code-postal',
  title: 'Garder le zéro du début',
  instructions:
    'En {cell:B2}, tape le code postal de Nice, 06000, en gardant le 0 du début. Commence la saisie par une apostrophe.',
  sheet: {
    rows: 6,
    cols: 3,
    cells: { A1: { v: 'Ville', bold: true }, B1: { v: 'Code postal', bold: true }, A2: 'Nice' },
    locked: ['A1:B1', 'A2'],
  },
  checks: [
    {
      kind: 'values',
      cells: { B2: '06000' },
      message:
        "Tapé tel quel, 06000 est un nombre et Excel retire le 0 du début. Commence par une apostrophe : {kbd:'}06000.",
    },
  ],
  hints: [
    'Un code postal n’est pas un nombre à calculer : il faut l’enregistrer comme un texte.',
    'Tape une apostrophe, puis 06000. L’apostrophe ne s’affiche pas dans la cellule.',
  ],
  solution: {
    explanation:
      'L’apostrophe au début de la saisie force Excel à garder le texte tel quel : la cellule affiche 06000, alignée à gauche comme un texte.',
    apply: [{ set: { B2: '06000' } }],
  },
};

export const valeurAffichee: Exercise = {
  type: 'quiz',
  id: 'valeur-affichee',
  title: 'Valeur stockée, valeur affichée',
  question:
    'Dans la feuille ci-dessous, {cell:A1} affiche {num:3.14}, mais la barre de formule montre {num:3.14159}. Que donne {f:=A1*100} ?',
  sheet: { rows: 3, cols: 3, cells: { A1: { v: 3.14159, format: 'number' } } },
  choices: [
    {
      id: 'a',
      label: '{num:314}',
      feedback: 'Le format ne change que l’affichage : le calcul utilise la valeur complète.',
    },
    { id: 'b', label: '{num:300}', feedback: 'Excel ne supprime pas les décimales dans un calcul.' },
    { id: 'c', label: '{num:314.159}' },
  ],
  correct: ['c'],
  hints: ['Excel calcule avec ce qui est écrit dans la barre de formule.'],
  solution: {
    explanation:
      'A1 contient {num:3.14159}. Le format n’affiche que deux décimales, mais les calculs utilisent la valeur stockée : {num:3.14159} × 100 = {num:314.159}.',
  },
};

export const alignement: Exercise = {
  type: 'quiz',
  id: 'alignement',
  title: 'Lire l’alignement',
  question:
    'Tu saisis une valeur dans une cellule au format Standard et elle s’aligne à gauche. Qu’en déduis-tu ?',
  choices: [
    { id: 'a', label: 'Excel l’a enregistrée comme du texte' },
    { id: 'b', label: 'C’est un nombre négatif', feedback: 'Un nombre, même négatif, s’aligne à droite.' },
    {
      id: 'c',
      label: 'C’est une date',
      feedback: 'Une date est un nombre pour Excel : elle s’aligne à droite.',
    },
  ],
  correct: ['a'],
  hints: ['Par défaut, les nombres et les dates s’alignent à droite.'],
  solution: {
    explanation:
      'Par défaut, le texte s’aligne à gauche, les nombres et les dates à droite. Un nombre aligné à gauche est donc un nombre enregistré comme texte.',
  },
};
