import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

const SALARIES: [string, string, string][] = [
  ['Léa Martin', 'Ventes', 'M-07'],
  ['Hugo Petit', 'Achats', 'M-12'],
  ['Inès Roux', 'Ventes', 'M-31'],
  ['Paul Morel', 'RH', 'M-18'],
  ['Sarah Blanc', 'Achats', 'M-25'],
  ['Yanis Faure', 'RH', 'M-03'],
];

const NOM = (r: number) => `=XLOOKUP(E${r},$C$2:$C$7,$A$2:$A$7,"Inconnu")`;

export const nomParMatricule: Exercise = {
  type: 'formula',
  id: 'nom-par-matricule',
  title: 'Un nom à partir du matricule',
  instructions:
    'En {cell:F2}, avec {fn:XLOOKUP}, renvoie le nom du salarié dont le matricule est en {cell:E2}. Un matricule absent doit afficher « Inconnu ». Recopie jusqu’en {cell:F4}.',
  sheet: {
    rows: 9,
    cols: 6,
    cells: {
      A1: h('Nom'),
      B1: h('Service'),
      C1: h('Matricule'),
      E1: h('Matricule'),
      F1: h('Nom'),
      E2: 'M-31',
      E3: 'M-99',
      E4: 'M-03',
      ...Object.fromEntries(
        SALARIES.flatMap(([n, s, m], i) => [
          [`A${i + 2}`, n],
          [`B${i + 2}`, s],
          [`C${i + 2}`, m],
        ]),
      ),
    },
    columnWidths: { A: 110, F: 110 },
    locked: ['A1:C7', 'E1:F1', 'E2:E4'],
  },
  target: 'F2:F4',
  expected: { formula: NOM(2) },
  rules: {
    requireFunctions: ['XLOOKUP'],
    perturb: [{ set: { E3: 'M-07', E4: 'M-12' } }, { set: { E3: 'M-12', C2: 'M-99' } }],
  },
  hints: [
    'On cherche dans les matricules ({cell:C2:C7}) et on renvoie les noms ({cell:A2:A7}).',
    'Le 4e argument est la valeur si absent : "Inconnu".',
  ],
  solution: {
    explanation: `{f:${NOM(2)}} : la colonne renvoyée est à gauche, ce que {fn:VLOOKUP} ne sait pas faire.`,
    apply: [{ set: Object.fromEntries([2, 3, 4].map((r) => [`F${r}`, NOM(r)])) }],
  },
};

export const taillesDifferentes: Exercise = {
  type: 'quiz',
  id: 'tailles-differentes',
  title: 'Deux plages de tailles différentes',
  question: 'Que renvoie {f:=XLOOKUP(E2,C2:C7,A2:A6)} ?',
  choices: [
    { id: 'a', label: '{err:NA}', feedback: 'Ce n’est pas un problème de valeur absente.' },
    { id: 'b', label: '{err:VALUE}' },
    {
      id: 'c',
      label: 'Le bon nom, sauf pour la dernière ligne',
      feedback: 'Excel ne recherche pas avec des plages de tailles différentes.',
    },
  ],
  correct: ['b'],
  hints: ['Compte les lignes des deux plages.'],
  solution: { explanation: 'C2:C7 a 6 lignes et A2:A6 en a 5 : {err:VALUE}.' },
};

const TARIF = (r: number) => `=XLOOKUP(B${r},$E$2:$E$6,$F$2:$F$6,,-1)`;

export const tarifPoids: Exercise = {
  type: 'formula',
  id: 'tarif-poids',
  title: 'Un tarif selon le poids',
  instructions:
    'Le tarif dépend du poids : chaque ligne de {cell:E2:F6} vaut à partir du poids indiqué. En {cell:C2}, avec {fn:XLOOKUP}, renvoie le tarif du colis : le poids exact, sinon le seuil immédiatement inférieur. Recopie jusqu’en {cell:C7}.',
  sheet: {
    rows: 9,
    cols: 6,
    cells: {
      A1: h('Colis'),
      B1: h('Poids (kg)'),
      C1: h('Tarif'),
      E1: h('À partir de'),
      F1: h('Tarif'),
      ...Object.fromEntries(
        [
          [0, 4.9],
          [1, 6.5],
          [5, 9.9],
          [10, 14.5],
          [20, 22],
        ].flatMap(([p, t], i) => [
          [`E${i + 2}`, p],
          [`F${i + 2}`, { v: t, format: 'currency' as const }],
        ]),
      ),
      ...Object.fromEntries(
        [2, 3, 4, 5, 6, 7].flatMap((r, i) => [
          [`A${r}`, `C-${61 + i}`],
          [`B${r}`, [0.8, 5, 12.3, 3.2, 18, 9.99][i]!],
        ]),
      ),
    },
    formats: { 'C2:C7': 'currency' },
    columnWidths: { B: 90, E: 100 },
    locked: ['A1:C1', 'A2:B7', 'E1:F6'],
  },
  target: 'C2:C7',
  expected: { formula: TARIF(2) },
  rules: { requireFunctions: ['XLOOKUP'], perturb: [{ set: { B3: 10, F4: 11 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=XLOOKUP(B2,$E$2:$E$6,$F$2:$F$6,,1)',
      message:
        'Le mode 1 prend le seuil supérieur. Ici, le colis paie le tarif du seuil inférieur : mode -1.',
    },
  ],
  hints: [
    'Laisse vide le 4e argument (si_non_trouvé) et mets le mode en 5e argument.',
    'Le mode_correspondance -1 prend la valeur exacte, sinon la valeur immédiatement inférieure : {f:=XLOOKUP(B2,$E$2:$E$6,$F$2:$F$6,,-1)}.',
  ],
  solution: {
    explanation: `{f:${TARIF(2)}} : {num:5} kg tout juste paie le tarif « à partir de 5 », {num:9.99} kg aussi.`,
    apply: [
      {
        set: Object.fromEntries(
          [2, 3, 4, 5, 6, 7].map((r) => [`C${r}`, { v: TARIF(r), format: 'currency' as const }]),
        ),
      },
    ],
  },
};

export const modeSuperieur: Exercise = {
  type: 'quiz',
  id: 'mode-superieur',
  title: 'Le mode 1',
  question: '{cell:A1:A3} contient 10, 20 et 30. Que renvoie {f:=XLOOKUP(25,A1:A3,A1:A3,,1)} ?',
  choices: [
    { id: 'a', label: '{num:20}', feedback: 'C’est le mode -1 qui prend la valeur inférieure.' },
    { id: 'b', label: '{num:30}' },
    { id: 'c', label: '{err:NA}', feedback: 'Avec le mode 1, une valeur supérieure suffit.' },
  ],
  correct: ['b'],
  hints: ['25 n’existe pas : le mode 1 prend la valeur immédiatement supérieure.'],
  solution: { explanation: '25 est absent ; le mode 1 prend la valeur immédiatement supérieure : 30.' },
};

const COMMANDES: [string, string, number][] = [
  ['2026-03-02', 'Brico+', 420],
  ['2026-03-05', 'Café Sol', 95],
  ['2026-03-09', 'Brico+', 1210],
  ['2026-03-12', 'Dupont SA', 300],
  ['2026-03-18', 'Café Sol', 160],
  ['2026-03-23', 'Brico+', 640],
  ['2026-03-27', 'Dupont SA', 75],
];

export const derniereCommande: Exercise = {
  type: 'challenge',
  id: 'derniere-commande',
  title: 'Cas réel : la dernière commande',
  context:
    'Le journal {cell:A1:C8} liste les commandes par date croissante. Un client peut commander plusieurs fois.',
  sheet: {
    rows: 10,
    cols: 7,
    cells: {
      A1: h('Date'),
      B1: h('Client'),
      C1: h('Montant'),
      E1: h('Client'),
      F1: h('Dernier montant'),
      E2: 'Brico+',
      E3: 'Café Sol',
      E4: 'Dupont SA',
      ...Object.fromEntries(
        COMMANDES.flatMap(([d, c, m], i) => [
          [`A${i + 2}`, { v: d, format: 'date' as const }],
          [`B${i + 2}`, c],
          [`C${i + 2}`, { v: m, format: 'currency' as const }],
        ]),
      ),
    },
    formats: { 'F2:F4': 'currency' },
    columnWidths: { A: 100, F: 130 },
    locked: ['A1:C8', 'E1:F1', 'E2:E4'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:F2:F4}, avec {fn:XLOOKUP}, renvoie le montant de la dernière commande de chaque client, en cherchant du bas vers le haut.',
      target: 'F2:F4',
      expected: { formula: '=XLOOKUP(E2,$B$2:$B$8,$C$2:$C$8,,0,-1)' },
      rules: {
        requireFunctions: ['XLOOKUP'],
        perturb: [{ set: { B8: 'Brico+', C7: 50 } }, { set: { B2: 'Zoé Déco', E3: 'Zoé Déco' } }],
      },
      hints: [
        'Le 6e argument -1 cherche du bas vers le haut ; laisse le 4e vide, et le 5e vide ou à {num:0}.',
      ],
    },
    {
      kind: 'answer',
      question: 'Quel est le montant de la dernière commande de Brico+, en euros ?',
      answer: 640,
      hints: ['La dernière ligne de Brico+ est celle du 23 mars.'],
    },
  ],
  hints: ['Sans 6e argument, {fn:XLOOKUP} renvoie la première commande trouvée.'],
  solution: {
    explanation:
      '{f:=XLOOKUP(E2,$B$2:$B$8,$C$2:$C$8,,0,-1)} : Brico+ {num:640} €, Café Sol {num:160} €, Dupont SA {num:75} €.',
    apply: [
      {
        set: Object.fromEntries(
          [2, 3, 4].map((r) => [
            `F${r}`,
            { v: `=XLOOKUP(E${r},$B$2:$B$8,$C$2:$C$8,,0,-1)`, format: 'currency' as const },
          ]),
        ),
      },
    ],
  },
};
