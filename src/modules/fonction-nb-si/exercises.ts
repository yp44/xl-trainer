import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';
import { ventesSheet } from './data';

const h = (v: string): CellSpec => ({ v, bold: true });

export const ventesParVille: Exercise = {
  type: 'formula',
  id: 'ventes-par-ville',
  title: 'Le nombre de ventes par ville',
  instructions:
    'En {cell:F2}, avec {fn:COUNTIF}, compte les ventes de la ville écrite en {cell:E2}, puis recopie jusqu’en {cell:F4}.',
  sheet: (() => {
    const s = ventesSheet({ E1: h('Ville'), F1: h('Ventes'), E2: 'Paris', E3: 'Lyon', E4: 'Nantes' });
    return { ...s, locked: [...s.locked!, 'E1:F1', 'E2:E4'] };
  })(),
  target: 'F2:F4',
  expected: { formula: '=COUNTIF($B$2:$B$11,E2)' },
  rules: { requireFunctions: ['COUNTIF'], perturb: [{ set: { B2: 'Lyon', B3: 'Nantes', E4: 'Lille' } }] },
  hints: [
    'La plage : la colonne des villes, {cell:B2:B11}. Le critère : {cell:E2}.',
    'La plage ne doit pas bouger quand tu recopies : {f:$B$2:$B$11}.',
  ],
  solution: {
    explanation: '{f:=COUNTIF($B$2:$B$11,E2)} : 4 ventes à Paris, 4 à Lyon, 2 à Nantes.',
    apply: [
      {
        set: { F2: '=COUNTIF($B$2:$B$11,E2)', F3: '=COUNTIF($B$2:$B$11,E3)', F4: '=COUNTIF($B$2:$B$11,E4)' },
      },
    ],
  },
};

export const grossesVentes: Exercise = {
  type: 'formula',
  id: 'grosses-ventes',
  title: 'Les ventes d’au moins 100 €',
  instructions: 'En {cell:F2}, avec {fn:COUNTIF}, compte les ventes d’un montant d’au moins 100 €.',
  sheet: (() => {
    const s = ventesSheet({ E2: h('≥ 100 €') });
    return { ...s, locked: [...s.locked!, 'E2'] };
  })(),
  target: 'F2',
  expected: { formula: '=COUNTIF(C2:C11,">=100")' },
  rules: { requireFunctions: ['COUNTIF'], perturb: [{ set: { C3: 100 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=COUNTIF(C2:C11,">100")',
      message: 'La vente de 100 € tout juste compte : « au moins » s’écrit ">=100".',
    },
  ],
  hints: ['Le critère avec un opérateur s’écrit entre guillemets : ">=100".'],
  solution: {
    explanation: '{f:=COUNTIF(C2:C11,">=100")} : 6 ventes, dont celle de 100 € tout juste.',
    apply: [{ set: { F2: '=COUNTIF(C2:C11,">=100")' } }],
  },
};

export const critereCellule: Exercise = {
  type: 'formula',
  id: 'critere-cellule',
  title: 'Un seuil dans une cellule',
  instructions:
    'En {cell:F2}, avec {fn:COUNTIF}, compte les ventes d’un montant supérieur ou égal au seuil de {cell:F1}, sans écrire le seuil dans la formule.',
  sheet: (() => {
    const s = ventesSheet({ E1: h('Seuil'), F1: { v: 150, format: 'currency' }, E2: h('Ventes') });
    return { ...s, locked: [...s.locked!, 'E1:F1', 'E2'] };
  })(),
  target: 'F2',
  expected: { formula: '=COUNTIF(C2:C11,">="&F1)' },
  rules: { requireFunctions: ['COUNTIF'], forbidHardcodedNumbers: true, perturb: [{ set: { F1: 90 } }] },
  diagnostics: [
    {
      kind: 'ifValueEquals',
      value: 0,
      message:
        'Entre guillemets, ">=F1" cherche le texte « F1 ». Colle l’opérateur à la cellule avec & : ">="&F1.',
    },
  ],
  hints: ['L’opérateur reste entre guillemets, la cellule est collée avec & : {f:">="&F1}.'],
  solution: {
    explanation: '{f:=COUNTIF(C2:C11,">="&F1)} : 4 ventes d’au moins 150 €.',
    apply: [{ set: { F2: '=COUNTIF(C2:C11,">="&F1)' } }],
  },
};

export const majuscules: Exercise = {
  type: 'quiz',
  id: 'majuscules',
  title: 'Majuscules et minuscules',
  question:
    '{cell:A1:A3} contient « Paris », « PARIS » et « Lyon ». Que renvoie {f:=COUNTIF(A1:A3,"paris")} ?',
  choices: [
    { id: 'a', label: '{num:0}', feedback: '{fn:COUNTIF} ne distingue pas les majuscules des minuscules.' },
    { id: 'b', label: '{num:1}', feedback: '« PARIS » compte aussi.' },
    { id: 'c', label: '{num:2}' },
  ],
  correct: ['c'],
  hints: ['{fn:COUNTIF} tient-il compte des majuscules ?'],
  solution: { explanation: '{fn:COUNTIF} ignore la casse : « Paris » et « PARIS » comptent, soit 2.' },
};

export const ventesVilleMontant: Exercise = {
  type: 'formula',
  id: 'ventes-ville-montant',
  title: 'Deux critères',
  instructions:
    'En {cell:F2}, compte les ventes de Lyon d’un montant d’au moins 100 € avec {fn:COUNTIFS}. La ville est en {cell:F1}.',
  sheet: (() => {
    const s = ventesSheet({ E1: h('Ville'), F1: 'Lyon', E2: h('≥ 100 €') });
    return { ...s, locked: [...s.locked!, 'E1:F1', 'E2'] };
  })(),
  target: 'F2',
  expected: { formula: '=COUNTIFS(B2:B11,F1,C2:C11,">=100")' },
  rules: { requireFunctions: ['COUNTIFS'], perturb: [{ set: { F1: 'Paris' } }] },
  hints: [
    'Une paire plage-critère par condition : la plage {cell:B2:B11} avec le critère {cell:F1}, puis la plage {cell:C2:C11} avec le critère ">=100".',
  ],
  solution: {
    explanation:
      '{f:=COUNTIFS(B2:B11,F1,C2:C11,">=100")} : 2 ventes (150 et 175 €). Celle de 99 € ne compte pas.',
    apply: [{ set: { F2: '=COUNTIFS(B2:B11,F1,C2:C11,">=100")' } }],
  },
};

export const tailleDifferente: Exercise = {
  type: 'quiz',
  id: 'taille-differente',
  title: 'Des plages de tailles différentes',
  question: 'Que renvoie {f:=COUNTIFS(B2:B11,"Lyon",C2:C10,">=100")} ?',
  choices: [
    {
      id: 'a',
      label: 'Le nombre de lignes 2 à 10 qui remplissent les deux critères',
      feedback: 'Excel ne réduit pas les plages.',
    },
    { id: 'b', label: '{err:VALUE}' },
    { id: 'c', label: '{num:0}' },
  ],
  correct: ['b'],
  hints: ['Compare la taille des deux plages.'],
  solution: { explanation: 'B2:B11 a 10 lignes, C2:C10 en a 9 : {fn:COUNTIFS} renvoie {err:VALUE}.' },
};

const TICKETS: [string, string, string][] = [
  ['T-101', 'Ouvert', 'Haute'],
  ['T-102', 'Fermé', 'Basse'],
  ['T-103', 'Ouvert', 'Basse'],
  ['T-104', 'Ouvert', 'Haute'],
  ['T-105', 'Fermé', 'Haute'],
  ['T-106', 'Ouvert', 'Normale'],
  ['T-107', 'Ouvert', 'Haute'],
  ['T-108', 'Fermé', 'Normale'],
];

export const ticketsOuverts: Exercise = {
  type: 'challenge',
  id: 'tickets-ouverts',
  title: 'Cas réel : le suivi des tickets',
  context: 'Le support suit ses tickets dans {cell:A1:C9}.',
  sheet: {
    rows: 11,
    cols: 6,
    cells: {
      A1: h('Ticket'),
      B1: h('État'),
      C1: h('Priorité'),
      E1: h('Ouverts'),
      E2: h('Ouverts urgents'),
      E3: h('Hors priorité haute'),
      ...Object.fromEntries(
        TICKETS.flatMap(([t, e, p], i) => [
          [`A${i + 2}`, t],
          [`B${i + 2}`, e],
          [`C${i + 2}`, p],
        ]),
      ),
    },
    columnWidths: { E: 150 },
    locked: ['A1:C9', 'E1:E3'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:F1}, compte les tickets « Ouvert ».',
      target: 'F1',
      expected: { formula: '=COUNTIF(B2:B9,"Ouvert")' },
      rules: { perturb: [{ set: { B3: 'Ouvert' } }] },
      hints: ['{f:=COUNTIF(B2:B9,"Ouvert")}'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:F2}, avec {fn:COUNTIFS}, compte les tickets « Ouvert » de priorité « Haute ».',
      target: 'F2',
      expected: { formula: '=COUNTIFS(B2:B9,"Ouvert",C2:C9,"Haute")' },
      rules: { requireFunctions: ['COUNTIFS'], perturb: [{ set: { C4: 'Haute' } }] },
      hints: ['{f:=COUNTIFS(B2:B9,"Ouvert",C2:C9,"Haute")}'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:F3}, compte les tickets dont la priorité n’est pas « Haute ».',
      target: 'F3',
      expected: { formula: '=COUNTIF(C2:C9,"<>Haute")' },
      rules: { perturb: [{ set: { C3: 'Haute' } }] },
      hints: ['« Différent de » s’écrit "<>Haute".'],
    },
  ],
  hints: ['Un critère par condition, toujours entre guillemets.'],
  solution: {
    explanation:
      '{f:=COUNTIF(B2:B9,"Ouvert")} donne 5, {f:=COUNTIFS(B2:B9,"Ouvert",C2:C9,"Haute")} donne 3 et {f:=COUNTIF(C2:C9,"<>Haute")} donne 4.',
    apply: [
      {
        set: {
          F1: '=COUNTIF(B2:B9,"Ouvert")',
          F2: '=COUNTIFS(B2:B9,"Ouvert",C2:C9,"Haute")',
          F3: '=COUNTIF(C2:C9,"<>Haute")',
        },
      },
    ],
  },
};
