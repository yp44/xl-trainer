import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';
import { catalogue, PRODUITS } from './data';

const demande = (ref: string, label = 'Prix'): Record<string, CellSpec> => ({
  F1: { v: 'Référence', bold: true },
  G1: { v: label, bold: true },
  F2: ref,
});

export const prixRechercheX: Exercise = {
  type: 'formula',
  id: 'prix-recherchex',
  title: 'Le prix d’un produit',
  instructions:
    'En {cell:G2}, affiche le prix du produit dont la référence est en {cell:F2}, avec {fn:XLOOKUP}.',
  sheet: catalogue(demande('P-104')),
  target: 'G2',
  expected: { formula: '=XLOOKUP(F2,A2:A9,C2:C9)' },
  rules: {
    requireFunctions: ['XLOOKUP'],
    perturb: [
      { set: { F2: 'P-107' }, label: 'quand on cherche une autre référence' },
      { set: { C2: 13.9 }, label: 'quand le prix change dans le catalogue' },
    ],
  },
  hints: [
    '{fn:XLOOKUP} a besoin de trois choses : la valeur cherchée, où la chercher, quoi renvoyer.',
    'Tu cherches F2 dans les références A2:A9 et tu renvoies le prix en C2:C9.',
    'La formule est {f:=XLOOKUP(F2,A2:A9,C2:C9)}.',
  ],
  solution: {
    explanation:
      '{f:=XLOOKUP(F2,A2:A9,C2:C9)} trouve F2 dans A2:A9 et renvoie la cellule de C2:C9 sur la même ligne.',
    apply: [{ set: { G2: '=XLOOKUP(F2,A2:A9,C2:C9)' } }],
  },
};

export const nonTrouve: Exercise = {
  type: 'formula',
  id: 'non-trouve',
  title: 'Une référence inconnue',
  instructions:
    'La référence en {cell:F2} n’existe pas. En {cell:G2}, cherche son prix avec {fn:XLOOKUP} et affiche « Introuvable » au lieu de l’erreur.',
  sheet: catalogue(demande('P-999')),
  target: 'G2',
  expected: { formula: '=XLOOKUP(F2,A2:A9,C2:C9,"Introuvable")' },
  rules: { perturb: [{ set: { F2: 'P-102' }, label: 'quand la référence existe' }] },
  hints: [
    'Quand {fn:XLOOKUP} ne trouve rien, elle renvoie {err:NA}… sauf si tu lui donnes un 4e argument.',
    'La formule est {f:=XLOOKUP(F2,A2:A9,C2:C9,"Introuvable")}.',
  ],
  solution: {
    explanation:
      'Le 4e argument de {fn:XLOOKUP} est la valeur renvoyée si rien n’est trouvé : {f:=XLOOKUP(F2,A2:A9,C2:C9,"Introuvable")}.',
    apply: [{ set: { G2: '=XLOOKUP(F2,A2:A9,C2:C9,"Introuvable")' } }],
  },
};

export const prixRechercheV: Exercise = {
  type: 'formula',
  id: 'prix-recherchev',
  title: 'La même chose avec RECHERCHEV',
  instructions: 'En {cell:G2}, affiche le prix du produit de {cell:F2}, cette fois avec {fn:VLOOKUP}.',
  sheet: catalogue(demande('P-104')),
  target: 'G2',
  expected: { formula: '=VLOOKUP(F2,A2:C9,3,FALSE)' },
  rules: {
    requireFunctions: ['VLOOKUP'],
    perturb: [{ set: { F2: 'P-107' }, label: 'avec une autre référence' }],
  },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=VLOOKUP(F2,A2:C9,3)',
      message:
        'Sans 4e argument, {fn:VLOOKUP} fait une recherche approximative : sur une liste non triée, elle renvoie un mauvais prix sans afficher d’erreur. Ajoute {bool:false} en 4e argument.',
    },
  ],
  hints: [
    '{fn:VLOOKUP} cherche dans la première colonne de la table et renvoie la colonne dont tu donnes le numéro.',
    'La table est A2:C9 et le prix est dans sa 3e colonne.',
    'N’oublie pas le 4e argument {bool:false} : {f:=VLOOKUP(F2,A2:C9,3,FALSE)}.',
  ],
  solution: {
    explanation:
      '{f:=VLOOKUP(F2,A2:C9,3,FALSE)} : cherche F2 dans la 1re colonne de A2:C9, renvoie la 3e colonne, en correspondance exacte.',
    apply: [{ set: { G2: '=VLOOKUP(F2,A2:C9,3,FALSE)' } }],
  },
};

const commandes = [750, 120, 2400, 499, 5000, 1000];

export const remiseBareme: Exercise = {
  type: 'formula',
  id: 'remise-bareme',
  title: 'Le taux de remise',
  instructions:
    'En {cell:B2}, trouve le taux de remise de la commande d’après le barème ({cell:E2:F5}), puis recopie jusqu’en {cell:B7}.',
  sheet: {
    rows: 9,
    cols: 6,
    cells: {
      A1: { v: 'Commande', bold: true },
      B1: { v: 'Remise', bold: true },
      ...Object.fromEntries(commandes.map((c, i) => [`A${i + 2}`, { v: c, format: 'currency' as const }])),
      E1: { v: 'À partir de', bold: true },
      F1: { v: 'Remise', bold: true },
      E2: 0,
      F2: { v: 0, format: 'percent' },
      E3: 500,
      F3: { v: 0.02, format: 'percent' },
      E4: 1000,
      F4: { v: 0.05, format: 'percent' },
      E5: 5000,
      F5: { v: 0.08, format: 'percent' },
    },
    locked: ['A1:B1', 'A2:A7', 'E1:F5'],
  },
  target: 'B2:B7',
  expected: { formula: '=VLOOKUP(A2,$E$2:$F$5,2,TRUE)' },
  rules: { perturb: [{ set: { A3: 999.99, F4: 0.06 } }] },
  hints: [
    'Le barème est trié par ordre croissant : une recherche approximative prend la dernière ligne inférieure ou égale.',
    'Avec {fn:VLOOKUP}, mets {bool:true} en 4e argument. Bloque le barème avec $ pour la recopie.',
    'La formule est {f:=VLOOKUP(A2,$E$2:$F$5,2,TRUE)}.',
  ],
  solution: {
    explanation:
      '{f:=VLOOKUP(A2,$E$2:$F$5,2,TRUE)} : pour 750 €, la dernière ligne inférieure ou égale est 500, donc 2 %. Avec {fn:XLOOKUP} : {f:=XLOOKUP(A2,$E$2:$E$5,$F$2:$F$5,,-1)}.',
    apply: [
      {
        set: Object.fromEntries(
          commandes.map((_, i) => [`B${i + 2}`, `=VLOOKUP(A${i + 2},$E$2:$F$5,2,TRUE)`]),
        ),
      },
    ],
  },
};

const villes: [string, number][] = [
  ['Lyon', 69001],
  ['Lille', 59000],
  ['Nantes', 44000],
  ['Bordeaux', 33000],
  ['Rennes', 35000],
  ['Brest', 29200],
  ['Toulouse', 31000],
  ['Strasbourg', 67000],
];

export const rechercheGauche: Exercise = {
  type: 'formula',
  id: 'recherche-gauche',
  title: 'Chercher vers la gauche',
  instructions:
    'En {cell:G2}, affiche la ville dont le code postal est en {cell:F2}. Le code est à droite de la ville : utilise {fn:INDEX} et {fn:MATCH}.',
  sheet: {
    rows: 12,
    cols: 8,
    cells: {
      A1: { v: 'Ville', bold: true },
      B1: { v: 'Code postal', bold: true },
      ...Object.fromEntries(villes.map(([v], i) => [`A${i + 2}`, v])),
      ...Object.fromEntries(villes.map(([, c], i) => [`B${i + 2}`, c])),
      F1: { v: 'Code', bold: true },
      G1: { v: 'Ville', bold: true },
      F2: 35000,
    },
    locked: ['A1:B9', 'F1:G1'],
  },
  target: 'G2',
  expected: { formula: '=INDEX(A2:A9,MATCH(F2,B2:B9,0))' },
  rules: {
    requireFunctions: ['INDEX', 'MATCH'],
    perturb: [{ set: { F2: 59000 } }, { set: { F2: 29200 } }, { set: { F2: 67000 } }],
  },
  hints: [
    '{fn:MATCH} donne la position d’une valeur dans une plage ; {fn:INDEX} renvoie la cellule à une position donnée.',
    '{f:MATCH(F2,B2:B9,0)} trouve la ligne du code (0 = correspondance exacte).',
    'La formule est {f:=INDEX(A2:A9,MATCH(F2,B2:B9,0))}.',
  ],
  solution: {
    explanation:
      '{f:=INDEX(A2:A9,MATCH(F2,B2:B9,0))} : {fn:MATCH} trouve la position du code dans B2:B9, {fn:INDEX} renvoie la ville à cette position dans A2:A9.',
    apply: [{ set: { G2: '=INDEX(A2:A9,MATCH(F2,B2:B9,0))' } }],
  },
};

export const quizRechercheV: Exercise = {
  type: 'quiz',
  id: 'quiz-recherchev',
  title: 'Un prix faux sans erreur',
  question: 'Pourquoi {fn:VLOOKUP} peut-elle renvoyer un mauvais prix sans afficher d’erreur ?',
  choices: [
    { id: 'a', label: 'Le 4e argument est omis : la recherche est approximative' },
    {
      id: 'b',
      label: 'Le numéro de colonne est trop grand',
      feedback: 'Dans ce cas, Excel affiche {err:REF}.',
    },
    {
      id: 'c',
      label: 'La valeur cherchée n’existe pas',
      feedback: 'En correspondance exacte, Excel affiche {err:NA}.',
    },
  ],
  correct: ['a'],
  hints: ['Que vaut le 4e argument de {fn:VLOOKUP} quand on ne l’écrit pas ?'],
  solution: {
    explanation:
      'Sans 4e argument, {fn:VLOOKUP} suppose une liste triée et fait une recherche approximative : sur une liste non triée, elle peut renvoyer la ligne d’un autre produit.',
  },
};

const lignesFacture: [string, number][] = [
  ['P-103', 4],
  ['P-107', 1],
  ['P-101', 10],
  ['P-105', 2],
];
const prixDe = (ref: string) => PRODUITS.find(([r]) => r === ref)![2];
export const TOTAL_FACTURE = lignesFacture.reduce((t, [ref, q]) => t + prixDe(ref) * q, 0);

export const facture: Exercise = {
  type: 'challenge',
  id: 'facture',
  title: 'La facture',
  context:
    'Tu prépares la facture d’un client à partir du catalogue (colonnes A à C). Les références commandées et les quantités sont déjà saisies.',
  sheet: catalogue(
    {
      E1: { v: 'Référence', bold: true },
      F1: { v: 'Désignation', bold: true },
      G1: { v: 'Quantité', bold: true },
      H1: { v: 'Total', bold: true },
      ...Object.fromEntries(
        lignesFacture.flatMap(([r, q], i) => [
          [`E${i + 2}`, r],
          [`G${i + 2}`, q],
        ]),
      ),
    },
    { locked: ['A1:C9', 'E1:H1', 'E2:E5', 'G2:G5'] },
  ),
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:F2:F5}, affiche la désignation de chaque produit.',
      hints: ['Cherche la référence dans A2:A9 et renvoie B2:B9. Bloque les plages avec $ pour recopier.'],
      target: 'F2:F5',
      expected: { formula: '=XLOOKUP(E2,$A$2:$A$9,$B$2:$B$9)' },
      rules: { perturb: [{ set: { B3: 'Stylo gel' } }] },
    },
    {
      kind: 'formula',
      instructions:
        'En {cell:H2:H5}, calcule le total de chaque ligne (quantité × prix unitaire du catalogue).',
      hints: ['Le prix unitaire se cherche comme la désignation, mais dans C2:C9.'],
      target: 'H2:H5',
      expected: { formula: '=G2*XLOOKUP(E2,$A$2:$A$9,$C$2:$C$9)' },
      rules: { perturb: [{ set: { C5: 25 } }] },
    },
    {
      kind: 'answer',
      question: 'Quel est le montant total de la facture (en euros) ?',
      answer: TOTAL_FACTURE,
      tolerance: 0.005,
      hints: ['Additionne la colonne H avec {fn:SUM}.'],
    },
  ],
  hints: ['Commence par les désignations : c’est la même recherche que pour le prix.'],
  solution: {
    explanation:
      'Désignation : {f:=XLOOKUP(E2,$A$2:$A$9,$B$2:$B$9)} ; total : {f:=G2*XLOOKUP(E2,$A$2:$A$9,$C$2:$C$9)}. Le total de la facture est la somme de H2:H5.',
    apply: [
      {
        set: Object.fromEntries(
          lignesFacture.flatMap((_, i) => [
            [`F${i + 2}`, `=XLOOKUP(E${i + 2},$A$2:$A$9,$B$2:$B$9)`],
            [`H${i + 2}`, `=G${i + 2}*XLOOKUP(E${i + 2},$A$2:$A$9,$C$2:$C$9)`],
          ]),
        ),
      },
    ],
  },
};
