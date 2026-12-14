import type { Exercise } from '@sdk/exercises';
import { PAR_REGION, SOURCE, ventes } from './data';

const pivot = { pivot: true };

export const creerTcd: Exercise = {
  type: 'manipulation',
  id: 'creer-tcd',
  title: 'Le chiffre d’affaires par région',
  instructions:
    'Crée un tableau croisé dynamique à partir des ventes de {cell:A1:D13}, placé en {cell:F1}, qui donne la somme des montants par région.',
  sheet: ventes(),
  features: pivot,
  checks: [{ kind: 'pivot', at: 'F1', source: SOURCE, rows: 'Région', value: 'Montant', agg: 'sum' }],
  hints: [
    'Clique dans les ventes, puis sur « Tableau croisé dynamique… » : la plage proposée est toute la zone.',
    'Emplacement : {cell:F1}. Les régions vont en lignes, les montants en valeurs.',
    'Lignes : Région, Valeurs : Montant, Synthèse : Somme.',
  ],
  solution: {
    explanation:
      'Le tableau croisé dynamique liste chaque région une fois, triée de A à Z, avec la somme de ses montants : Est {num:260}, Nord {num:550}, Sud {num:390}. La dernière ligne, Total général, fait {num:1200}.',
    apply: [{ pivot: PAR_REGION }],
  },
};

export const totalGeneral: Exercise = {
  type: 'quiz',
  id: 'total-general',
  title: 'La ligne Total général',
  question:
    'Dans le tableau croisé dynamique des montants par région, que vaut la cellule à droite de « Total général » ?',
  choices: [
    { id: 'a', label: 'La somme de tous les montants de la source : {num:1200}' },
    {
      id: 'b',
      label: 'Le nombre de régions : {num:3}',
      feedback: 'Le total général applique le même calcul que les autres lignes, ici une somme de montants.',
    },
    {
      id: 'c',
      label: 'Le plus grand total de région : {num:550}',
      feedback: 'Le total général additionne toutes les lignes de la source, pas seulement la plus grande.',
    },
  ],
  correct: ['a'],
  hints: ['Le total général fait le même calcul que les autres lignes, mais sur toutes les ventes.'],
  solution: {
    explanation:
      '{num:260} + {num:550} + {num:390} = {num:1200} : le total général est la somme de tous les montants, comme {f:=SUM(D2:D13)}.',
  },
};

export const ajouterColonnes: Exercise = {
  type: 'manipulation',
  id: 'ajouter-colonnes',
  title: 'Croiser régions et produits',
  instructions:
    'Le tableau croisé dynamique en {cell:F1} donne les montants par région. Ajoute les produits en colonnes, pour voir chaque région détaillée par produit.',
  sheet: ventes([PAR_REGION]),
  features: pivot,
  checks: [{ kind: 'pivot', source: SOURCE, rows: 'Région', cols: 'Produit', value: 'Montant', agg: 'sum' }],
  hints: [
    'Les champs d’un tableau croisé dynamique se changent quand la cellule active est dedans.',
    'Clique dans le tableau croisé dynamique, puis sur « Champs du tableau croisé… ».',
    'Colonnes : Produit. Garde Région en lignes et la somme de Montant en valeurs.',
  ],
  solution: {
    explanation:
      'Chaque case croise une région et un produit : Nord et Stylo donnent {num:190} ({num:120} + {num:70}). Une colonne et une ligne Total général s’ajoutent.',
    apply: [
      {
        changePivot: { at: 'F2', fields: { rows: 'Région', cols: 'Produit', value: 'Montant', agg: 'sum' } },
      },
    ],
  },
};

export const nombreVentes: Exercise = {
  type: 'manipulation',
  id: 'nombre-ventes',
  title: 'Le nombre de ventes par vendeur',
  instructions:
    'Change le tableau croisé dynamique en {cell:F1} pour qu’il compte les ventes de chaque vendeur, au lieu d’additionner les montants par région.',
  sheet: ventes([PAR_REGION]),
  features: pivot,
  checks: [{ kind: 'pivot', source: SOURCE, rows: 'Vendeur', agg: 'count' }],
  hints: [
    'Deux changements : le champ en lignes et le calcul des valeurs.',
    'Lignes : Vendeur.',
    'Synthèse des valeurs par : Nombre. La colonne s’appelle alors « Nombre de Montant ».',
  ],
  solution: {
    explanation:
      '« Nombre » compte les lignes de la source : Alice a {num:3} ventes, Chloé {num:3}, Bruno, David et Emma {num:2} chacun, pour {num:12} au total.',
    apply: [{ changePivot: { at: 'F2', fields: { rows: 'Vendeur', value: 'Montant', agg: 'count' } } }],
  },
};

export const commeSommeSiEns: Exercise = {
  type: 'quiz',
  id: 'comme-somme-si-ens',
  title: 'Le calcul derrière une case',
  question:
    'Dans le tableau croisé dynamique des montants par région et par produit, quelle formule donne la même valeur que la case Nord / Stylo ?',
  choices: [
    { id: 'a', label: '{f:=SUMIFS(D2:D13,A2:A13,"Nord",C2:C13,"Stylo")}' },
    {
      id: 'b',
      label: '{f:=SUMIF(A2:A13,"Nord",D2:D13)}',
      feedback: 'Cette formule additionne toutes les ventes du Nord, quel que soit le produit.',
    },
    {
      id: 'c',
      label: '{f:=COUNTIFS(A2:A13,"Nord",C2:C13,"Stylo")}',
      feedback: 'Cette formule compte les ventes ; le tableau calcule ici la somme des montants.',
    },
  ],
  correct: ['a'],
  hints: ['La case répond à deux conditions à la fois : la région et le produit.'],
  solution: {
    explanation:
      'Chaque case d’un tableau croisé dynamique en somme est une somme à plusieurs conditions : ici Nord et Stylo, soit {num:120} + {num:70} = {num:190}.',
  },
};

export const actualiser: Exercise = {
  type: 'manipulation',
  id: 'actualiser',
  title: 'Corriger une vente et actualiser',
  instructions:
    'La vente de {cell:D5} a été mal saisie : remplace {num:90} par {num:95}, puis fais en sorte que le tableau croisé dynamique en {cell:F1} en tienne compte.',
  sheet: ventes([PAR_REGION]),
  features: pivot,
  checks: [
    { kind: 'values', cells: { D5: 95 } },
    { kind: 'pivot', source: SOURCE, rows: 'Région', value: 'Montant', agg: 'sum' },
  ],
  hints: [
    'Après la correction, regarde le total de la région Est : a-t-il changé ?',
    'Un tableau croisé dynamique ne se recalcule pas tout seul : il faut l’actualiser.',
    'Tape {num:95} en {cell:D5}, puis clique dans le tableau croisé dynamique et sur Actualiser.',
  ],
  solution: {
    explanation:
      'Le tableau croisé dynamique garde ses valeurs jusqu’à l’actualisation : Est passe alors de {num:260} à {num:265}, et le total général de {num:1200} à {num:1205}.',
    apply: [{ set: { D5: 95 } }, { refreshPivot: 'F2' }],
  },
};

export const nouvelleLigne: Exercise = {
  type: 'quiz',
  id: 'nouvelle-ligne',
  title: 'Une vente ajoutée sous la liste',
  question: `Le tableau croisé dynamique a été créé sur la plage ${SOURCE}. Tu ajoutes une vente en ligne {num:14}, puis tu l’actualises. La nouvelle vente est-elle comptée ?`,
  choices: [
    {
      id: 'a',
      label: 'Oui, l’actualisation lit toutes les lignes remplies',
      feedback: 'L’actualisation relit la plage source, qui s’arrête toujours à la ligne 13.',
    },
    { id: 'b', label: 'Non : la source reste A1:D13, il faut la modifier ou partir d’un tableau' },
    {
      id: 'c',
      label: 'Non, et Excel affiche une erreur',
      feedback: 'Aucune erreur : la ligne 14 est simplement hors de la source.',
    },
  ],
  correct: ['b'],
  hints: ['Actualiser relit la source. Quelle est la source ?'],
  solution: {
    explanation:
      'Une plage source est fixe. Pour qu’elle grandisse avec les données, on crée le tableau croisé dynamique à partir d’un tableau (Mettre sous forme de tableau), ce que le simulateur ne propose pas encore.',
  },
};
