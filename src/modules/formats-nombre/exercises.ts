import type { Exercise } from '@sdk/exercises';
import { catalogue, PRODUITS } from './data';

const prixAuFormat = () =>
  Object.fromEntries(PRODUITS.map(([, prix], i) => [`B${i + 2}`, { v: prix, format: 'currency' as const }]));

export const prixEnEuros: Exercise = {
  type: 'manipulation',
  id: 'prix-en-euros',
  title: 'Des prix en euros',
  instructions:
    'Les prix de {cell:B2:B7} sont affichés sans symbole. Sélectionne-les et applique le format Monétaire.',
  sheet: catalogue(),
  features: { formats: true },
  checks: [
    {
      kind: 'format',
      range: 'B2:B7',
      format: 'currency',
      message: 'Tous les prix, de B2 à B7, doivent être au format Monétaire.',
    },
    {
      kind: 'values',
      cells: Object.fromEntries(PRODUITS.map(([, prix], i) => [`B${i + 2}`, prix])),
      message: 'Les prix ne doivent pas changer : seul l’affichage change.',
    },
    { kind: 'usedAction', action: 'format' },
  ],
  hints: [
    'Sélectionne B2:B7 en faisant glisser la souris.',
    'Ouvre le menu des formats de la barre d’outils et choisis Monétaire.',
  ],
  solution: {
    explanation:
      'Sélection de B2:B7, puis format Monétaire : 24,9 s’affiche avec deux décimales et le symbole monétaire. La valeur reste 24,9.',
    apply: [{ set: prixAuFormat() }],
  },
};

export const queContient: Exercise = {
  type: 'quiz',
  id: 'que-contient',
  title: 'Que contient la cellule ?',
  question: 'Une cellule au format Pourcentage affiche 13 %. Quelle valeur contient-elle ?',
  choices: [
    { id: 'a', label: '{num:13}', feedback: 'Avec 13, le format Pourcentage afficherait 1300 %.' },
    { id: 'b', label: '{num:0.13}' },
    {
      id: 'c',
      label: 'Le texte « 13 % »',
      feedback: 'Un pourcentage est un nombre : on peut calculer avec.',
    },
  ],
  correct: ['b'],
  hints: ['Pour cent veut dire « divisé par cent ».'],
  solution: {
    explanation:
      '13 % est le nombre {num:0.13} : le format Pourcentage le multiplie par 100 à l’affichage seulement.',
  },
};

export const nombreEnDate: Exercise = {
  type: 'manipulation',
  id: 'nombre-en-date',
  title: 'Un nombre qui est une date',
  instructions:
    '{cell:B2} affiche {num:46096}. C’est le numéro de série d’une date. Applique le format Date courte pour voir laquelle.',
  sheet: {
    rows: 5,
    cols: 3,
    cells: { A2: { v: 'Livraison', bold: true }, B2: 46096 },
    columnWidths: { B: 110 },
    locked: ['A2'],
  },
  features: { formats: true },
  checks: [
    { kind: 'format', range: 'B2', format: 'date', message: 'B2 doit être au format Date courte.' },
    { kind: 'values', cells: { B2: 46096 } },
  ],
  hints: ['Sélectionne B2, puis choisis Date courte dans le menu des formats.'],
  solution: {
    explanation:
      'Au format Date courte, {num:46096} s’affiche {date:2026-03-15} : c’est le 46 096e jour depuis le 1er janvier 1900.',
    apply: [{ set: { B2: { v: '2026-03-15', format: 'date' } } }],
  },
};

export const affichageArrondi: Exercise = {
  type: 'quiz',
  id: 'affichage-arrondi',
  title: 'L’affichage arrondit',
  question:
    '{cell:A1} contient {f:=1/3} au format Nombre : elle affiche {num:0.33}. {cell:A2} contient {f:=A1*3}. Quelle valeur contient A2 ?',
  sheet: {
    rows: 3,
    cols: 2,
    cells: { A1: { v: '=1/3', format: 'number' }, A2: { v: '=A1*3', format: 'number' } },
    locked: ['A1:A2'],
  },
  choices: [
    { id: 'a', label: '{num:0.99}', feedback: 'Excel calcule avec la valeur complète de A1, pas avec 0,33.' },
    { id: 'b', label: '{num:1}' },
    { id: 'c', label: '{num:0.33}', feedback: 'A2 multiplie A1 par 3.' },
  ],
  correct: ['b'],
  hints: ['Le format change l’affichage, pas la valeur utilisée dans les calculs.'],
  solution: {
    explanation:
      'A1 contient 0,333333… même si elle affiche {num:0.33}. 3 × 0,333333… = 1. Pour calculer avec la valeur arrondie, il faut la fonction {fn:ROUND}.',
  },
};

export const tauxTva: Exercise = {
  type: 'manipulation',
  id: 'taux-tva',
  title: 'Le piège du pourcentage',
  instructions:
    'Quelqu’un a tapé 20 en {cell:B1} pour un taux de TVA de 20 %. Fais en sorte que B1 affiche 20 % et contienne bien {num:0.2}.',
  sheet: {
    rows: 4,
    cols: 3,
    cells: { A1: { v: 'Taux de TVA', bold: true }, B1: 20 },
    columnWidths: { A: 110 },
    locked: ['A1'],
  },
  features: { formats: true },
  checks: [
    { kind: 'format', range: 'B1', format: 'percent', message: 'B1 doit être au format Pourcentage.' },
    {
      kind: 'values',
      cells: { B1: 0.2 },
      message:
        'B1 doit contenir 0,2. Si elle affiche 2000 %, retape 20 maintenant que la cellule est au format Pourcentage.',
    },
  ],
  hints: [
    'Applique le format Pourcentage à B1 : tu obtiens 2000 %, car B1 contient 20.',
    'Dans une cellule déjà au format Pourcentage, tape de nouveau 20 : Excel comprend 20 %.',
  ],
  solution: {
    explanation:
      'Format Pourcentage, puis saisie de 20 : Excel enregistre {num:0.2} et affiche 20 %. Taper 20 % directement donne le même résultat.',
    apply: [{ set: { B1: { v: 0.2, format: 'percent' } } }],
  },
};

const NUMEROS = ['0612345678', '0698765432', '0145678901'];

export const telephone: Exercise = {
  type: 'manipulation',
  id: 'telephone',
  title: 'Garder le zéro',
  instructions:
    'Applique le format Texte à {cell:B2:B4}, puis tape les numéros : 0612345678 en {cell:B2}, 0698765432 en {cell:B3} et 0145678901 en {cell:B4}.',
  sheet: {
    rows: 6,
    cols: 3,
    cells: {
      A1: { v: 'Contact', bold: true },
      B1: { v: 'Téléphone', bold: true },
      A2: 'Inès',
      A3: 'Hugo',
      A4: 'Léa',
    },
    columnWidths: { B: 120 },
    locked: ['A1:B1', 'A2:A4'],
  },
  features: { formats: true },
  checks: [
    { kind: 'format', range: 'B2:B4', format: 'text', message: 'B2:B4 doit être au format Texte.' },
    {
      kind: 'values',
      cells: Object.fromEntries(NUMEROS.map((n, i) => [`B${i + 2}`, n])),
      message: 'Les numéros doivent garder leur zéro de tête. Applique le format Texte avant de les taper.',
    },
  ],
  hints: [
    'Sans format Texte, Excel lit 0612345678 comme un nombre et supprime le zéro.',
    'Sélectionne B2:B4, choisis Texte, puis tape les trois numéros.',
  ],
  solution: {
    explanation:
      'Au format Texte, Excel garde exactement ce que tu tapes. Un numéro de téléphone n’est pas une quantité : il ne sert pas aux calculs.',
    apply: [
      { set: Object.fromEntries(NUMEROS.map((n, i) => [`B${i + 2}`, { v: n, format: 'text' as const }])) },
    ],
  },
};

const LIGNES: [string, number, string, number][] = [
  ['Lampe', 24.9, '2026-04-02', 0.1],
  ['Tapis', 89, '2026-04-09', 0.15],
  ['Vase', 15.75, '2026-04-16', 0.05],
  ['Miroir', 45, '2026-04-23', 0.2],
];

export const fiche: Exercise = {
  type: 'challenge',
  id: 'fiche-promotions',
  title: 'Défi : la fiche des promotions',
  context:
    'Tu prépares la fiche des promotions du mois. Les valeurs sont justes, mais tout est affiché au format Standard.',
  sheet: {
    rows: 8,
    cols: 5,
    cells: {
      A1: { v: 'Produit', bold: true },
      B1: { v: 'Prix', bold: true },
      C1: { v: 'Début', bold: true },
      D1: { v: 'Remise', bold: true },
      ...Object.fromEntries(
        LIGNES.flatMap(([p, prix, debut, remise], i) => [
          [`A${i + 2}`, p],
          [`B${i + 2}`, prix],
          [`C${i + 2}`, { v: debut, format: 'date' as const }],
          [`D${i + 2}`, remise],
        ]),
      ),
    },
    columnWidths: { B: 100, C: 110 },
    locked: ['A1:D1', 'A2:A5'],
  },
  features: { formats: true },
  tasks: [
    {
      kind: 'manipulation',
      instructions: 'Affiche les prix de {cell:B2:B5} au format Monétaire.',
      checks: [{ kind: 'format', range: 'B2:B5', format: 'currency' }],
      hints: ['Sélectionne B2:B5 et choisis Monétaire.'],
    },
    {
      kind: 'manipulation',
      instructions: 'Les dates de {cell:C2:C5} sont en Date courte. Affiche-les au format Date longue.',
      checks: [{ kind: 'format', range: 'C2:C5', format: 'longDate' }],
      hints: ['Le format Date longue écrit le jour de la semaine et le mois en toutes lettres.'],
    },
    {
      kind: 'manipulation',
      instructions: 'Affiche les remises de {cell:D2:D5} en pourcentage, sans changer leur valeur.',
      checks: [
        { kind: 'format', range: 'D2:D5', format: 'percent' },
        {
          kind: 'values',
          cells: Object.fromEntries(LIGNES.map(([, , , r], i) => [`D${i + 2}`, r])),
          message: 'Les remises ne doivent pas changer : 0,1 doit s’afficher 10 %.',
        },
      ],
      hints: ['Les remises contiennent déjà 0,1, 0,15… : il suffit d’appliquer le format Pourcentage.'],
    },
  ],
  hints: ['Un format ne change jamais la valeur : seul l’affichage change.'],
  solution: {
    explanation:
      'Prix : Monétaire. Dates : Date longue. Remises : Pourcentage, ce qui affiche 10 %, 15 %, 5 % et 20 % sans retaper les valeurs.',
    apply: [
      {
        set: Object.fromEntries(
          LIGNES.flatMap(([, prix, debut, remise], i) => [
            [`B${i + 2}`, { v: prix, format: 'currency' as const }],
            [`C${i + 2}`, { v: debut, format: 'longDate' as const }],
            [`D${i + 2}`, { v: remise, format: 'percent' as const }],
          ]),
        ),
      },
    ],
  },
};
