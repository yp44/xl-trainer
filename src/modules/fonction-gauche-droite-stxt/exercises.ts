import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6];

const ADRESSES = ['75011 Paris', '69003 Lyon', '13008 Marseille', '33000 Bordeaux', '59800 Lille'];

export const codePostal: Exercise = {
  type: 'formula',
  id: 'code-postal',
  title: 'Le code postal',
  instructions:
    'Chaque cellule de la colonne A commence par un code postal de 5 chiffres. En {cell:B2}, avec {fn:LEFT}, extrais-le, puis recopie jusqu’en {cell:B6}.',
  sheet: {
    rows: 8,
    cols: 2,
    cells: {
      A1: h('Ville'),
      B1: h('Code postal'),
      ...Object.fromEntries(R.map((r, i) => [`A${r}`, ADRESSES[i]!])),
    },
    columnWidths: { A: 150, B: 100 },
    locked: ['A1:B1', 'A2:A6'],
  },
  target: 'B2:B6',
  expected: { formula: '=LEFT(A2,5)' },
  rules: { requireFunctions: ['LEFT'], perturb: [{ set: { A3: '06000 Nice' } }] },
  hints: ['Le code postal, ce sont les 5 premiers caractères.', '{f:=LEFT(A2,5)}'],
  solution: {
    explanation: '{f:=LEFT(A2,5)} : « 75011 », du texte. Garder le texte conserve le 0 de « 06000 ».',
    apply: [{ set: Object.fromEntries(R.map((r) => [`B${r}`, `=LEFT(A${r},5)`])) }],
  },
};

const FACTURES = [
  'FAC-2026-0042-LYO',
  'FAC-2025-0815-PAR',
  'FAC-2026-0107-NAN',
  'FAC-2024-1230-LIL',
  'FAC-2026-0003-PAR',
];

export const villeFacture: Exercise = {
  type: 'formula',
  id: 'ville-facture',
  title: 'Le site et l’année d’une facture',
  instructions:
    'Les numéros de facture ont la forme FAC-année-numéro-site. En {cell:B2}, avec {fn:RIGHT}, extrais le code du site (3 lettres). En {cell:C2}, avec {fn:MID}, extrais l’année (4 caractères à partir du 5e). Recopie les deux jusqu’à la ligne 6.',
  sheet: {
    rows: 8,
    cols: 3,
    cells: {
      A1: h('Facture'),
      B1: h('Site'),
      C1: h('Année'),
      ...Object.fromEntries(R.map((r, i) => [`A${r}`, FACTURES[i]!])),
    },
    columnWidths: { A: 170 },
    locked: ['A1:C1', 'A2:A6'],
  },
  target: 'B2:C6',
  expected: {
    values: Object.fromEntries(
      R.flatMap((r) => [
        [`B${r}`, `=RIGHT(A${r},3)`],
        [`C${r}`, `=MID(A${r},5,4)`],
      ]),
    ),
  },
  rules: { perturb: [{ set: { A3: 'FAC-2027-0001-MAR' } }] },
  hints: ['Le site : les 3 derniers caractères.', 'L’année : {f:=MID(A2,5,4)}.'],
  solution: {
    explanation: '{f:=RIGHT(A2,3)} donne « LYO » et {f:=MID(A2,5,4)} donne « 2026 ».',
    apply: [
      {
        set: Object.fromEntries(
          R.flatMap((r) => [
            [`B${r}`, `=RIGHT(A${r},3)`],
            [`C${r}`, `=MID(A${r},5,4)`],
          ]),
        ),
      },
    ],
  },
};

export const sansNombre: Exercise = {
  type: 'quiz',
  id: 'sans-nombre',
  title: 'Sans nombre de caractères',
  question: '{cell:A1} contient « Bordeaux ». Que renvoie {f:=RIGHT(A1)} ?',
  choices: [
    { id: 'a', label: '« Bordeaux »', feedback: 'Sans 2e argument, {fn:RIGHT} ne prend pas tout le texte.' },
    { id: 'b', label: '« x »' },
    { id: 'c', label: '{err:VALUE}', feedback: 'Le 2e argument est facultatif.' },
  ],
  correct: ['b'],
  hints: ['Le nombre de caractères vaut 1 par défaut.'],
  solution: { explanation: 'Par défaut, {fn:RIGHT} prend 1 caractère : « x ».' },
};

export const texteOuNombre: Exercise = {
  type: 'quiz',
  id: 'texte-ou-nombre',
  title: 'Texte ou nombre ?',
  question: '{cell:A1} contient « 2026-A ». Que renvoie {f:=LEFT(A1,4)=2026} ?',
  choices: [
    {
      id: 'a',
      label: '{bool:true}',
      feedback: '« 2026 » est un texte : Excel ne le compare pas comme le nombre 2026.',
    },
    { id: 'b', label: '{bool:false}' },
    { id: 'c', label: '{err:VALUE}', feedback: 'Comparer un texte et un nombre ne donne pas d’erreur.' },
  ],
  correct: ['b'],
  hints: ['Le résultat de {fn:LEFT} est-il un texte ou un nombre ?'],
  solution: {
    explanation:
      '{fn:LEFT} renvoie le texte « 2026 ». Un texte n’est jamais égal à un nombre : {bool:false}. Avec {f:=VALUE(LEFT(A1,4))=2026}, on obtient {bool:true}.',
  },
};

export const anneeNombre: Exercise = {
  type: 'formula',
  id: 'annee-nombre',
  title: 'L’année, en nombre',
  instructions:
    'En {cell:B2}, extrais l’année de la facture (4 caractères à partir du 5e) sous forme de nombre, pour pouvoir calculer avec. Recopie jusqu’en {cell:B6}.',
  sheet: {
    rows: 8,
    cols: 2,
    cells: {
      A1: h('Facture'),
      B1: h('Année'),
      ...Object.fromEntries(R.map((r, i) => [`A${r}`, FACTURES[i]!])),
    },
    columnWidths: { A: 170 },
    locked: ['A1:B1', 'A2:A6'],
  },
  target: 'B2:B6',
  expected: { formula: '=VALUE(MID(A2,5,4))' },
  rules: { perturb: [{ set: { A4: 'FAC-2030-0107-NAN' } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=MID(A2,5,4)',
      message: 'C’est bien l’année, mais en texte (elle s’aligne à gauche). Convertis-la avec {fn:VALUE}.',
    },
  ],
  hints: ['{f:MID(A2,5,4)} donne le texte « 2026 ».', 'Convertis-le : {f:=VALUE(MID(A2,5,4))}.'],
  solution: {
    explanation:
      '{f:=VALUE(MID(A2,5,4))} donne le nombre 2026, aligné à droite. {f:=MID(A2,5,4)+0} marche aussi.',
    apply: [{ set: Object.fromEntries(R.map((r) => [`B${r}`, `=VALUE(MID(A${r},5,4))`])) }],
  },
};

const CODES = ['FR-PAR-0153', 'BE-BRU-0027', 'FR-LYO-1204', 'CH-GEN-0390', 'FR-PAR-0088'];

export const codesSites: Exercise = {
  type: 'challenge',
  id: 'codes-sites',
  title: 'Cas réel : découper des codes',
  context: 'Chaque code de la colonne A a la forme pays-site-numéro : « FR-PAR-0153 ».',
  sheet: {
    rows: 9,
    cols: 4,
    cells: {
      A1: h('Code'),
      B1: h('Site'),
      C1: h('Numéro'),
      ...Object.fromEntries(R.map((r, i) => [`A${r}`, CODES[i]!])),
      A8: h('Total'),
    },
    columnWidths: { A: 130 },
    locked: ['A1:C1', 'A2:A6', 'A8'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:B2:B6}, extrais le code du site (les 3 lettres du milieu).',
      target: 'B2:B6',
      expected: { formula: '=MID(A2,4,3)' },
      rules: { perturb: [{ set: { A3: 'IT-ROM-0001' } }] },
      hints: ['Le site commence au 4e caractère et en compte 3.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:C2:C6}, extrais le numéro (les 4 derniers caractères) sous forme de nombre.',
      target: 'C2:C6',
      expected: { formula: '=VALUE(RIGHT(A2,4))' },
      rules: { perturb: [{ set: { A4: 'FR-LYO-0001' } }] },
      hints: ['{fn:RIGHT} donne un texte : convertis-le avec {fn:VALUE}.'],
    },
    {
      kind: 'answer',
      question: 'Quelle est la somme des numéros de C2:C6 ?',
      answer: 1862,
      hints: ['153 + 27 + 1204 + 390 + 88.'],
    },
  ],
  hints: ['Compte les positions : « FR-PAR-0153 », le P est le 4e caractère.'],
  solution: {
    explanation:
      '{f:=MID(A2,4,3)} donne « PAR » ; {f:=VALUE(RIGHT(A2,4))} donne le nombre 153. La somme des numéros vaut {num:1862}.',
    apply: [
      {
        set: Object.fromEntries(
          R.flatMap((r) => [
            [`B${r}`, `=MID(A${r},4,3)`],
            [`C${r}`, `=VALUE(RIGHT(A${r},4))`],
          ]),
        ),
      },
    ],
  },
};
