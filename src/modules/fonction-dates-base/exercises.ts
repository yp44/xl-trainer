import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6];
const d = (iso: string): CellSpec => ({ v: iso, format: 'date' });

export const assembler: Exercise = {
  type: 'formula',
  id: 'assembler',
  title: 'Assembler une date',
  instructions:
    'Un export a séparé le jour, le mois et l’année. En {cell:D2}, avec {fn:DATE}, reconstitue la date, puis recopie jusqu’en {cell:D6}.',
  sheet: {
    rows: 8,
    cols: 4,
    cells: {
      A1: h('Jour'),
      B1: h('Mois'),
      C1: h('Année'),
      D1: h('Date'),
      ...Object.fromEntries(
        [
          [14, 7, 2026],
          [3, 11, 2025],
          [29, 2, 2028],
          [1, 1, 2027],
          [25, 12, 2026],
        ].flatMap(([j, m, a], i) => [
          [`A${i + 2}`, j],
          [`B${i + 2}`, m],
          [`C${i + 2}`, a],
        ]),
      ),
    },
    formats: { 'D2:D6': 'date' },
    columnWidths: { D: 110 },
    locked: ['A1:D1', 'A2:C6'],
  },
  target: 'D2:D6',
  expected: { formula: '=DATE(C2,B2,A2)' },
  rules: { requireFunctions: ['DATE'], perturb: [{ set: { A3: 12, B3: 4 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=DATE(C2,A2,B2)',
      message: 'L’ordre des arguments de {fn:DATE} est année, mois, jour : le mois vient avant le jour.',
    },
  ],
  hints: ['L’ordre est année, mois, jour.', '{f:=DATE(C2,B2,A2)}'],
  solution: {
    explanation: '{f:=DATE(C2,B2,A2)} : année, mois, jour, dans cet ordre.',
    apply: [
      {
        set: Object.fromEntries(
          R.map((r) => [`D${r}`, { v: `=DATE(C${r},B${r},A${r})`, format: 'date' as const }]),
        ),
      },
    ],
  },
};

export const joursEcoules: Exercise = {
  type: 'formula',
  id: 'jours-ecoules',
  title: 'Depuis combien de jours ?',
  instructions:
    'Nous sommes le 15 mars 2026. En {cell:C2}, avec {fn:TODAY}, calcule le nombre de jours écoulés depuis la commande, puis recopie jusqu’en {cell:C6}.',
  sheet: {
    rows: 8,
    cols: 3,
    today: '2026-03-15',
    cells: {
      A1: h('Commande'),
      B1: h('Date'),
      C1: h('Jours écoulés'),
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, `C-${81 + i}`],
          [`B${r}`, d(['2026-03-01', '2026-02-10', '2026-03-14', '2025-12-31', '2026-03-15'][i]!)],
        ]),
      ),
    },
    formats: { 'C2:C6': 'integer' },
    columnWidths: { B: 110, C: 110 },
    locked: ['A1:C1', 'A2:B6'],
  },
  target: 'C2:C6',
  expected: { formula: '=TODAY()-B2' },
  rules: { requireFunctions: ['TODAY'], perturb: [{ set: { B3: d('2026-01-15') } }] },
  hints: ['Une date est un nombre de jours : une soustraction suffit.', '{f:=TODAY()-B2}'],
  solution: {
    explanation: '{f:=TODAY()-B2} : 14 jours depuis le 1er mars, 74 depuis le 31 décembre.',
    apply: [
      {
        set: Object.fromEntries(R.map((r) => [`C${r}`, { v: `=TODAY()-B${r}`, format: 'integer' as const }])),
      },
    ],
  },
};

export const dateDeborde: Exercise = {
  type: 'quiz',
  id: 'date-deborde',
  title: 'Un 14e mois',
  question: 'Que renvoie {f:=DATE(2026,14,1)} ?',
  choices: [
    {
      id: 'a',
      label: '{err:NUM}',
      feedback: 'Excel accepte un mois supérieur à 12 et le reporte sur l’année suivante.',
    },
    { id: 'b', label: 'Le {date:2027-02-01}' },
    { id: 'c', label: 'Le {date:2026-12-01}', feedback: 'Le mois n’est pas ramené à 12 : il déborde.' },
  ],
  correct: ['b'],
  hints: ['Le 14e mois de 2026, c’est le 2e mois de 2027.'],
  solution: { explanation: 'Le mois 14 déborde de 2 mois sur 2027 : le {date:2027-02-01}.' },
};

const WE = (r: number) => `=IF(WEEKDAY(A${r},2)>5,"Week-end","Semaine")`;

export const weekEnd: Exercise = {
  type: 'formula',
  id: 'week-end',
  title: 'Semaine ou week-end ?',
  instructions:
    'En {cell:B2}, avec {fn:WEEKDAY}, affiche « Week-end » si la date tombe un samedi ou un dimanche, sinon « Semaine ». Recopie jusqu’en {cell:B6}.',
  sheet: {
    rows: 8,
    cols: 2,
    cells: {
      A1: h('Date'),
      B1: h('Type de jour'),
      ...Object.fromEntries(
        R.map((r, i) => [
          `A${r}`,
          d(['2026-03-13', '2026-03-14', '2026-03-15', '2026-03-16', '2026-03-18'][i]!),
        ]),
      ),
    },
    columnWidths: { A: 110, B: 110 },
    locked: ['A1:B1', 'A2:A6'],
  },
  target: 'B2:B6',
  expected: { formula: WE(2) },
  rules: { requireFunctions: ['WEEKDAY'], perturb: [{ set: { A6: d('2026-03-21') } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=IF(WEEKDAY(A2)>5,"Week-end","Semaine")',
      message:
        'Sans 2e argument, la semaine commence le dimanche (1) : vendredi vaut 6 et dimanche 1. Avec le type 2, lundi vaut 1 et samedi 6.',
    },
  ],
  hints: [
    'Avec {f:WEEKDAY(A2,2)}, samedi vaut 6 et dimanche 7.',
    '{f:=IF(WEEKDAY(A2,2)>5,"Week-end","Semaine")}',
  ],
  solution: {
    explanation: `{f:${WE(2)}} : le 14 et le 15 mars 2026 sont un samedi et un dimanche.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`B${r}`, WE(r)])) }],
  },
};

export const dimancheDefaut: Exercise = {
  type: 'quiz',
  id: 'dimanche-defaut',
  title: 'Le premier jour de la semaine',
  question: '{cell:A1} contient le dimanche {date:2026-03-15}. Que renvoie {f:=WEEKDAY(A1)} ?',
  choices: [
    {
      id: 'a',
      label: '{num:7}',
      feedback: 'C’est le résultat avec le type 2, où la semaine commence le lundi.',
    },
    { id: 'b', label: '{num:1}' },
    {
      id: 'c',
      label: '{num:0}',
      feedback:
        'Aucun type ne donne 0 pour dimanche : le type 3 commence à 0 le lundi et donne 6 pour dimanche.',
    },
  ],
  correct: ['b'],
  hints: ['Sans 2e argument, quel jour vaut 1 ?'],
  solution: { explanation: 'Par défaut, la semaine commence le dimanche : dimanche vaut 1.' },
};

const ECH = (r: number) => `=DATE(YEAR(B${r}),MONTH(B${r})+2,0)`;

export const echeances: Exercise = {
  type: 'challenge',
  id: 'echeances',
  title: 'Cas réel : fin du mois suivant',
  context: 'Les factures sont payables à la fin du mois qui suit leur date.',
  sheet: {
    rows: 8,
    cols: 3,
    cells: {
      A1: h('Facture'),
      B1: h('Date'),
      C1: h('Échéance'),
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, `F-${101 + i}`],
          [`B${r}`, d(['2026-01-10', '2026-01-31', '2026-11-15', '2026-12-15', '2026-06-01'][i]!)],
        ]),
      ),
    },
    formats: { 'C2:C6': 'date' },
    columnWidths: { B: 110, C: 110 },
    locked: ['A1:C1', 'A2:B6'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:C2:C6}, avec {fn:DATE}, {fn:YEAR} et {fn:MONTH}, calcule l’échéance : le dernier jour du mois qui suit la date de facture.',
      target: 'C2:C6',
      expected: { formula: '=DATE(YEAR(B2),MONTH(B2)+2,0)' },
      rules: { requireFunctions: ['DATE', 'YEAR', 'MONTH'], perturb: [{ set: { B3: d('2026-02-28') } }] },
      diagnostics: [
        {
          kind: 'ifFormulaEquivalentTo',
          formula: '=DATE(YEAR(B2),MONTH(B2)+1,0)',
          message: 'C’est la fin du mois de la facture. Il faut la fin du mois suivant : un mois de plus.',
        },
      ],
      hints: [
        'Le jour 0 d’un mois est le dernier jour du mois précédent.',
        'Le dernier jour du mois suivant, c’est le jour 0 du mois d’après : {f:=DATE(YEAR(B2),MONTH(B2)+2,0)}.',
      ],
    },
    {
      kind: 'answer',
      question: 'En quelle année tombe l’échéance de la facture F-104 ?',
      answer: 2027,
      hints: ['Le mois qui suit décembre 2026 est janvier 2027.'],
    },
  ],
  hints: ['{fn:DATE} reporte les mois qui débordent sur l’année suivante.'],
  solution: {
    explanation: `{f:${ECH(2)}} : la facture du {date:2026-12-15} est payable le {date:2027-01-31}.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, { v: ECH(r), format: 'date' as const }])) }],
  },
};
