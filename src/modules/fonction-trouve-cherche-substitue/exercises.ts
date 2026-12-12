import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6];

const MAILS = [
  'lea.martin@exemple.fr',
  'h.petit@societe.com',
  'ines@atelier.fr',
  'paul.morel@exemple.fr',
  'sarah-blanc@web.fr',
];
const ID = (r: number) => `=LEFT(A${r},FIND("@",A${r})-1)`;

export const identifiant: Exercise = {
  type: 'formula',
  id: 'identifiant',
  title: 'L’identifiant d’une adresse',
  instructions:
    'En {cell:B2}, extrais ce qui précède l’arobase de l’adresse e-mail, avec {fn:LEFT} et {fn:FIND}. Recopie jusqu’en {cell:B6}.',
  sheet: {
    rows: 8,
    cols: 2,
    cells: {
      A1: h('E-mail'),
      B1: h('Identifiant'),
      ...Object.fromEntries(R.map((r, i) => [`A${r}`, MAILS[i]!])),
    },
    columnWidths: { A: 200, B: 130 },
    locked: ['A1:B1', 'A2:A6'],
  },
  target: 'B2:B6',
  expected: { formula: ID(2) },
  rules: { requireFunctions: ['LEFT', 'FIND'], perturb: [{ set: { A3: 'contact@exemple.fr' } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=LEFT(A2,FIND("@",A2))',
      message:
        'L’arobase est incluse : {fn:FIND} donne sa position, il faut s’arrêter un caractère avant (-1).',
    },
  ],
  hints: [
    '{f:=FIND("@",A2)} donne la position de l’arobase.',
    'Garde les caractères qui la précèdent : {f:=LEFT(A2,FIND("@",A2)-1)}.',
  ],
  solution: {
    explanation: `{f:${ID(2)}} : l’arobase de « lea.martin@exemple.fr » est en {num:11}e position, on garde les {num:10} premiers caractères.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`B${r}`, ID(r)])) }],
  },
};

export const casse: Exercise = {
  type: 'quiz',
  id: 'casse',
  title: 'Majuscules et position',
  question: 'Que renvoie {f:=FIND("e","Excel")} ?',
  choices: [
    { id: 'a', label: '{num:1}', feedback: '{fn:FIND} respecte la casse : le E majuscule ne compte pas.' },
    { id: 'b', label: '{num:4}' },
    { id: 'c', label: '{err:VALUE}', feedback: 'Il y a bien un « e » minuscule dans « Excel ».' },
  ],
  correct: ['b'],
  hints: ['{fn:FIND} distingue-t-elle E et e ?'],
  solution: {
    explanation:
      '{fn:FIND} respecte la casse : le premier « e » minuscule est en 4e position. {fn:SEARCH} donnerait {num:1}.',
  },
};

export const introuvable: Exercise = {
  type: 'formula',
  id: 'introuvable',
  title: 'Contient-il le mot ?',
  instructions:
    'En {cell:B2}, avec {fn:SEARCH}, affiche « Urgent » si le libellé contient « urgent », quelle que soit la casse, sinon « Normal ». Recopie jusqu’en {cell:B6}.',
  sheet: {
    rows: 8,
    cols: 2,
    cells: {
      A1: h('Demande'),
      B1: h('Priorité'),
      ...Object.fromEntries(
        R.map((r, i) => [
          `A${r}`,
          [
            'URGENT : panne serveur',
            'Commande de papier',
            'Rappel urgent client',
            'Réunion lundi',
            'Facture Urgente',
          ][i]!,
        ]),
      ),
    },
    columnWidths: { A: 200, B: 100 },
    locked: ['A1:B1', 'A2:A6'],
  },
  target: 'B2:B6',
  expected: { formula: '=IF(ISNUMBER(SEARCH("urgent",A2)),"Urgent","Normal")' },
  rules: { requireFunctions: ['SEARCH'], perturb: [{ set: { A3: 'Très urgent' } }] },
  hints: [
    'Introuvable, {fn:SEARCH} donne {err:VALUE} ; trouvée, elle donne un nombre.',
    '{f:=IF(ISNUMBER(SEARCH("urgent",A2)),"Urgent","Normal")}',
  ],
  solution: {
    explanation:
      '{f:=IF(ISNUMBER(SEARCH("urgent",A2)),"Urgent","Normal")} : {fn:ISNUMBER} transforme la position ou l’erreur en {bool:true} ou {bool:false}. {f:=IFERROR(IF(SEARCH("urgent",A2),"Urgent"),"Normal")} marche aussi.',
    apply: [
      {
        set: Object.fromEntries(
          R.map((r) => [`B${r}`, `=IF(ISNUMBER(SEARCH("urgent",A${r})),"Urgent","Normal")`]),
        ),
      },
    ],
  },
};

const TEL = (r: number) => `=SUBSTITUTE(A${r},".","")`;

export const separateurs: Exercise = {
  type: 'formula',
  id: 'separateurs',
  title: 'Enlever les points',
  instructions:
    'Les numéros de la colonne A sont écrits avec des points. En {cell:B2}, avec {fn:SUBSTITUTE}, supprime tous les points, puis recopie jusqu’en {cell:B6}.',
  sheet: {
    rows: 8,
    cols: 2,
    cells: {
      A1: h('Téléphone'),
      B1: h('Sans points'),
      ...Object.fromEntries(
        R.map((r, i) => [
          `A${r}`,
          ['01.45.67.89.10', '06.12.34.56.78', '04.78.00.11.22', '0612345678', '09.87.65.43.21'][i]!,
        ]),
      ),
    },
    formats: { 'A2:A6': 'text' },
    columnWidths: { A: 130, B: 120 },
    locked: ['A1:B1', 'A2:A6'],
  },
  target: 'B2:B6',
  expected: { formula: '=SUBSTITUTE(A2,".","")' },
  rules: { requireFunctions: ['SUBSTITUTE'], perturb: [{ set: { A5: '07.07.07.07.07' } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=SUBSTITUTE(A2,".","",1)',
      message:
        'Le 4e argument limite le remplacement à une seule occurrence : retire-le pour remplacer tous les points.',
    },
  ],
  hints: ['Remplacer par "" revient à supprimer.', '{f:=SUBSTITUTE(A2,".","")}'],
  solution: {
    explanation: `{f:${TEL(2)}} : « 01.45.67.89.10 » devient « 0145678910 », qui reste du texte et garde son 0.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`B${r}`, TEL(r)])) }],
  },
};

export const nouvelleAnnee: Exercise = {
  type: 'quiz',
  id: 'nouvelle-annee',
  title: 'SUBSTITUE ou REMPLACER ?',
  question: '{cell:A1} contient « 2025-2025-B ». Que renvoie {f:=REPLACE(A1,6,4,"2026")} ?',
  choices: [
    {
      id: 'a',
      label: '« 2026-2026-B »',
      feedback: '{fn:REPLACE} agit à une position, pas sur toutes les occurrences.',
    },
    { id: 'b', label: '« 2025-2026-B »' },
    { id: 'c', label: '« 2026-2025-B »', feedback: 'La position 6 est le début du second « 2025 ».' },
  ],
  correct: ['b'],
  hints: ['Compte les caractères : le 6e est le premier chiffre du second bloc.'],
  solution: {
    explanation:
      '{fn:REPLACE} remplace {num:4} caractères à partir du {num:6}e : « 2025-2026-B ». {f:=SUBSTITUTE(A1,"2025","2026")} aurait remplacé les deux.',
  },
};

const STATUTS = [
  'Commande en cours',
  'En cours de livraison',
  'en cours de préparation',
  'Annulée',
  'Retour en cours',
];

export const statutsRemise: Exercise = {
  type: 'challenge',
  id: 'statuts-remise',
  title: 'Cas réel : remplacer un libellé',
  context:
    'Un export mélange les libellés « en cours » et « En cours ». Le service veut remplacer seulement « en cours », en minuscules, par « en attente ».',
  sheet: {
    rows: 9,
    cols: 3,
    cells: {
      A1: h('Statut'),
      B1: h('Nouveau statut'),
      ...Object.fromEntries(R.map((r, i) => [`A${r}`, STATUTS[i]!])),
      A8: h('Contient « cours »'),
    },
    columnWidths: { A: 200, B: 200 },
    locked: ['A1:B1', 'A2:A6', 'A8'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:B2:B6}, avec {fn:SUBSTITUTE}, remplace « en cours », en minuscules, par « en attente ».',
      target: 'B2:B6',
      expected: { formula: '=SUBSTITUTE(A2,"en cours","en attente")' },
      rules: {
        requireFunctions: ['SUBSTITUTE'],
        perturb: [{ set: { A5: 'Paiement en cours' } }, { set: { A5: 'Parcours client' } }],
      },
      hints: [
        '{fn:SUBSTITUTE} prend le texte, l’ancien texte, puis le nouveau.',
        '{f:=SUBSTITUTE(A2,"en cours","en attente")}',
      ],
    },
    {
      kind: 'formula',
      instructions:
        'En {cell:B8}, compte les statuts de {cell:A2:A6} qui contiennent « cours », quelle que soit la casse.',
      target: 'B8',
      expected: { formula: '=COUNTIF(A2:A6,"*cours*")' },
      rules: { perturb: [{ set: { A5: 'Paiement en cours' } }] },
      hints: [
        '{fn:COUNTIF} accepte les jokers : * remplace n’importe quelle suite de caractères.',
        '{f:=COUNTIF(A2:A6,"*cours*")}',
      ],
    },
  ],
  hints: ['{fn:SUBSTITUTE} respecte la casse : « En cours » n’est pas remplacé par la même formule.'],
  solution: {
    explanation:
      '{f:=SUBSTITUTE(A2,"en cours","en attente")} ne remplace que « en cours » en minuscules : « En cours de livraison » reste tel quel. {f:=COUNTIF(A2:A6,"*cours*")} ignore la casse et donne {num:4}.',
    apply: [
      {
        set: {
          ...Object.fromEntries(R.map((r) => [`B${r}`, `=SUBSTITUTE(A${r},"en cours","en attente")`])),
          B8: '=COUNTIF(A2:A6,"*cours*")',
        },
      },
    ],
  },
};
