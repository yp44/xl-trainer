import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6];
const d = (iso: string): CellSpec => ({ v: iso, format: 'date' });

const RENOUV = (r: number) => `=EDATE(B${r},C${r})`;

export const renouvellement: Exercise = {
  type: 'formula',
  id: 'renouvellement',
  title: 'La date de renouvellement',
  instructions:
    'Chaque contrat dure le nombre de mois de la colonne C. En {cell:D2}, avec {fn:EDATE}, calcule la date de renouvellement, puis recopie jusqu’en {cell:D6}.',
  sheet: {
    rows: 8,
    cols: 4,
    cells: {
      A1: h('Contrat'),
      B1: h('Début'),
      C1: h('Durée (mois)'),
      D1: h('Renouvellement'),
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, `CT-${11 + i}`],
          [`B${r}`, d(['2026-01-15', '2026-03-01', '2025-08-31', '2026-02-10', '2026-06-30'][i]!)],
          [`C${r}`, [12, 6, 6, 24, 3][i]!],
        ]),
      ),
    },
    formats: { 'D2:D6': 'date' },
    columnWidths: { B: 110, C: 110, D: 130 },
    locked: ['A1:D1', 'A2:C6'],
  },
  target: 'D2:D6',
  expected: { formula: RENOUV(2) },
  rules: { requireFunctions: ['EDATE'], perturb: [{ set: { C3: 9 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=B2+C2*30',
      message: 'Les mois n’ont pas tous 30 jours : {fn:EDATE} avance du bon nombre de mois.',
    },
  ],
  hints: ['{fn:EDATE} prend la date de départ puis le nombre de mois.', '{f:=EDATE(B2,C2)}'],
  solution: {
    explanation: `{f:${RENOUV(2)}} : le contrat du {date:2025-08-31} sur 6 mois se renouvelle le {date:2026-02-28}.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`D${r}`, { v: RENOUV(r), format: 'date' as const }])) }],
  },
};

export const finFevrier: Exercise = {
  type: 'quiz',
  id: 'fin-fevrier',
  title: 'Un 31 qui n’existe pas',
  question: 'Que renvoie {f:=EDATE(DATE(2026,1,31),1)} ?',
  choices: [
    { id: 'a', label: 'Le {date:2026-03-03}', feedback: '{fn:EDATE} ne déborde pas sur le mois suivant.' },
    { id: 'b', label: 'Le {date:2026-02-28}' },
    { id: 'c', label: '{err:NUM}', feedback: '{fn:EDATE} ramène le jour à la fin du mois, sans erreur.' },
  ],
  correct: ['b'],
  hints: ['Février 2026 a 28 jours.'],
  solution: {
    explanation:
      'Le 31 février n’existe pas : {fn:EDATE} renvoie le dernier jour de février, le {date:2026-02-28}.',
  },
};

const FIN = (r: number) => `=EOMONTH(B${r},0)`;

export const finDuMois: Exercise = {
  type: 'formula',
  id: 'fin-du-mois',
  title: 'La clôture du mois',
  instructions:
    'Chaque dépense est rattachée à la clôture du mois où elle a lieu. En {cell:C2}, avec {fn:EOMONTH}, calcule le dernier jour du mois de la dépense, puis recopie jusqu’en {cell:C6}.',
  sheet: {
    rows: 8,
    cols: 3,
    cells: {
      A1: h('Dépense'),
      B1: h('Date'),
      C1: h('Clôture'),
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, `D-${21 + i}`],
          [`B${r}`, d(['2026-02-03', '2026-02-28', '2026-04-15', '2028-02-10', '2026-12-31'][i]!)],
        ]),
      ),
    },
    formats: { 'C2:C6': 'date' },
    columnWidths: { B: 110, C: 110 },
    locked: ['A1:C1', 'A2:B6'],
  },
  target: 'C2:C6',
  expected: { formula: FIN(2) },
  rules: { requireFunctions: ['EOMONTH'], perturb: [{ set: { B3: d('2026-06-02') } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=EOMONTH(B2,1)',
      message: 'Avec 1, c’est la fin du mois suivant. Pour le mois de la date, le 2e argument vaut 0.',
    },
  ],
  hints: ['Le 2e argument compte les mois à ajouter : 0 pour le mois de la date.'],
  solution: {
    explanation: `{f:${FIN(2)}} : février 2026 se clôt le {date:2026-02-28}, février 2028 le {date:2028-02-29}.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, { v: FIN(r), format: 'date' as const }])) }],
  },
};

export const nombreAffiche: Exercise = {
  type: 'quiz',
  id: 'nombre-affiche',
  title: 'Un nombre au lieu d’une date',
  question:
    'Tu tapes {f:=EOMONTH(A2,0)} dans une cellule au format Standard et elle affiche 46081. Que se passe-t-il ?',
  choices: [
    {
      id: 'a',
      label: 'La formule est fausse',
      feedback: 'Le résultat est juste : c’est seulement son affichage.',
    },
    { id: 'b', label: 'C’est le numéro de série de la date : il faut appliquer un format de date' },
    {
      id: 'c',
      label: 'Il faut entourer la formule de {fn:DATE}',
      feedback: 'Le résultat est déjà une date ; seul le format manque.',
    },
  ],
  correct: ['b'],
  hints: ['Comment Excel stocke-t-il une date ?'],
  solution: {
    explanation:
      'Une date est un nombre de jours. 46081 correspond au {date:2026-02-28} : un format de date suffit pour l’afficher ainsi.',
  },
};

const LIVR = (r: number) => `=WORKDAY(B${r},C${r},$F$2:$F$3)`;

export const livraisons: Exercise = {
  type: 'challenge',
  id: 'livraisons',
  title: 'Cas réel : les dates de livraison',
  context:
    'Un fournisseur livre en un nombre de jours ouvrés après la commande, sans travailler le week-end ni les jours fériés de {cell:F2:F3}.',
  sheet: {
    rows: 8,
    cols: 6,
    cells: {
      A1: h('Commande'),
      B1: h('Date'),
      C1: h('Délai (j. ouvrés)'),
      D1: h('Livraison'),
      F1: h('Fériés'),
      F2: d('2026-05-01'),
      F3: d('2026-05-08'),
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, `C-${301 + i}`],
          [`B${r}`, d(['2026-04-27', '2026-04-30', '2026-05-06', '2026-05-15', '2026-04-24'][i]!)],
          [`C${r}`, [3, 1, 2, 5, 10][i]!],
        ]),
      ),
    },
    formats: { 'D2:D6': 'date' },
    columnWidths: { B: 110, C: 130, D: 110, F: 110 },
    locked: ['A1:D1', 'A2:C6', 'F1:F3'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:D2:D6}, avec {fn:WORKDAY}, calcule la date de livraison de chaque commande.',
      target: 'D2:D6',
      expected: { formula: LIVR(2) },
      rules: { requireFunctions: ['WORKDAY'], perturb: [{ set: { F3: d('2026-04-29') } }] },
      hints: [
        'Le 3e argument est la plage des fériés, fixe : {f:$F$2:$F$3}.',
        '{f:=WORKDAY(B2,C2,$F$2:$F$3)}',
      ],
    },
    {
      kind: 'answer',
      question:
        'La commande C-302, passée le {date:2026-04-30} avec {num:1} jour ouvré de délai : quel jour de mai est-elle livrée ?',
      answer: 4,
      hints: ['Le {date:2026-05-01} est férié, puis vient le week-end.'],
    },
  ],
  hints: ['{fn:WORKDAY} saute les samedis, les dimanches et les fériés donnés.'],
  solution: {
    explanation: `{f:${LIVR(2)}} : C-302 est livrée le lundi {date:2026-05-04}, car le {date:2026-05-01} est férié.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`D${r}`, { v: LIVR(r), format: 'date' as const }])) }],
  },
};
