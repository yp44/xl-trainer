import type { Exercise } from '@sdk/exercises';
import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const NOMS = ['Alice', 'Bilal', 'Chloé', 'David', 'Emma', 'Farid', 'Inès', 'Hugo'];
const TEMPS = [12.4, 11.8, 13.1, 11.8, 12.9, 14.2, 11.5, 12.0];

function course(extra: Record<string, CellSpec> = {}, rows = 12): SheetSpec {
  return {
    rows,
    cols: 6,
    cells: {
      A1: h('Coureur'),
      B1: h('Temps (s)'),
      ...Object.fromEntries(
        NOMS.flatMap((n, i) => [
          [`A${i + 2}`, n],
          [`B${i + 2}`, TEMPS[i]!],
        ]),
      ),
      ...extra,
    },
    columnWidths: { B: 90, D: 110 },
    locked: ['A1:B9'],
  };
}

export const meilleurTemps: Exercise = {
  type: 'formula',
  id: 'meilleur-temps',
  title: 'Le meilleur temps',
  instructions: 'Au 100 mètres, le meilleur temps est le plus petit. En {cell:E1}, affiche-le.',
  sheet: course({ D1: h('Meilleur temps') }),
  target: 'E1',
  expected: { formula: '=MIN(B2:B9)' },
  rules: { forbidHardcodedNumbers: { allow: [1] }, perturb: [{ set: { B3: 10.9 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=MAX(B2:B9)',
      message: 'Le meilleur temps est le plus court : c’est le minimum.',
    },
  ],
  hints: ['Le plus petit nombre d’une plage : {fn:MIN}.'],
  solution: {
    explanation: '{f:=MIN(B2:B9)} donne {num:11.5} s, le temps d’Inès.',
    apply: [{ set: { E1: '=MIN(B2:B9)' } }],
  },
};

export const deuxieme: Exercise = {
  type: 'formula',
  id: 'deuxieme-temps',
  title: 'Le deuxième temps',
  instructions: 'En {cell:E2}, affiche le deuxième meilleur temps (le 2e plus petit).',
  sheet: course({ D1: h('Meilleur temps'), E1: '=MIN(B2:B9)', D2: h('Deuxième') }),
  target: 'E2',
  expected: { formula: '=SMALL(B2:B9,2)' },
  rules: { forbidHardcodedNumbers: { allow: [2] }, perturb: [{ set: { B8: 13 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=LARGE(B2:B9,2)',
      message:
        '{fn:LARGE} part du plus grand. Ici, le meilleur temps est le plus petit : utilise {fn:SMALL}.',
    },
  ],
  hints: ['{fn:SMALL} prend la plage et le rang k.'],
  solution: {
    explanation:
      '{f:=SMALL(B2:B9,2)} donne {num:11.8} s. Bilal et David sont à égalité : le 3e temps vaut aussi {num:11.8} s.',
    apply: [{ set: { E2: '=SMALL(B2:B9,2)' } }],
  },
};

export const sansNombre: Exercise = {
  type: 'quiz',
  id: 'sans-nombre',
  title: 'Une plage sans nombre',
  question: 'Toutes les cellules de {cell:B2:B5} contiennent « forfait ». Que renvoie {f:=MAX(B2:B5)} ?',
  choices: [
    { id: 'a', label: '{num:0}' },
    { id: 'b', label: '{err:VALUE}', feedback: 'Le texte d’une plage est ignoré : il n’y a pas d’erreur.' },
    { id: 'c', label: '{err:NUM}', feedback: '{fn:MAX} ne signale pas l’absence de nombre.' },
  ],
  correct: ['a'],
  hints: ['Contrairement à {fn:AVERAGE}, {fn:MAX} ne divise rien.'],
  solution: {
    explanation:
      'Sans aucun nombre, {fn:MIN} et {fn:MAX} renvoient {num:0}. Sans nombre à comparer, ce 0 ressemble à une vraie donnée : méfie-toi d’un 0 inattendu.',
  },
};

export const podium: Exercise = {
  type: 'challenge',
  id: 'podium',
  title: 'Cas réel : le podium',
  context:
    'Pour le tableau d’affichage, il faut les trois meilleurs temps et l’écart entre le premier et le dernier.',
  sheet: course({ D1: h('Place'), E1: h('Temps'), D2: 1, D3: 2, D4: 3, D6: h('Écart') }),
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:E2:E4}, affiche le temps de chaque place du podium, en utilisant le rang de la colonne D.',
      target: 'E2:E4',
      expected: { formula: '=SMALL($B$2:$B$9,D2)' },
      rules: { forbidHardcodedNumbers: true },
      hints: ['{f:=SMALL($B$2:$B$9,D2)}, recopiée vers le bas.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:E6}, calcule l’écart entre le temps le plus lent et le plus rapide.',
      target: 'E6',
      expected: { formula: '=MAX(B2:B9)-MIN(B2:B9)' },
      rules: { perturb: [{ set: { B2: 15, B3: 10.9 } }] },
      hints: ['Le plus lent moins le plus rapide.'],
    },
  ],
  hints: ['Le rang k peut venir d’une cellule.'],
  solution: {
    explanation:
      'Podium : {f:=SMALL($B$2:$B$9,D2)} donne {num:11.5}, {num:11.8} et {num:11.8}. Écart : {f:=MAX(B2:B9)-MIN(B2:B9)} = {num:2.7} s.',
    apply: [
      {
        set: {
          E2: '=SMALL($B$2:$B$9,D2)',
          E3: '=SMALL($B$2:$B$9,D3)',
          E4: '=SMALL($B$2:$B$9,D4)',
          E6: '=MAX(B2:B9)-MIN(B2:B9)',
        },
      },
    ],
  },
};
