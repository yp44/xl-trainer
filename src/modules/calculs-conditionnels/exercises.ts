import type { Exercise } from '@sdk/exercises';
import { salesDataset } from '@sdk/data';
import type { CellSpec, SheetSpec } from '@sdk/sheet';

const ventes = salesDataset({ rows: 12 }); // A1:D13 : Région, Vendeur, Mois, Montant

/** The sales table, locked, with extra labels. */
function feuille(extra: Record<string, CellSpec>): SheetSpec {
  return { ...ventes, cells: { ...ventes.cells, ...extra }, locked: ['A1:D13'] };
}

const value = (addr: string) => {
  const c = ventes.cells[addr];
  return typeof c === 'object' ? c.v : c;
};
const lignes = Array.from({ length: 12 }, (_, i) => ({
  region: String(value(`A${i + 2}`)),
  montant: Number(value(`D${i + 2}`)),
}));
const totalRegion = (r: string) => lignes.filter((l) => l.region === r).reduce((t, l) => t + l.montant, 0);
export const MEILLEURE_REGION = ['Nord', 'Sud', 'Est', 'Ouest'].reduce((a, b) =>
  totalRegion(b) > totalRegion(a) ? b : a,
);

export const nbNord: Exercise = {
  type: 'formula',
  id: 'nb-nord',
  title: 'Combien de ventes dans le Nord ?',
  instructions: 'En {cell:G2}, compte le nombre de ventes de la région Nord avec {fn:COUNTIF}.',
  sheet: feuille({ F2: { v: 'Ventes du Nord', bold: true } }),
  target: 'G2',
  expected: { formula: '=COUNTIF(A2:A13,"Nord")' },
  rules: {
    requireFunctions: ['COUNTIF'],
    perturb: [{ set: { A3: 'Nord', A13: 'Nord' }, label: 'quand d’autres ventes passent dans le Nord' }],
  },
  hints: [
    '{fn:COUNTIF} a deux arguments : où chercher, et quoi chercher.',
    'Les régions sont en A2:A13 ; le critère est le texte "Nord", entre guillemets.',
    'La formule est {f:=COUNTIF(A2:A13,"Nord")}.',
  ],
  solution: {
    explanation:
      '{f:=COUNTIF(A2:A13,"Nord")} compte les cellules de A2:A13 égales à « Nord » (majuscules ignorées).',
    apply: [{ set: { G2: '=COUNTIF(A2:A13,"Nord")' } }],
  },
};

export const totalNord: Exercise = {
  type: 'formula',
  id: 'total-nord',
  title: 'Le total du Nord',
  instructions: 'En {cell:G2}, calcule le total des montants de la région Nord avec {fn:SUMIF}.',
  sheet: feuille({ F2: { v: 'Total du Nord', bold: true } }),
  target: 'G2',
  expected: { formula: '=SUMIF(A2:A13,"Nord",D2:D13)' },
  rules: {
    forbidHardcodedNumbers: true,
    perturb: [{ set: { A3: 'Nord', D3: 999 }, label: 'quand une vente change de région' }],
  },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=SUMIF(D2:D13,"Nord",A2:A13)',
      message: 'Tu as inversé les plages : la première contient les régions, la dernière les montants.',
    },
  ],
  hints: [
    '{fn:SUMIF} a besoin de trois choses : où chercher, quoi chercher, quoi additionner.',
    'Les régions sont en A2:A13 et les montants en D2:D13.',
    'La formule a la forme {f:=SUMIF(A2:A13,"…",D2:D13)}.',
  ],
  solution: {
    explanation:
      '{f:=SUMIF(A2:A13,"Nord",D2:D13)} parcourt A2:A13, garde les lignes « Nord » et additionne les montants correspondants de D2:D13.',
    apply: [{ set: { G2: '=SUMIF(A2:A13,"Nord",D2:D13)' } }],
  },
};

export const grossesVentes: Exercise = {
  type: 'formula',
  id: 'grosses-ventes',
  title: 'Les ventes de plus de 1 000 €',
  instructions: 'En {cell:G2}, additionne avec {fn:SUMIF} les montants strictement supérieurs à 1 000 €.',
  sheet: feuille({ F2: { v: 'Total > 1 000 €', bold: true } }),
  target: 'G2',
  expected: { formula: '=SUMIF(D2:D13,">1000")' },
  rules: {
    requireFunctions: ['SUMIF'],
    perturb: [{ set: { D2: 1000 }, label: 'avec une vente de 1 000 € tout juste' }],
  },
  hints: [
    'Quand la plage à additionner est la même que celle du critère, {fn:SUMIF} n’a besoin que de deux arguments.',
    'Un critère avec un opérateur s’écrit entre guillemets : ">1000".',
    'La formule est {f:=SUMIF(D2:D13,">1000")}.',
  ],
  solution: {
    explanation:
      '{f:=SUMIF(D2:D13,">1000")} additionne les montants de D2:D13 strictement supérieurs à 1 000.',
    apply: [{ set: { G2: '=SUMIF(D2:D13,">1000")' } }],
  },
};

export const nordMars: Exercise = {
  type: 'formula',
  id: 'nord-mars',
  title: 'Le Nord en mars',
  instructions: 'En {cell:G2}, calcule le total des ventes du Nord au mois de mars avec {fn:SUMIFS}.',
  sheet: feuille({ F2: { v: 'Nord en mars', bold: true } }),
  target: 'G2',
  expected: { formula: '=SUMIFS(D2:D13,A2:A13,"Nord",C2:C13,"Mars")' },
  rules: {
    requireFunctions: ['SUMIFS'],
    perturb: [{ set: { A11: 'Nord', C2: 'Mars' }, label: 'quand d’autres ventes correspondent' }],
  },
  hints: [
    'Avec {fn:SUMIFS}, la plage à additionner vient en premier, puis les couples plage / critère.',
    'Deux couples : A2:A13 avec "Nord", C2:C13 avec "Mars".',
    'La formule est {f:=SUMIFS(D2:D13,A2:A13,"Nord",C2:C13,"Mars")}.',
  ],
  solution: {
    explanation:
      '{f:=SUMIFS(D2:D13,A2:A13,"Nord",C2:C13,"Mars")} : attention, l’ordre des arguments est différent de {fn:SUMIF}.',
    apply: [{ set: { G2: '=SUMIFS(D2:D13,A2:A13,"Nord",C2:C13,"Mars")' } }],
  },
};

const clients = [
  'Martin',
  'Bernard',
  'Moreau',
  'Petit',
  'Mercier',
  'Durand',
  'Lambert',
  'Michel',
  'Garcia',
  'Roux',
];

export const joker: Exercise = {
  type: 'formula',
  id: 'joker',
  title: 'Les clients en M',
  instructions: 'En {cell:C2}, compte les clients dont le nom commence par M.',
  sheet: {
    rows: 13,
    cols: 4,
    cells: {
      A1: { v: 'Client', bold: true },
      B2: { v: 'Noms en M', bold: true },
      ...Object.fromEntries(clients.map((c, i) => [`A${i + 2}`, c])),
    },
    locked: ['A1:A11', 'B2'],
  },
  target: 'C2',
  expected: { formula: '=COUNTIF(A2:A11,"M*")' },
  rules: { requireFunctions: ['COUNTIF'], perturb: [{ set: { A3: 'Marchal' } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=COUNTIF(A2:A11,"M")',
      message:
        'Le critère "M" cherche une cellule égale à « M ». Ajoute le joker * (n’importe quelle suite de caractères) : "M*".',
    },
  ],
  hints: ['Le joker * remplace n’importe quelle suite de caractères.', 'Le critère est "M*".'],
  solution: {
    explanation: '{f:=COUNTIF(A2:A11,"M*")} compte les noms qui commencent par M, quelle que soit la suite.',
    apply: [{ set: { C2: '=COUNTIF(A2:A11,"M*")' } }],
  },
};

export const quizNonVide: Exercise = {
  type: 'quiz',
  id: 'quiz-non-vide',
  title: 'Compter les cellules remplies',
  question: 'Quel critère faut-il donner à {fn:COUNTIF} pour compter les cellules non vides ?',
  choices: [
    { id: 'a', label: '"<>"' },
    { id: 'b', label: '""', feedback: 'Ce critère compte les cellules vides.' },
    {
      id: 'c',
      label: '"*"',
      feedback: 'Ce joker ne compte que les cellules qui contiennent du texte, pas les nombres.',
    },
  ],
  correct: ['a'],
  hints: ['<> veut dire « différent de ». Différent de quoi ?'],
  solution: {
    explanation:
      '"<>" veut dire « différent de rien » : {f:=COUNTIF(A1:A10,"<>")} compte les cellules non vides.',
  },
};

export const tableauDeBord: Exercise = {
  type: 'challenge',
  id: 'tableau-de-bord',
  title: 'Le tableau de bord des ventes',
  context:
    'Ta responsable te demande quelques chiffres sur les ventes du trimestre. Remplis le tableau de bord en colonne G.',
  sheet: feuille({
    F2: { v: 'Total du Sud', bold: true },
    F3: { v: 'Ventes > 1 500 €', bold: true },
    F4: { v: 'Moyenne de l’Est', bold: true },
  }),
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:G2}, le total des montants de la région Sud.',
      hints: ['C’est un {fn:SUMIF} sur les régions.'],
      target: 'G2',
      expected: { formula: '=SUMIF(A2:A13,"Sud",D2:D13)' },
      rules: { perturb: [{ set: { A2: 'Sud' } }] },
    },
    {
      kind: 'formula',
      instructions: 'En {cell:G3}, le nombre de ventes supérieures à 1 500 €.',
      hints: ['Compte avec {fn:COUNTIF} et le critère ">1500".'],
      target: 'G3',
      expected: { formula: '=COUNTIF(D2:D13,">1500")' },
      rules: { perturb: [{ set: { D3: 1600 } }] },
    },
    {
      kind: 'formula',
      instructions: 'En {cell:G4}, la moyenne des montants de la région Est.',
      hints: ['{fn:AVERAGEIF} s’écrit comme {fn:SUMIF}.'],
      target: 'G4',
      expected: { formula: '=AVERAGEIF(A2:A13,"Est",D2:D13)' },
      rules: { perturb: [{ set: { D4: 5000 } }] },
    },
    {
      kind: 'answer',
      question: 'Quelle région a le total de ventes le plus élevé ?',
      answer: MEILLEURE_REGION,
      hints: ['Calcule le total de chaque région dans une cellule libre, puis compare.'],
    },
  ],
  hints: ['Chaque tâche utilise une fonction conditionnelle différente.'],
  solution: {
    explanation: `{f:=SUMIF(A2:A13,"Sud",D2:D13)}, {f:=COUNTIF(D2:D13,">1500")}, {f:=AVERAGEIF(A2:A13,"Est",D2:D13)}. La région qui a le plus vendu est : ${MEILLEURE_REGION}.`,
    apply: [
      {
        set: {
          G2: '=SUMIF(A2:A13,"Sud",D2:D13)',
          G3: '=COUNTIF(D2:D13,">1500")',
          G4: '=AVERAGEIF(A2:A13,"Est",D2:D13)',
        },
      },
    ],
  },
};
