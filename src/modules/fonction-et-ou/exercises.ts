import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6, 7];

export const entreDeux: Exercise = {
  type: 'formula',
  id: 'entre-deux',
  title: 'Dans la zone de confort',
  instructions:
    'Une température est confortable entre 19 et 24 degrés, bornes comprises. En {cell:C2}, affiche {bool:true} ou {bool:false}, puis recopie jusqu’en {cell:C7}.',
  sheet: {
    rows: 9,
    cols: 4,
    cells: {
      A1: h('Pièce'),
      B1: h('Température'),
      C1: h('Confortable'),
      ...Object.fromEntries(
        ['Salon', 'Cuisine', 'Chambre', 'Bureau', 'Entrée', 'Salle de bain'].flatMap((p, i) => [
          [`A${R[i]}`, p],
          [`B${R[i]}`, [21, 25, 18.5, 19, 24, 26][i]!],
        ]),
      ),
    },
    columnWidths: { A: 110, B: 110, C: 110 },
    locked: ['A1:C1', 'A2:B7'],
  },
  target: 'C2:C7',
  expected: { formula: '=AND(B2>=19,B2<=24)' },
  rules: { requireFunctions: ['AND'], perturb: [{ set: { B3: 24.5, B4: 19.5 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=AND(B2>19,B2<24)',
      message: 'Les bornes sont comprises : 19 et 24 sont confortables. Utilise >= et <=.',
    },
  ],
  hints: ['Deux conditions doivent être vraies en même temps.', '{f:=AND(B2>=19,B2<=24)}'],
  solution: {
    explanation:
      '{f:=AND(B2>=19,B2<=24)} : le salon (21), le bureau (19) et l’entrée (24) sont confortables.',
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, `=AND(B${r}>=19,B${r}<=24)`])) }],
  },
};

export const remise: Exercise = {
  type: 'formula',
  id: 'remise',
  title: 'Droit à une remise',
  instructions:
    'Un client a droit à une remise s’il est adhérent OU si sa commande dépasse 200 €. En {cell:D2}, affiche « Remise » ou « Non », puis recopie jusqu’en {cell:D7}.',
  sheet: {
    rows: 9,
    cols: 5,
    cells: {
      A1: h('Client'),
      B1: h('Adhérent'),
      C1: h('Commande'),
      D1: h('Remise'),
      ...Object.fromEntries(
        [
          ['Léa', 'Oui', 150],
          ['Hugo', 'Non', 250],
          ['Inès', 'Non', 200],
          ['Paul', 'Oui', 320],
          ['Sarah', 'Non', 90],
          ['Nina', 'oui', 45],
        ].flatMap(([c, a, m], i) => [
          [`A${R[i]}`, c],
          [`B${R[i]}`, a],
          [`C${R[i]}`, m],
        ]),
      ),
    },
    columnWidths: { B: 90 },
    locked: ['A1:D1', 'A2:C7'],
  },
  target: 'D2:D7',
  expected: { formula: '=IF(OR(B2="Oui",C2>200),"Remise","Non")' },
  rules: { requireFunctions: ['OR'], perturb: [{ set: { C4: 201 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=IF(AND(B2="Oui",C2>200),"Remise","Non")',
      message: 'Une seule des deux conditions suffit : c’est {fn:OR}, pas {fn:AND}.',
    },
  ],
  hints: [
    '{fn:OR} renvoie {bool:true} dès qu’une condition est vraie.',
    '{f:=IF(OR(B2="Oui",C2>200),"Remise","Non")}',
  ],
  solution: {
    explanation:
      '{f:=IF(OR(B2="Oui",C2>200),"Remise","Non")}. Nina a écrit « oui » en minuscules : la comparaison ignore la casse, elle a sa remise. Inès, à 200 € tout juste, n’en a pas.',
    apply: [
      { set: Object.fromEntries(R.map((r) => [`D${r}`, `=IF(OR(B${r}="Oui",C${r}>200),"Remise","Non")`])) },
    ],
  },
};

export const encadrement: Exercise = {
  type: 'quiz',
  id: 'encadrement',
  title: 'Un encadrement trompeur',
  question: '{cell:A1} contient 15. Que renvoie {f:=10<A1<20} ?',
  choices: [
    {
      id: 'a',
      label: '{bool:true}',
      feedback: 'Excel calcule de gauche à droite : 10<A1 donne {bool:true}, puis compare {bool:true} à 20.',
    },
    { id: 'b', label: '{bool:false}' },
    {
      id: 'c',
      label: '{err:VALUE}',
      feedback: 'La formule est valide, mais elle ne fait pas ce qu’on croit.',
    },
  ],
  correct: ['b'],
  hints: ['Que vaut 10<A1 ? Puis que vaut ce résultat comparé à 20 ?'],
  solution: {
    explanation:
      '10<15 donne {bool:true}, et une valeur logique est toujours plus grande qu’un nombre : {bool:true}<20 donne {bool:false}. Écris {f:=AND(A1>10,A1<20)}.',
  },
};

export const ouExclusif: Exercise = {
  type: 'quiz',
  id: 'ou-exclusif',
  title: 'OU exclusif',
  question: 'Que renvoie {f:=XOR(TRUE,TRUE)} ?',
  choices: [
    { id: 'a', label: '{bool:true}', feedback: 'C’est le résultat de {f:=OR(TRUE,TRUE)}.' },
    { id: 'b', label: '{bool:false}' },
  ],
  correct: ['b'],
  hints: ['{fn:XOR} est vrai quand un nombre impair de conditions est vrai.'],
  solution: {
    explanation:
      'Deux conditions vraies : un nombre pair, donc {bool:false}. {fn:XOR} répond « l’une ou l’autre, mais pas les deux ».',
  },
};

export const inscription: Exercise = {
  type: 'challenge',
  id: 'inscription',
  title: 'Cas réel : l’inscription au tournoi',
  context:
    'Pour s’inscrire au tournoi, il faut avoir au moins 16 ans, et ne pas être déjà inscrit dans une autre catégorie.',
  sheet: {
    rows: 8,
    cols: 5,
    cells: {
      A1: h('Joueur'),
      B1: h('Âge'),
      C1: h('Déjà inscrit'),
      D1: h('Accepté'),
      ...Object.fromEntries(
        [
          ['Léo', 17, false],
          ['Mia', 15, false],
          ['Noé', 22, true],
          ['Zoé', 16, false],
          ['Tom', 30, false],
        ].flatMap(([j, a, d], i) => [
          [`A${i + 2}`, j],
          [`B${i + 2}`, a],
          [`C${i + 2}`, d],
        ]),
      ),
    },
    columnWidths: { C: 110 },
    locked: ['A1:D1', 'A2:C6'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:D2:D6}, affiche {bool:true} si le joueur est accepté, sinon {bool:false}.',
      target: 'D2:D6',
      expected: { formula: '=AND(B2>=16,NOT(C2))' },
      rules: { perturb: [{ set: { B3: 16, C5: true } }] },
      hints: ['{fn:NOT} inverse la colonne C.', '{f:=AND(B2>=16,NOT(C2))}'],
    },
    {
      kind: 'answer',
      question: 'Combien de joueurs sont acceptés ?',
      answer: 3,
      hints: ['Compte les {bool:true}.'],
    },
  ],
  hints: ['Deux conditions à la fois, dont une inversée.'],
  solution: {
    explanation:
      '{f:=AND(B2>=16,NOT(C2))} : Léo, Zoé et Tom sont acceptés. Mia est trop jeune, Noé déjà inscrit.',
    apply: [{ set: Object.fromEntries([2, 3, 4, 5, 6].map((r) => [`D${r}`, `=AND(B${r}>=16,NOT(C${r}))`])) }],
  },
};
