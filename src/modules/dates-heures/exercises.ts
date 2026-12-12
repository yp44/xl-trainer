import type { Exercise } from '@sdk/exercises';
import type { CellSpec, NumberFormatSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const d = (iso: string): CellSpec => ({ v: iso, format: 'date' });
const t = (hm: string): CellSpec => ({ v: hm, format: 'time' });
const R = [2, 3, 4, 5, 6];
const TODAY = '2026-03-15';

function tableau(
  headers: string[],
  columns: CellSpec[][],
  formats: Record<string, NumberFormatSpec> = {},
  extra: Record<string, CellSpec> = {},
): SheetSpec {
  const L = 'ABCDEFGH';
  const cells: Record<string, CellSpec> = { ...extra };
  headers.forEach((x, j) => (cells[`${L[j]}1`] = h(x)));
  columns.forEach((col, j) => col.forEach((v, i) => (cells[`${L[j]}${i + 2}`] = v)));
  return {
    rows: 8,
    cols: Object.keys(extra).length ? 8 : Math.max(headers.length + 1, 4),
    cells,
    formats,
    today: TODAY,
    columnWidths: Object.fromEntries(headers.map((_, j) => [L[j]!, 110])),
    locked: [`A1:${L[headers.length - 1]}1`, `A2:${L[columns.length - 1]}6`],
  };
}

// Result cells are pre-formatted (integer, date…): Excel only changes the format of a General
// cell when a formula refers to dates, and the simulator does not reproduce that rule.
const formulas = (c: string, f: (r: number) => string, format?: NumberFormatSpec) =>
  Object.fromEntries(R.map((r) => [`${c}${r}`, format ? { v: f(r), format } : f(r)]));

export const celluleDate: Exercise = {
  type: 'quiz',
  id: 'cellule-date',
  title: 'Que contient une date ?',
  question: 'Une cellule au format Date courte affiche {date:2027-01-01}. Que contient-elle vraiment ?',
  choices: [
    {
      id: 'a',
      label: 'Le texte « {date:2027-01-01} »',
      feedback: 'Une date saisie correctement est un nombre, pas un texte.',
    },
    { id: 'b', label: 'Le nombre {num:46388}' },
    {
      id: 'c',
      label: 'Le nombre {num:20270101}',
      feedback: 'Excel compte les jours depuis 1900 : ce n’est pas l’année, le mois et le jour collés.',
    },
  ],
  correct: ['b'],
  hints: ['Le {date:2026-03-15} vaut {num:46096}.'],
  solution: {
    explanation:
      'Le 1er janvier 2027 porte le numéro de série {num:46388} : au format Standard, c’est ce que la cellule afficherait.',
  },
};

export const construireDate: Exercise = {
  type: 'formula',
  id: 'construire-date',
  title: 'Construire une date',
  instructions:
    'L’année, le mois et le jour de chaque rendez-vous sont dans trois colonnes. En {cell:D2}, construis la date, puis recopie jusqu’en {cell:D6}.',
  sheet: tableau(
    ['Année', 'Mois', 'Jour', 'Date'],
    [
      [2026, 2026, 2026, 2027, 2027],
      [4, 6, 11, 1, 2],
      [8, 30, 2, 15, 28],
    ],
    { 'D2:D6': 'date' },
  ),
  target: 'D2:D6',
  expected: { formula: '=DATE(A2,B2,C2)' },
  rules: { requireFunctions: ['DATE'], perturb: [{ set: { B3: 13 } }] },
  hints: ['{fn:DATE} prend l’année, le mois et le jour, dans cet ordre.'],
  solution: {
    explanation:
      '{f:=DATE(A2,B2,C2)} donne le {date:2026-04-08}. Avec un mois 13, {fn:DATE} passe à janvier de l’année suivante.',
    apply: [{ set: formulas('D', (r) => `=DATE(A${r},B${r},C${r})`, 'date') }],
  },
};

const COMMANDES = ['2026-01-12', '2026-02-03', '2026-02-27', '2026-03-09', '2026-04-21'];

export const moisCommande: Exercise = {
  type: 'formula',
  id: 'mois-commande',
  title: 'Le mois d’une commande',
  instructions:
    'En {cell:B2}, affiche le numéro du mois de la commande (1 à 12), puis recopie jusqu’en {cell:B6}.',
  sheet: tableau(['Commande', 'Mois'], [COMMANDES.map(d)], { 'B2:B6': 'integer' }),
  target: 'B2:B6',
  expected: { formula: '=MONTH(A2)' },
  rules: { requireFunctions: ['MONTH'] },
  hints: ['{fn:MONTH} extrait le mois d’une date.'],
  solution: {
    explanation:
      '{f:=MONTH(A2)} donne 1 pour le {date:2026-01-12}. {fn:YEAR} et {fn:DAY} fonctionnent de la même façon.',
    apply: [{ set: formulas('B', (r) => `=MONTH(A${r})`) }],
  },
};

const ECHEANCES = ['2026-03-20', '2026-04-01', '2026-03-15', '2026-06-30', '2026-03-10'];

export const joursRestants: Exercise = {
  type: 'formula',
  id: 'jours-restants',
  title: 'Jours avant l’échéance',
  instructions:
    'Nous sommes le {date:2026-03-15}. En {cell:C2}, calcule le nombre de jours qui restent avant l’échéance, avec la date du jour, puis recopie jusqu’en {cell:C6}.',
  sheet: tableau(
    ['Facture', 'Échéance', 'Jours restants'],
    [['F-101', 'F-102', 'F-103', 'F-104', 'F-105'], ECHEANCES.map(d)],
    { 'C2:C6': 'integer' },
  ),
  target: 'C2:C6',
  expected: { formula: '=B2-TODAY()' },
  rules: { requireFunctions: ['TODAY'] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=TODAY()-B2',
      message: 'Les signes sont inversés : c’est l’échéance moins la date du jour.',
    },
  ],
  hints: [
    '{fn:TODAY} donne la date du jour.',
    'La différence de deux dates est un nombre de jours : {f:=B2-TODAY()}.',
  ],
  solution: {
    explanation:
      '{f:=B2-TODAY()} : 5 jours avant le {date:2026-03-20}. Un nombre négatif signale une facture en retard.',
    apply: [{ set: formulas('C', (r) => `=B${r}-TODAY()`, 'integer') }],
  },
};

const NAISSANCES = ['1990-05-12', '1985-03-15', '2001-11-30', '1978-03-16', '1999-12-31'];

export const age: Exercise = {
  type: 'formula',
  id: 'age',
  title: 'L’âge en années',
  instructions:
    'Nous sommes le {date:2026-03-15}. En {cell:C2}, calcule l’âge de chaque personne en années complètes, puis recopie jusqu’en {cell:C6}.',
  sheet: tableau(['Nom', 'Naissance', 'Âge'], [['Léa', 'Hugo', 'Inès', 'Paul', 'Sarah'], NAISSANCES.map(d)], {
    'C2:C6': 'integer',
  }),
  target: 'C2:C6',
  expected: { formula: '=DATEDIF(B2,TODAY(),"Y")' },
  rules: { requireFunctions: ['TODAY'] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=(TODAY()-B2)/365',
      message:
        'Diviser par 365 donne des décimales et se trompe autour des anniversaires. Utilise {f:DATEDIF(B2,TODAY(),"Y")}.',
    },
  ],
  hints: [
    '{fn:DATEDIF} prend la date de début, la date de fin et l’unité.',
    'L’unité "Y" compte les années complètes.',
  ],
  solution: {
    explanation:
      '{f:=DATEDIF(B2,TODAY(),"Y")} : Hugo, né le 15 mars 1985, a 41 ans aujourd’hui ; Paul, né le 16 mars 1978, a encore 47 ans.',
    apply: [{ set: formulas('C', (r) => `=DATEDIF(B${r},TODAY(),"Y")`) }],
  },
};

const FERIES = ['2026-04-06', '2026-05-01', '2026-05-08', '2026-05-14'];

export const joursOuvres: Exercise = {
  type: 'formula',
  id: 'jours-ouvres',
  title: 'Jours ouvrés d’un projet',
  instructions:
    'En {cell:D2}, calcule le nombre de jours ouvrés de chaque phase, du début à la fin comprises, sans les jours fériés de {cell:G2:G5}. Recopie jusqu’en {cell:D6}.',
  sheet: tableau(
    ['Phase', 'Début', 'Fin', 'Jours ouvrés'],
    [
      ['Étude', 'Maquette', 'Développement', 'Tests', 'Lancement'],
      ['2026-03-02', '2026-03-23', '2026-04-01', '2026-04-27', '2026-05-11'].map(d),
      ['2026-03-20', '2026-03-31', '2026-04-24', '2026-05-08', '2026-05-15'].map(d),
    ],
    { 'D2:D6': 'integer' },
    { G1: h('Fériés'), ...Object.fromEntries(FERIES.map((f, i) => [`G${i + 2}`, d(f)])) },
  ),
  target: 'D2:D6',
  expected: { formula: '=NETWORKDAYS(B2,C2,$G$2:$G$5)' },
  rules: { requireFunctions: ['NETWORKDAYS'] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=NETWORKDAYS(B2,C2)',
      message:
        'Les week-ends sont retirés, mais pas les jours fériés : ajoute la plage G2:G5 en troisième argument.',
    },
  ],
  hints: [
    '{fn:NETWORKDAYS} prend le début, la fin, puis la liste des jours fériés.',
    'La liste des fériés ne doit pas bouger quand tu recopies : {f:$G$2:$G$5}.',
  ],
  solution: {
    explanation:
      '{f:=NETWORKDAYS(B2,C2,$G$2:$G$5)} : la phase Développement perd le lundi de Pâques, la phase Tests perd les 1er et 8 mai, le Lancement perd l’Ascension.',
    apply: [{ set: formulas('D', (r) => `=NETWORKDAYS(B${r},C${r},$G$2:$G$5)`) }],
  },
};

export const finDeMois: Exercise = {
  type: 'formula',
  id: 'fin-de-mois',
  title: 'Paiement en fin de mois',
  instructions:
    'Chaque facture se paie le dernier jour du mois de son émission. En {cell:B2}, calcule la date de paiement, puis recopie jusqu’en {cell:B6}.',
  sheet: tableau(['Émission', 'Paiement'], [COMMANDES.map(d)], { 'B2:B6': 'date' }),
  target: 'B2:B6',
  expected: { formula: '=EOMONTH(A2,0)' },
  rules: { requireFunctions: ['EOMONTH'], forbidHardcodedNumbers: { allow: [0] } },
  hints: [
    '{fn:EOMONTH} prend une date et un nombre de mois à ajouter.',
    'Pour le mois même, ce nombre vaut 0.',
  ],
  solution: {
    explanation:
      '{f:=EOMONTH(A2,0)} donne le {date:2026-01-31}, et le {date:2026-02-28} pour une facture de février.',
    apply: [{ set: formulas('B', (r) => `=EOMONTH(A${r},0)`, 'date') }],
  },
};

export const heuresTravaillees: Exercise = {
  type: 'formula',
  id: 'heures-travaillees',
  title: 'Des heures en nombre',
  instructions:
    'En {cell:D2}, calcule le nombre d’heures de chaque intervention sous forme de nombre ({num:1.5} pour une heure et demie), puis recopie jusqu’en {cell:D6}.',
  sheet: tableau(
    ['Jour', 'Début', 'Fin', 'Heures'],
    [
      ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
      ['08:30', '09:00', '13:15', '08:00', '14:00'].map(t),
      ['10:00', '12:30', '17:45', '12:15', '16:20'].map(t),
    ],
    { 'D2:D6': 'number' },
  ),
  target: 'D2:D6',
  expected: { formula: '=(C2-B2)*24' },
  rules: { forbidHardcodedNumbers: { allow: [24, 60] } },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=C2-B2',
      message:
        'C2-B2 est une fraction de jour : 1 h 30 vaut {num:0.0625}. Multiplie par 24 pour obtenir des heures.',
    },
  ],
  hints: [
    'La différence de deux heures est une fraction de jour.',
    'Un jour compte 24 heures : {f:=(C2-B2)*24}.',
  ],
  solution: {
    explanation: '{f:=(C2-B2)*24} : de 8:30 à 10:00, il y a {num:0.0625} jour, soit {num:1.5} heure.',
    apply: [{ set: formulas('D', (r) => `=(C${r}-B${r})*24`, 'number') }],
  },
};

const FERIES_CONGES = ['2026-07-14', '2026-08-15', '2026-11-11', '2026-12-25', '2027-01-01'];

export const conges: Exercise = {
  type: 'challenge',
  id: 'conges',
  title: 'Défi : le planning des congés',
  context:
    'Tu gères les congés de l’équipe. Chaque congé a une date de début et une date de fin, comprises. Les jours fériés sont en {cell:G2:G6}.',
  sheet: tableau(
    ['Salarié', 'Début', 'Fin', 'Jours', 'Jours ouvrés', 'Retour'],
    [
      ['Léa', 'Hugo', 'Inès', 'Paul', 'Sarah'],
      ['2026-07-06', '2026-08-10', '2026-11-09', '2026-07-20', '2026-12-21'].map(d),
      ['2026-07-17', '2026-08-21', '2026-11-13', '2026-07-24', '2026-12-31'].map(d),
    ],
    { 'D2:E6': 'integer', 'F2:F6': 'date' },
    { G1: h('Fériés'), ...Object.fromEntries(FERIES_CONGES.map((f, i) => [`G${i + 2}`, d(f)])) },
  ),
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:D2:D6}, calcule la durée de chaque congé en jours calendaires, début et fin compris.',
      target: 'D2:D6',
      expected: { formula: '=C2-B2+1' },
      hints: ['C2-B2 ne compte pas le premier jour : ajoute 1.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:E2:E6}, calcule le nombre de jours ouvrés de chaque congé, sans les fériés.',
      target: 'E2:E6',
      expected: { formula: '=NETWORKDAYS(B2,C2,$G$2:$G$6)' },
      rules: { requireFunctions: ['NETWORKDAYS'] },
      hints: ['{f:=NETWORKDAYS(B2,C2,$G$2:$G$6)}'],
    },
    {
      kind: 'formula',
      instructions:
        'En {cell:F2:F6}, calcule la date de retour : le premier jour ouvré après la fin du congé.',
      target: 'F2:F6',
      expected: { formula: '=WORKDAY(C2,1,$G$2:$G$6)' },
      // A congé ending the day before a public holiday.
      rules: { requireFunctions: ['WORKDAY'], perturb: [{ set: { C2: d('2026-07-13') } }] },
      hints: ['{fn:WORKDAY} avance d’un nombre de jours ouvrés, en sautant les week-ends et les fériés.'],
    },
    {
      kind: 'answer',
      question: 'Combien de jours ouvrés de congé l’équipe prend-elle au total ?',
      answer: 36,
      hints: ['Additionne la colonne E.'],
    },
  ],
  hints: ['Début et fin sont compris dans le congé.'],
  solution: {
    explanation:
      'Jours : {f:=C2-B2+1}. Jours ouvrés : {f:=NETWORKDAYS(B2,C2,$G$2:$G$6)}. Retour : {f:=WORKDAY(C2,1,$G$2:$G$6)}. Au total, 36 jours ouvrés.',
    apply: [
      {
        set: {
          ...formulas('D', (r) => `=C${r}-B${r}+1`),
          ...formulas('E', (r) => `=NETWORKDAYS(B${r},C${r},$G$2:$G$6)`),
          ...formulas('F', (r) => `=WORKDAY(C${r},1,$G$2:$G$6)`, 'date'),
        },
      },
    ],
  },
};
