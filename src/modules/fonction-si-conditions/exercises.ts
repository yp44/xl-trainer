import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6, 7];

const MENTION = '=IFS(B2>=16,"Très bien",B2>=14,"Bien",B2>=12,"Assez bien",TRUE,"Sans mention")';

export const mentions: Exercise = {
  type: 'formula',
  id: 'mentions',
  title: 'Les mentions',
  instructions:
    'En {cell:C2}, avec {fn:IFS}, donne la mention : « Très bien » à partir de 16, « Bien » à partir de 14, « Assez bien » à partir de 12, sinon « Sans mention ». Recopie jusqu’en {cell:C7}.',
  sheet: {
    rows: 9,
    cols: 3,
    cells: {
      A1: h('Élève'),
      B1: h('Moyenne'),
      C1: h('Mention'),
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid'][i]!],
          [`B${r}`, [17.5, 14, 11.5, 12, 16, 13.9][i]!],
        ]),
      ),
    },
    columnWidths: { C: 120 },
    locked: ['A1:C1', 'A2:B7'],
  },
  target: 'C2:C7',
  expected: { formula: MENTION },
  rules: { requireFunctions: ['IFS'], perturb: [{ set: { B4: 15.5, B5: 8 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=IFS(B2>=12,"Assez bien",B2>=14,"Bien",B2>=16,"Très bien",TRUE,"Sans mention")',
      message:
        '{fn:IFS} s’arrête à la première condition vraie : avec {num:17.5}, « B2>=12 » est déjà vrai. Commence par le seuil le plus haut.',
    },
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=IFS(B2>=16,"Très bien",B2>=14,"Bien",B2>=12,"Assez bien")',
      message:
        'Il manque le « sinon » : ajoute {bool:true} comme dernière condition, suivi de "Sans mention".',
    },
  ],
  hints: [
    'Commence par le seuil le plus haut : {f:B2>=16}.',
    'Pour le cas « sinon », la dernière condition est simplement {bool:true}.',
  ],
  solution: {
    explanation: `{f:${MENTION}}. {num:14} tout juste donne « Bien » ; {num:13.9} donne « Assez bien ».`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, MENTION.replaceAll('B2', `B${r}`)])) }],
  },
};

export const ordreTests: Exercise = {
  type: 'quiz',
  id: 'ordre-tests',
  title: 'L’ordre des tests',
  question: '{cell:A1} contient 18. Que renvoie {f:=IFS(A1>=10,"Admis",A1>=16,"Excellent")} ?',
  choices: [
    { id: 'a', label: '« Admis »' },
    {
      id: 'b',
      label: '« Excellent »',
      feedback: '{fn:IFS} renvoie la première condition vraie, et A1>=10 est vraie avant A1>=16.',
    },
    { id: 'c', label: '{err:NA}', feedback: 'Une condition au moins est vraie : il n’y a pas d’erreur.' },
  ],
  correct: ['a'],
  hints: ['Laquelle des conditions est vraie en premier ?'],
  solution: { explanation: 'A1>=10 est vraie, donc « Admis » : le test suivant n’est jamais regardé.' },
};

export const aucuneVraie: Exercise = {
  type: 'quiz',
  id: 'aucune-vraie',
  title: 'Aucune condition vraie',
  question: '{cell:A1} contient 5. Que renvoie {f:=IFS(A1>=10,"Admis",A1>=8,"Rattrapage")} ?',
  choices: [
    { id: 'a', label: 'Une cellule vide', feedback: '{fn:IFS} n’a pas de « sinon » implicite.' },
    {
      id: 'b',
      label: '{bool:false}',
      feedback: 'Contrairement à {fn:IF}, {fn:IFS} ne renvoie pas {bool:false}.',
    },
    { id: 'c', label: '{err:NA}' },
  ],
  correct: ['c'],
  hints: ['Que fait {fn:IFS} quand aucune condition n’est vraie ?'],
  solution: {
    explanation:
      'Aucune condition n’est vraie : {err:NA}. Pour un « sinon », ajoute à la fin la condition {bool:true} suivie de "Ajourné".',
  },
};

const STATUT = '=SWITCH(B2,1,"En attente",2,"Expédiée",3,"Livrée","Inconnu")';

export const statutCommande: Exercise = {
  type: 'formula',
  id: 'statut-commande',
  title: 'Le statut des commandes',
  instructions:
    'En {cell:C2}, avec {fn:SWITCH}, traduis le code : 1 « En attente », 2 « Expédiée », 3 « Livrée », tout autre code « Inconnu ». Recopie jusqu’en {cell:C7}.',
  sheet: {
    rows: 9,
    cols: 3,
    cells: {
      A1: h('Commande'),
      B1: h('Code'),
      C1: h('Statut'),
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, `C-${201 + i}`],
          [`B${r}`, [2, 1, 3, 3, 7, 2][i]!],
        ]),
      ),
    },
    columnWidths: { C: 110 },
    locked: ['A1:C1', 'A2:B7'],
  },
  target: 'C2:C7',
  expected: { formula: STATUT },
  rules: { requireFunctions: ['SWITCH'], perturb: [{ set: { B3: 9, B6: 1 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=SWITCH(B2,1,"En attente",2,"Expédiée",3,"Livrée")',
      message: 'Le code 7 donne {err:NA} : ajoute "Inconnu" comme dernier argument, sans valeur devant.',
    },
  ],
  hints: [
    'Commence par {f:=SWITCH(B2,1,"En attente",2,"Expédiée",3,"Livrée")}.',
    'Le défaut est un dernier argument seul : "Inconnu".',
  ],
  solution: {
    explanation: `{f:${STATUT}} : le code 7 n’est pas dans la liste, il donne le défaut « Inconnu ».`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, STATUT.replace('B2', `B${r}`)])) }],
  },
};

export const sansDefaut: Exercise = {
  type: 'quiz',
  id: 'sans-defaut',
  title: 'Sans valeur par défaut',
  question: '{cell:A1} contient 4. Que renvoie {f:=SWITCH(A1,1,"Or",2,"Argent",3,"Bronze")} ?',
  choices: [
    { id: 'a', label: '« Bronze »', feedback: '{fn:SWITCH} cherche une valeur égale, pas la plus proche.' },
    { id: 'b', label: '{err:NA}' },
    { id: 'c', label: '{num:0}', feedback: 'Aucune valeur ne correspond et il n’y a pas de défaut.' },
  ],
  correct: ['b'],
  hints: ['4 fait-il partie de la liste ?'],
  solution: { explanation: '4 n’est pas dans la liste et il n’y a pas de défaut : {err:NA}.' },
};

const ZONE = '=SWITCH(B2,"A",$F$2,"B",$F$3,"C",$F$4)';

export const fraisZone: Exercise = {
  type: 'challenge',
  id: 'frais-zone',
  title: 'Cas réel : les frais par zone',
  context: 'Chaque colis part vers une zone A, B ou C. Le tarif de chaque zone est dans {cell:E2:F4}.',
  sheet: {
    rows: 9,
    cols: 6,
    cells: {
      A1: h('Colis'),
      B1: h('Zone'),
      C1: h('Frais'),
      E1: h('Zone'),
      F1: h('Tarif'),
      E2: 'A',
      E3: 'B',
      E4: 'C',
      F2: { v: 5, format: 'currency' },
      F3: { v: 8.5, format: 'currency' },
      F4: { v: 12, format: 'currency' },
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, `P-${31 + i}`],
          [`B${r}`, ['B', 'A', 'C', 'A', 'B', 'B'][i]!],
        ]),
      ),
    },
    formats: { 'C2:C7': 'currency' },
    locked: ['A1:C1', 'A2:B7', 'E1:F4'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:C2:C7}, avec {fn:SWITCH}, renvoie le tarif de la zone du colis en faisant référence à {cell:F2:F4} (pas de nombre écrit en dur).',
      target: 'C2:C7',
      expected: { formula: ZONE },
      rules: {
        requireFunctions: ['SWITCH'],
        forbidHardcodedNumbers: true,
        perturb: [{ set: { F3: 9, B2: 'C' } }],
      },
      hints: ['{f:=SWITCH(B2,"A",$F$2,"B",$F$3,"C",$F$4)}'],
    },
    {
      kind: 'answer',
      question: 'Combien coûtent les frais de port des six colis au total, en euros ?',
      answer: 47.5,
      hints: ['Trois colis en zone B, deux en zone A, un en zone C.'],
    },
  ],
  hints: ['Les tarifs ne bougent pas quand tu recopies : pense aux $.'],
  solution: {
    explanation: `{f:${ZONE}}. Total : 3 × {num:8.5} + 2 × {num:5} + {num:12} = {num:47.5} €.`,
    apply: [
      {
        set: Object.fromEntries(
          R.map((r) => [`C${r}`, { v: ZONE.replace('B2', `B${r}`), format: 'currency' as const }]),
        ),
      },
    ],
  },
};
