import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6];
const d = (iso: string): CellSpec => ({ v: iso, format: 'date' });

const EMBAUCHES = ['2019-09-02', '2024-03-16', '2011-01-10', '2025-06-20', '2016-03-15'];

const salaries = (extra: string) => ({
  rows: 8,
  cols: 6,
  cells: {
    A1: h('Salarié'),
    B1: h('Embauche'),
    C1: h(extra),
    E1: h('Au'),
    F1: d('2026-03-15'),
    ...Object.fromEntries(
      R.flatMap((r, i) => [
        [`A${r}`, ['Léa', 'Hugo', 'Inès', 'Paul', 'Sarah'][i]!],
        [`B${r}`, d(EMBAUCHES[i]!)],
      ]),
    ),
  },
  columnWidths: { B: 110, C: 110, F: 110 },
  locked: ['A1:C1', 'A2:B6', 'E1:F1'],
});

const ANC = (r: number) => `=DATEDIF(B${r},$F$1,"Y")`;

export const anciennete: Exercise = {
  type: 'formula',
  id: 'anciennete',
  title: 'L’ancienneté en années',
  instructions:
    'En {cell:C2}, avec {fn:DATEDIF}, calcule l’ancienneté en années complètes à la date de {cell:F1}, puis recopie jusqu’en {cell:C6}.',
  sheet: salaries('Ancienneté'),
  target: 'C2:C6',
  expected: { formula: ANC(2) },
  rules: { requireFunctions: ['DATEDIF'], perturb: [{ set: { F1: d('2027-01-05') } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=DATEDIF(B2,$F$1,"M")',
      message: 'L’unité "M" compte tous les mois ; pour des années complètes, l’unité est "Y".',
    },
  ],
  hints: [
    'La date de début vient en premier, sinon le résultat est {err:NUM}. L’unité des années complètes est "Y".',
    '{f:=DATEDIF(B2,$F$1,"Y")}',
  ],
  solution: {
    explanation: `{f:${ANC(2)}} : Léa a 6 ans d’ancienneté ; Sarah, embauchée le 15 mars 2016, en a 10 tout juste.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, ANC(r)])) }],
  },
};

const YM = (r: number) => `=DATEDIF(B${r},$F$1,"YM")`;

export const moisRestants: Exercise = {
  type: 'formula',
  id: 'mois-restants',
  title: 'Les mois en plus',
  instructions:
    'En {cell:C2}, avec {fn:DATEDIF}, calcule le nombre de mois complets en plus des années complètes (« 6 ans et 6 mois » donne 6). Recopie jusqu’en {cell:C6}.',
  sheet: salaries('Mois en plus'),
  target: 'C2:C6',
  expected: { formula: YM(2) },
  rules: { requireFunctions: ['DATEDIF'], perturb: [{ set: { F1: d('2026-11-30') } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=DATEDIF(B2,$F$1,"M")',
      message:
        'L’unité "M" compte tous les mois depuis l’embauche ; "YM" ne garde que ceux en plus des années complètes.',
    },
  ],
  hints: ['L’unité "M" donne tous les mois ; l’unité "YM" seulement ceux en plus des années.'],
  solution: {
    explanation: `{f:${YM(2)}} : Léa a 6 ans et 6 mois d’ancienneté, donc 6.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, YM(r)])) }],
  },
};

export const debutApresFin: Exercise = {
  type: 'quiz',
  id: 'debut-apres-fin',
  title: 'Dates inversées',
  question:
    '{cell:A1} contient le {date:2026-05-04} et {cell:B1} le {date:2026-02-15}. Que renvoie {f:=DATEDIF(A1,B1,"D")} ?',
  choices: [
    { id: 'a', label: '{num:-78}', feedback: '{fn:DATEDIF} ne renvoie pas d’écart négatif.' },
    { id: 'b', label: '{num:78}', feedback: '{fn:DATEDIF} ne remet pas les dates dans l’ordre.' },
    { id: 'c', label: '{err:NUM}' },
  ],
  correct: ['c'],
  hints: ['Laquelle des deux dates est la plus ancienne ?'],
  solution: { explanation: 'La date de début est après la date de fin : {err:NUM}.' },
};

const PROJ = (r: number) => `=NETWORKDAYS(B${r},C${r},$F$2:$F$4)`;

export const dureeProjets: Exercise = {
  type: 'formula',
  id: 'duree-projets',
  title: 'La durée des missions',
  instructions:
    'En {cell:D2}, avec {fn:NETWORKDAYS}, compte les jours ouvrés de chaque mission, en retirant les jours fériés de {cell:F2:F4}. Recopie jusqu’en {cell:D6}.',
  sheet: {
    rows: 8,
    cols: 6,
    cells: {
      A1: h('Mission'),
      B1: h('Début'),
      C1: h('Fin'),
      D1: h('Jours ouvrés'),
      F1: h('Fériés'),
      F2: d('2026-04-06'),
      F3: d('2026-05-01'),
      F4: d('2026-05-08'),
      ...Object.fromEntries(
        [
          ['M-1', '2026-03-02', '2026-03-13'],
          ['M-2', '2026-03-30', '2026-04-10'],
          ['M-3', '2026-04-27', '2026-05-08'],
          ['M-4', '2026-05-11', '2026-05-11'],
          ['M-5', '2026-03-16', '2026-04-03'],
        ].flatMap(([m, debut, fin], i) => [
          [`A${i + 2}`, m],
          [`B${i + 2}`, d(debut!)],
          [`C${i + 2}`, d(fin!)],
        ]),
      ),
    },
    columnWidths: { B: 110, C: 110, D: 110, F: 110 },
    locked: ['A1:D1', 'A2:C6', 'F1:F4'],
  },
  target: 'D2:D6',
  expected: { formula: PROJ(2) },
  rules: { requireFunctions: ['NETWORKDAYS'], perturb: [{ set: { F3: d('2026-03-04') } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=NETWORKDAYS(B2,C2)',
      message: 'Les jours fériés ne sont pas retirés : ajoute la plage {f:$F$2:$F$4} en 3e argument.',
    },
  ],
  hints: [
    'Le 3e argument est la plage des fériés, fixe : {f:$F$2:$F$4}.',
    '{f:=NETWORKDAYS(B2,C2,$F$2:$F$4)}',
  ],
  solution: {
    explanation: `{f:${PROJ(2)}} : M-1 dure 10 jours ; M-2 en dure 9 à cause du lundi de Pâques ; M-4 dure 1 jour, bornes incluses.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`D${r}`, PROJ(r)])) }],
  },
};

export const bornesIncluses: Exercise = {
  type: 'quiz',
  id: 'bornes-incluses',
  title: 'Les bornes',
  question:
    'Que renvoie {f:=NETWORKDAYS(DATE(2026,3,2),DATE(2026,3,6))}, du lundi au vendredi de la même semaine ?',
  choices: [
    { id: 'a', label: '{num:4}', feedback: 'Les deux bornes sont comptées.' },
    { id: 'b', label: '{num:5}' },
    { id: 'c', label: '{num:7}', feedback: 'Seuls les jours du lundi au vendredi comptent.' },
  ],
  correct: ['b'],
  hints: ['Le lundi et le vendredi comptent-ils ?'],
  solution: { explanation: 'Lundi, mardi, mercredi, jeudi, vendredi : 5 jours, bornes incluses.' },
};

const MAG = (r: number) => `=NETWORKDAYS.INTL(B${r},C${r},11,$F$2:$F$3)`;

export const magasin: Exercise = {
  type: 'challenge',
  id: 'magasin',
  title: 'Cas réel : les jours d’ouverture',
  context:
    'Un magasin ouvre du lundi au samedi, sauf les jours fériés de {cell:F2:F3}. On prépare le planning des soldes.',
  sheet: {
    rows: 7,
    cols: 6,
    cells: {
      A1: h('Période'),
      B1: h('Début'),
      C1: h('Fin'),
      D1: h('Jours d’ouverture'),
      F1: h('Fériés'),
      F2: d('2026-07-14'),
      F3: d('2026-08-15'),
      A2: 'Juillet',
      B2: d('2026-07-01'),
      C2: d('2026-07-31'),
      A3: 'Août',
      B3: d('2026-08-01'),
      C3: d('2026-08-31'),
      A4: 'Été',
      B4: d('2026-07-01'),
      C4: d('2026-08-31'),
    },
    columnWidths: { B: 110, C: 110, D: 140, F: 110 },
    locked: ['A1:D1', 'A2:C4', 'F1:F3'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:D2:D4}, avec {fn:NETWORKDAYS.INTL}, compte les jours d’ouverture de chaque période (repos le dimanche seul, code 11), sans les fériés.',
      target: 'D2:D4',
      expected: { formula: '=NETWORKDAYS.INTL(B2,C2,11,$F$2:$F$3)' },
      rules: { requireFunctions: ['NETWORKDAYS.INTL'], perturb: [{ set: { F2: d('2026-07-13') } }] },
      hints: [
        'Le code 11 fait du dimanche le seul jour de repos.',
        '{f:=NETWORKDAYS.INTL(B2,C2,11,$F$2:$F$3)}',
      ],
    },
    {
      kind: 'answer',
      question: 'Combien de jours le magasin ouvre-t-il en juillet 2026 ?',
      answer: 26,
      hints: ['Juillet 2026 compte 4 dimanches, et le 14 juillet est un mardi.'],
    },
  ],
  hints: ['{fn:NETWORKDAYS} suppose un repos le samedi et le dimanche : il faut la version .INTL.'],
  solution: {
    explanation: `{f:${MAG(2)}} : 31 jours en juillet, moins 4 dimanches et le 14 juillet, soit 26 jours. Le 15 août 2026 est un samedi : il est retiré.`,
    apply: [{ set: Object.fromEntries([2, 3, 4].map((r) => [`D${r}`, MAG(r)])) }],
  },
};
