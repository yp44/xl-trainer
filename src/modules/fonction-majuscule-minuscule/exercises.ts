import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6];

export const codesMajuscules: Exercise = {
  type: 'formula',
  id: 'codes-majuscules',
  title: 'Des codes en majuscules',
  instructions:
    'Les codes pays ont été saisis n’importe comment. En {cell:B2}, avec {fn:UPPER}, écris-les en majuscules, puis recopie jusqu’en {cell:B6}.',
  sheet: {
    rows: 8,
    cols: 2,
    cells: {
      A1: h('Saisie'),
      B1: h('Code'),
      ...Object.fromEntries(R.map((r, i) => [`A${r}`, ['fr', 'Be', 'CH', 'lu', 'dE'][i]!])),
    },
    locked: ['A1:B1', 'A2:A6'],
  },
  target: 'B2:B6',
  expected: { formula: '=UPPER(A2)' },
  rules: { requireFunctions: ['UPPER'], perturb: [{ set: { A3: 'it' } }] },
  hints: ['{fn:UPPER} prend le texte (ou la cellule) à convertir.', '{f:=UPPER(A2)}'],
  solution: {
    explanation: '{f:=UPPER(A2)} : « fr » devient « FR ».',
    apply: [{ set: Object.fromEntries(R.map((r) => [`B${r}`, `=UPPER(A${r})`])) }],
  },
};

export const nomsPropres: Exercise = {
  type: 'formula',
  id: 'noms-propres',
  title: 'Prénom et nom bien écrits',
  instructions:
    'En {cell:B2}, avec {fn:PROPER}, mets une majuscule au début de chaque mot et le reste en minuscules. Recopie jusqu’en {cell:B6}.',
  sheet: {
    rows: 8,
    cols: 2,
    cells: {
      A1: h('Saisie'),
      B1: h('Nom'),
      ...Object.fromEntries(
        R.map((r, i) => [
          `A${r}`,
          ['LÉA MARTIN', 'hugo petit', 'jean-paul ROUX', 'iNÈS morel', 'sarah blanc'][i]!,
        ]),
      ),
    },
    columnWidths: { A: 140, B: 140 },
    locked: ['A1:B1', 'A2:A6'],
  },
  target: 'B2:B6',
  expected: { formula: '=PROPER(A2)' },
  rules: { requireFunctions: ['PROPER'], perturb: [{ set: { A3: 'MARIE-CLAIRE DUPUIS' } }] },
  hints: ['Une seule fonction suffit, même pour « jean-paul ».'],
  solution: {
    explanation: '{f:=PROPER(A2)} : « jean-paul ROUX » devient « Jean-Paul Roux ».',
    apply: [{ set: Object.fromEntries(R.map((r) => [`B${r}`, `=PROPER(A${r})`])) }],
  },
};

export const apostrophe: Exercise = {
  type: 'quiz',
  id: 'apostrophe',
  title: 'NOMPROPRE et l’apostrophe',
  question: 'Que renvoie {f:=PROPER("l\'atelier d\'art")} ?',
  choices: [
    {
      id: 'a',
      label: "« L'atelier d'art »",
      feedback: '{fn:PROPER} met une majuscule au début de chaque mot.',
    },
    { id: 'b', label: "« L'Atelier D'Art »" },
    { id: 'c', label: "« L'Atelier d'Art »", feedback: '{fn:PROPER} ne connaît pas les règles du français.' },
  ],
  correct: ['b'],
  hints: ['Une lettre qui suit un caractère qui n’est pas une lettre prend une majuscule.'],
  solution: {
    explanation:
      "Après l’apostrophe, la lettre suivante prend une majuscule, comme après une espace : « L'Atelier D'Art ». Il faut corriger à la main.",
  },
};

export const comparaison: Exercise = {
  type: 'quiz',
  id: 'comparaison',
  title: 'Faut-il harmoniser pour comparer ?',
  question: '{cell:A1} contient « Paris » et {cell:B1} « PARIS ». Que renvoie {f:=A1=B1} ?',
  choices: [
    { id: 'a', label: '{bool:true}' },
    { id: 'b', label: '{bool:false}', feedback: 'L’opérateur = ignore la casse.' },
    { id: 'c', label: '{err:VALUE}', feedback: 'Comparer deux textes ne donne pas d’erreur.' },
  ],
  correct: ['a'],
  hints: ['L’opérateur = tient-il compte des majuscules ?'],
  solution: {
    explanation:
      'Le signe = ignore la casse : {bool:true}. {fn:UPPER} sert surtout à l’affichage, ou avec les fonctions qui respectent la casse comme {fn:FIND} et {fn:SUBSTITUTE}.',
  },
};

export const emailsMinuscules: Exercise = {
  type: 'challenge',
  id: 'emails-minuscules',
  title: 'Cas réel : des adresses propres',
  context:
    'Les noms et prénoms ont été saisis avec des majuscules. Les adresses doivent être en minuscules : prénom.nom@exemple.fr.',
  sheet: {
    rows: 8,
    cols: 3,
    cells: {
      A1: h('Nom'),
      B1: h('Prénom'),
      C1: h('E-mail'),
      ...Object.fromEntries(
        [
          ['MARTIN', 'Léa'],
          ['Petit', 'HUGO'],
          ['roux', 'Inès'],
          ['MOREL', 'paul'],
          ['Blanc', 'Sarah'],
        ].flatMap(([n, p], i) => [
          [`A${i + 2}`, n],
          [`B${i + 2}`, p],
        ]),
      ),
    },
    columnWidths: { C: 200 },
    locked: ['A1:C1', 'A2:B6'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:C2:C6}, avec {fn:LOWER}, construis l’adresse en minuscules (« léa.martin@exemple.fr »).',
      target: 'C2:C6',
      expected: { formula: '=LOWER(B2&"."&A2&"@exemple.fr")' },
      rules: { requireFunctions: ['LOWER'], perturb: [{ set: { A3: 'DURAND' } }] },
      hints: ['Assemble avec &, puis passe le tout en minuscules.', '{f:=LOWER(B2&"."&A2&"@exemple.fr")}'],
    },
  ],
  hints: ['{fn:LOWER} peut s’appliquer au texte assemblé en une fois.'],
  solution: {
    explanation:
      '{f:=LOWER(B2&"."&A2&"@exemple.fr")} donne « léa.martin@exemple.fr ». Les accents restent : une vraie adresse les remplacerait.',
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, `=LOWER(B${r}&"."&A${r}&"@exemple.fr")`])) }],
  },
};
