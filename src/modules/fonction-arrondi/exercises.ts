import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6];

const TTC = (r: number) => `=ROUND(B${r}*(1+$F$1),2)`;

export const prixTtc: Exercise = {
  type: 'formula',
  id: 'prix-ttc',
  title: 'Un prix TTC au centime',
  instructions:
    'En {cell:C2}, calcule le prix TTC (prix HT × (1 + taux de {cell:F1})), arrondi au centime avec {fn:ROUND}. Recopie jusqu’en {cell:C6}.',
  sheet: {
    rows: 8,
    cols: 6,
    cells: {
      A1: h('Article'),
      B1: h('Prix HT'),
      C1: h('Prix TTC'),
      E1: h('TVA'),
      F1: { v: 0.2, format: 'percent' },
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, ['Lampe', 'Tapis', 'Coussin', 'Vase', 'Cadre'][i]!],
          [`B${r}`, { v: [24.99, 87.45, 12.33, 18.07, 9.99][i]!, format: 'currency' as const }],
        ]),
      ),
    },
    formats: { 'C2:C6': 'currency' },
    locked: ['A1:C1', 'A2:B6', 'E1:F1'],
  },
  target: 'C2:C6',
  expected: { formula: TTC(2) },
  rules: {
    requireFunctions: ['ROUND'],
    forbidHardcodedNumbers: { allow: [1, 2] },
    perturb: [{ set: { F1: 0.055 } }],
  },
  hints: ['D’abord le calcul : {f:B2*(1+$F$1)}.', 'Puis entoure-le : {f:=ROUND(B2*(1+$F$1),2)}.'],
  solution: {
    explanation: `{f:${TTC(2)}} : {num:24.99} × {num:1.2} = {num:29.988}, arrondi à {num:29.99}.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, { v: TTC(r), format: 'currency' as const }])) }],
  },
};

const CARTONS = (r: number) => `=ROUNDUP(B${r}/$F$1,0)`;

export const cartons: Exercise = {
  type: 'formula',
  id: 'cartons',
  title: 'Le nombre de cartons',
  instructions:
    'Un carton contient le nombre de bouteilles de {cell:F1}. En {cell:C2}, calcule le nombre de cartons nécessaires pour chaque commande (un carton entamé compte), puis recopie jusqu’en {cell:C6}.',
  sheet: {
    rows: 8,
    cols: 6,
    cells: {
      A1: h('Commande'),
      B1: h('Bouteilles'),
      C1: h('Cartons'),
      E1: h('Par carton'),
      F1: 6,
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, `C-${71 + i}`],
          [`B${r}`, [14, 6, 25, 1, 36][i]!],
        ]),
      ),
    },
    columnWidths: { E: 100 },
    locked: ['A1:C1', 'A2:B6', 'E1:F1'],
  },
  target: 'C2:C6',
  expected: { formula: CARTONS(2) },
  rules: { forbidHardcodedNumbers: { allow: [0, 1] }, perturb: [{ set: { F1: 12 } }, { set: { B3: 7 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=ROUND(B2/$F$1,0)',
      message:
        '{fn:ROUND} arrondit au plus proche : 14 bouteilles donneraient 2 cartons pour {num:2.33}. Il faut toujours arrondir vers le haut.',
    },
  ],
  hints: ['Un carton entamé compte : on arrondit toujours vers le haut, avec {fn:ROUNDUP}.'],
  solution: {
    explanation: `{f:${CARTONS(2)}} : 14 bouteilles demandent 3 cartons, 25 en demandent 5.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, CARTONS(r)])) }],
  },
};

export const entNegatif: Exercise = {
  type: 'quiz',
  id: 'ent-negatif',
  title: 'ENT d’un nombre négatif',
  question: 'Que renvoie {f:=INT(-2.5)} ?',
  choices: [
    { id: 'a', label: '{num:-2}', feedback: 'C’est {f:=ROUNDDOWN(-2.5,0)}, qui va vers zéro.' },
    { id: 'b', label: '{num:-3}' },
    { id: 'c', label: '{err:NUM}', feedback: '{fn:INT} accepte les nombres négatifs.' },
  ],
  correct: ['b'],
  hints: ['{fn:INT} va vers l’entier inférieur. Sur une droite graduée, lequel est inférieur à {num:-2.5} ?'],
  solution: {
    explanation: '{fn:INT} va vers l’entier inférieur : {num:-3}. {fn:ROUNDDOWN} irait vers zéro : {num:-2}.',
  },
};

const QUART = (r: number) => `=MROUND(B${r},$F$1)`;

export const tempsFacture: Exercise = {
  type: 'formula',
  id: 'temps-facture',
  title: 'Facturer au quart d’heure',
  instructions:
    'Les durées d’intervention sont en minutes. En {cell:C2}, avec {fn:MROUND}, arrondis chaque durée au multiple de {cell:F1} minutes le plus proche, puis recopie jusqu’en {cell:C6}.',
  sheet: {
    rows: 8,
    cols: 6,
    cells: {
      A1: h('Intervention'),
      B1: h('Minutes'),
      C1: h('Facturé'),
      E1: h('Pas'),
      F1: 15,
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, `I-${11 + i}`],
          [`B${r}`, [52, 38, 7, 90, 23][i]!],
        ]),
      ),
    },
    columnWidths: { A: 100 },
    locked: ['A1:C1', 'A2:B6', 'E1:F1'],
  },
  target: 'C2:C6',
  expected: { formula: QUART(2) },
  rules: { requireFunctions: ['MROUND'], forbidHardcodedNumbers: true, perturb: [{ set: { F1: 10 } }] },
  hints: ['Le multiple est dans {cell:F1} : garde-le fixe avec des $.', '{f:=MROUND(B2,$F$1)}'],
  solution: {
    explanation: `{f:${QUART(2)}} : 52 min donne 45, 38 donne 45, 7 donne 0, 23 donne 30 (le plus proche, à égalité on s’éloigne de zéro).`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, QUART(r)])) }],
  },
};

export const affichageSeul: Exercise = {
  type: 'quiz',
  id: 'affichage-seul',
  title: 'Arrondi d’affichage',
  question:
    '{cell:A1} et {cell:A2} contiennent {num:1.4}, avec un format sans décimale : elles affichent 1. Que vaut {f:=A1+A2} ?',
  choices: [
    {
      id: 'a',
      label: '{num:2}',
      feedback: 'Le format ne change pas la valeur : le calcul utilise {num:1.4}.',
    },
    { id: 'b', label: '{num:2.8}, affiché 3 avec le même format' },
    { id: 'c', label: '{num:3}, mais affiché 2', feedback: 'La somme vaut exactement {num:2.8}.' },
  ],
  correct: ['b'],
  hints: ['Le format arrondit l’affichage, pas la valeur.'],
  solution: {
    explanation:
      'Le calcul utilise les valeurs complètes : {num:2.8}, affiché 3. On croit lire 1 + 1 = 3. Pour calculer sur des valeurs arrondies, utilise {fn:ROUND}.',
  },
};

export const factureArrondie: Exercise = {
  type: 'challenge',
  id: 'facture-arrondie',
  title: 'Cas réel : un devis arrondi',
  context: 'Un devis de travaux liste des quantités et des prix unitaires.',
  sheet: {
    rows: 9,
    cols: 6,
    cells: {
      A1: h('Poste'),
      B1: h('Quantité'),
      C1: h('Prix unitaire'),
      D1: h('Montant'),
      A2: 'Peinture (m²)',
      A3: 'Enduit (m²)',
      A4: 'Plinthes (m)',
      A5: 'Main-d’œuvre (h)',
      B2: 42.3,
      B3: 18.3,
      B4: 27.4,
      B5: 12.5,
      C2: { v: 12.67, format: 'currency' },
      C3: { v: 8.97, format: 'currency' },
      C4: { v: 4.38, format: 'currency' },
      C5: { v: 46, format: 'currency' },
      A7: h('Total arrondi'),
    },
    formats: { 'D2:D5': 'currency', D7: 'currency' },
    columnWidths: { A: 140, C: 110 },
    locked: ['A1:D1', 'A2:C5', 'A7'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:D2:D5}, calcule chaque montant (quantité × prix), arrondi au centime.',
      target: 'D2:D5',
      expected: { formula: '=ROUND(B2*C2,2)' },
      rules: { forbidHardcodedNumbers: { allow: [2] }, perturb: [{ set: { B3: 19.37 } }] },
      hints: ['{f:=ROUND(B2*C2,2)}'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:D7}, calcule le total des montants, arrondi à la dizaine d’euros inférieure.',
      target: 'D7',
      expected: { formula: '=ROUNDDOWN(SUM(D2:D5),-1)' },
      rules: { perturb: [{ set: { B5: 20 } }] },
      hints: ['La dizaine, c’est -1 décimale. Vers le bas : {fn:ROUNDDOWN}.'],
    },
  ],
  hints: ['Le 2e argument négatif arrondit à gauche de la virgule.'],
  solution: {
    explanation:
      '{f:=ROUND(B2*C2,2)} pour chaque poste, puis {f:=ROUNDDOWN(SUM(D2:D5),-1)} : le total de {num:1395.1} € devient {num:1390} €, alors que {fn:ROUND} donnerait {num:1400} €.',
    apply: [
      {
        set: {
          ...Object.fromEntries(
            [2, 3, 4, 5].map((r) => [`D${r}`, { v: `=ROUND(B${r}*C${r},2)`, format: 'currency' as const }]),
          ),
          D7: { v: '=ROUNDDOWN(SUM(D2:D5),-1)', format: 'currency' },
        },
      },
    ],
  },
};
