import type { Exercise } from '@sdk/exercises';
import { prix, trimestre } from './data';

export const bilanTrimestre: Exercise = {
  type: 'challenge',
  id: 'bilan-trimestre',
  title: 'Cas réel : le bilan du trimestre',
  context:
    'Les ventes de chaque mois sont sur leur propre feuille, avec le total du mois dans la cellule B5. La feuille Bilan doit les rassembler.',
  sheet: trimestre(),
  features: { sheets: true },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:B2:B4}, affiche le total de chaque mois en lisant la cellule B5 de sa feuille mensuelle.',
      target: 'B2:B4',
      expected: { values: { B2: '=Janvier!B5', B3: '=Février!B5', B4: '=Mars!B5' } },
      rules: {
        forbidHardcodedNumbers: true,
        perturb: [
          { sheet: 'Janvier', set: { B2: 200 }, label: 'quand une vente de janvier change' },
          { sheet: 'Février', set: { B3: 10 }, label: 'quand une vente de février change' },
          { sheet: 'Mars', set: { B4: 90 }, label: 'quand une vente de mars change' },
        ],
      },
      hints: [
        'Chaque mois a sa feuille : la formule doit aller lire la feuille du mois.',
        'Nom de la feuille, point d’exclamation, puis la cellule.',
        'En {cell:B2} : {f:=Janvier!B5}. Fais de même pour Février et Mars.',
      ],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:B5}, calcule le total du trimestre.',
      target: 'B5',
      expected: { formula: '=SUM(B2:B4)' },
      rules: {
        requireFormula: true,
        forbidHardcodedNumbers: true,
        perturb: [{ sheet: 'Mars', set: { B3: 100 }, label: 'quand une vente de mars change' }],
      },
      hints: ['Les trois totaux sont déjà rassemblés en {cell:B2:B4}.', '{f:=SUM(B2:B4)}'],
    },
    {
      kind: 'answer',
      question: 'Combien d’articles ont été vendus sur le trimestre ?',
      answer: 750,
      hints: ['C’est le résultat de {cell:B5}.'],
    },
  ],
  hints: [
    'Une référence vers une autre feuille commence par le nom de la feuille et un point d’exclamation.',
  ],
  solution: {
    explanation:
      '{f:=Janvier!B5}, {f:=Février!B5} et {f:=Mars!B5} donnent {num:245}, {num:255} et {num:250} ; {f:=SUM(B2:B4)} donne {num:750}.',
    apply: [{ set: { B2: '=Janvier!B5', B3: '=Février!B5', B4: '=Mars!B5', B5: '=SUM(B2:B4)' } }],
  },
};

export const apostrophes: Exercise = {
  type: 'quiz',
  id: 'apostrophes',
  title: 'Des apostrophes autour du nom',
  question: "Pourquoi la formule {f:='Ventes 2026'!B3} met-elle le nom de la feuille entre apostrophes ?",
  choices: [
    { id: 'a', label: 'Parce que le nom contient une espace' },
    {
      id: 'b',
      label: 'Parce que la feuille est une autre feuille',
      feedback: '{f:=Janvier!B5} lit aussi une autre feuille, sans apostrophes.',
    },
    {
      id: 'c',
      label: 'Pour bloquer la référence, comme avec $',
      feedback: 'Les apostrophes ne bloquent rien : seul $ fige une référence.',
    },
  ],
  correct: ['a'],
  hints: ['Compare avec {f:=Janvier!B5}, qui n’en a pas besoin.'],
  solution: {
    explanation:
      'Un nom de feuille qui contient une espace ou un autre caractère spécial (tiret…), ou qui commence par un chiffre, s’écrit entre apostrophes.',
  },
};

export const nommerTaux: Exercise = {
  type: 'manipulation',
  id: 'nommer-taux',
  title: 'Nommer le taux de TVA',
  instructions: 'Donne le nom TauxTVA à la cellule {cell:B1}, en passant par la zone Nom.',
  sheet: prix(),
  features: { names: true },
  checks: [
    {
      kind: 'definedName',
      name: 'TauxTVA',
      range: 'B1',
      message: 'Le nom TauxTVA doit désigner la cellule {cell:B1}.',
    },
  ],
  hints: [
    'La zone Nom est la case à gauche de la barre de formule, qui affiche l’adresse de la cellule active.',
    'Sélectionne {cell:B1}, clique dans la zone Nom, tape TauxTVA puis appuie sur Entrée.',
  ],
  solution: {
    explanation: 'Le nom TauxTVA fait maintenant référence à {f:=Prix!$B$1}.',
    apply: [{ defineName: 'TauxTVA', refersTo: 'Prix!$B$1' }],
  },
};

export const prixTTC: Exercise = {
  type: 'formula',
  id: 'prix-ttc-nom',
  title: 'Le prix TTC avec un nom',
  instructions:
    'La cellule {cell:B1} s’appelle TauxTVA. En {cell:C4}, calcule le prix TTC en utilisant ce nom, puis recopie jusqu’en {cell:C7}.',
  sheet: prix({ TauxTVA: '$B$1' }),
  target: 'C4:C7',
  expected: { formula: '=B4*(1+TauxTVA)' },
  rules: {
    requireNames: ['TauxTVA'],
    forbidHardcodedNumbers: { allow: [1] },
    perturb: [
      { set: { B1: 0.055 }, label: 'quand le taux de TVA change' },
      { set: { B5: 20 }, label: 'quand un prix HT change' },
    ],
  },
  hints: [
    'Le prix TTC, c’est le prix HT multiplié par (1 + taux).',
    'Le nom remplace la référence au taux : il ne bouge pas quand tu recopies.',
    '{f:=B4*(1+TauxTVA)}',
  ],
  solution: {
    explanation:
      '{f:=B4*(1+TauxTVA)} donne {num:4.8} pour le cahier. Recopiée, la formule devient {f:=B5*(1+TauxTVA)} : le nom reste le même.',
    apply: [
      { set: { C4: '=B4*(1+TauxTVA)', C5: '=B5*(1+TauxTVA)', C6: '=B6*(1+TauxTVA)', C7: '=B7*(1+TauxTVA)' } },
    ],
  },
};

export const nomSupprime: Exercise = {
  type: 'quiz',
  id: 'nom-supprime',
  title: 'Supprimer un nom utilisé',
  question:
    '{cell:C4} contient {f:=B4*(1+TauxTVA)}. Dans le gestionnaire de noms, tu supprimes le nom TauxTVA. Qu’affiche {cell:C4} ?',
  choices: [
    { id: 'a', label: '{err:NAME}' },
    {
      id: 'b',
      label: '{err:REF}',
      feedback: '{err:REF} signale une cellule supprimée ; ici, c’est un nom qui n’existe plus.',
    },
    {
      id: 'c',
      label: 'Le prix HT',
      feedback: 'Excel ne remplace pas le nom manquant par zéro : la formule est en erreur.',
    },
    {
      id: 'd',
      label: 'Le même prix TTC',
      feedback: 'Le nom n’est pas remplacé par sa cellule : la formule ne le reconnaît plus.',
    },
  ],
  correct: ['a'],
  hints: ['La formule contient un nom qu’Excel ne connaît plus.'],
  solution: {
    explanation: 'Un nom inconnu dans une formule donne {err:NAME}, comme une fonction mal orthographiée.',
  },
};

export const recopieNom: Exercise = {
  type: 'quiz',
  id: 'recopie-nom',
  title: 'Recopier une formule avec un nom',
  question: 'Tu recopies {f:=B4*(1+TauxTVA)} de {cell:C4} vers {cell:C5}. Quelle formule obtiens-tu ?',
  choices: [
    { id: 'a', label: '{f:=B5*(1+TauxTVA)}' },
    {
      id: 'b',
      label: '{f:=B5*(1+TauxTVB)}',
      feedback: 'Un nom n’est pas une référence relative : il ne se décale jamais.',
    },
    {
      id: 'c',
      label: '{f:=B4*(1+TauxTVA)}',
      feedback: '{cell:B4} est une référence relative : elle se décale d’une ligne.',
    },
  ],
  correct: ['a'],
  hints: ['La référence relative se décale ; le nom, lui, désigne toujours la même cellule.'],
  solution: {
    explanation: '{cell:B4} devient {cell:B5}, et TauxTVA désigne toujours {cell:B1}, comme {f:=$B$1}.',
  },
};
