import type { Exercise } from '@sdk/exercises';
import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin'];

function ventes(extra: Record<string, CellSpec> = {}): SheetSpec {
  const mag = [1240, 980, 1415, 1102, 1330, 1508];
  const web = [420, 515, 388, 602, 710, 655];
  return {
    rows: 10,
    cols: 5,
    cells: {
      A1: h('Mois'),
      B1: h('Magasin'),
      C1: h('Web'),
      A8: h('Total'),
      ...Object.fromEntries(
        MOIS.flatMap((m, i) => [
          [`A${i + 2}`, m],
          [`B${i + 2}`, mag[i]!],
          [`C${i + 2}`, web[i]!],
        ]),
      ),
      ...extra,
    },
    columnWidths: { A: 90 },
    locked: ['A1:C7', 'A8'],
  };
}

export const totalMagasin: Exercise = {
  type: 'formula',
  id: 'total-magasin',
  title: 'Le total du magasin',
  instructions: 'En {cell:B8}, calcule le total des ventes du magasin sur les six mois.',
  sheet: ventes(),
  target: 'B8',
  expected: { formula: '=SUM(B2:B7)' },
  rules: { requireFunctions: ['SUM'], forbidHardcodedNumbers: true, perturb: [{ set: { B4: 2000 } }] },
  hints: ['La plage va de B2 à B7.', 'La formule est {f:=SUM(B2:B7)}.'],
  solution: { explanation: '{f:=SUM(B2:B7)} donne {num:7575}.', apply: [{ set: { B8: '=SUM(B2:B7)' } }] },
};

export const totalGeneral: Exercise = {
  type: 'formula',
  id: 'total-general',
  title: 'Deux plages à la fois',
  instructions: 'En {cell:E2}, calcule avec {fn:SUM} le total des ventes du magasin et du web.',
  sheet: ventes({ E1: h('Total général') }),
  target: 'E2',
  expected: { formula: '=SUM(B2:C7)' },
  rules: { requireFunctions: ['SUM'], forbidHardcodedNumbers: true, perturb: [{ set: { C5: 1000 } }] },
  hints: [
    'Les deux colonnes sont côte à côte : une seule plage B2:C7 suffit.',
    'Deux plages séparées marchent aussi : {f:=SUM(B2:B7,C2:C7)}.',
  ],
  solution: {
    explanation: '{f:=SUM(B2:C7)} ou {f:=SUM(B2:B7,C2:C7)} donnent {num:10865}.',
    apply: [{ set: { E2: '=SUM(B2:C7)' } }],
  },
};

export const texteDansPlage: Exercise = {
  type: 'quiz',
  id: 'texte-dans-plage',
  title: 'Un nombre stocké en texte',
  question:
    '{cell:A1} contient 10, {cell:A2} contient 5 stocké en texte (aligné à gauche), {cell:A3} contient 2. Que renvoie {f:=SUM(A1:A3)} ?',
  sheet: { rows: 4, cols: 2, cells: { A1: 10, A2: '5', A3: 2, B1: '=SUM(A1:A3)' }, locked: ['A1:B3'] },
  choices: [
    {
      id: 'a',
      label: '{num:17}',
      feedback: 'Dans une plage, le texte est ignoré, même s’il ressemble à un nombre.',
    },
    { id: 'b', label: '{num:12}' },
    { id: 'c', label: '{err:VALUE}', feedback: '{fn:SUM} ignore le texte d’une plage sans erreur.' },
  ],
  correct: ['b'],
  hints: ['Regarde l’alignement de A2.'],
  solution: {
    explanation: 'Le « 5 » de A2 est un texte : {fn:SUM} l’ignore dans une plage. Le total est {num:12}.',
  },
};

export const totalFaux: Exercise = {
  type: 'challenge',
  id: 'total-faux',
  title: 'Cas réel : le total qui ne tombe pas juste',
  context:
    'Le relevé des notes de frais a été collé depuis un autre logiciel. Le total semble trop petit, sans aucune erreur affichée.',
  sheet: {
    rows: 9,
    cols: 3,
    cells: {
      A1: h('Frais'),
      B1: h('Montant'),
      A2: 'Train',
      B2: 86,
      A3: 'Hôtel',
      B3: 120,
      A4: 'Repas',
      B4: '64',
      A5: 'Taxi',
      B5: 23,
      A6: 'Parking',
      B6: 18,
      A7: h('Total'),
      B7: '=SUM(B2:B6)',
    },
    locked: ['A1:B1', 'A2:A7', 'B7'],
  },
  tasks: [
    {
      kind: 'manipulation',
      instructions:
        'Un montant est stocké en texte : il est aligné à gauche. Retape-le pour qu’il devienne un nombre.',
      checks: [{ kind: 'values', cells: { B4: 64 }, message: 'B4 doit contenir le nombre 64.' }],
      hints: ['Le montant des repas est aligné à gauche.'],
    },
    {
      kind: 'answer',
      question: 'Quel est maintenant le total des frais ?',
      answer: 311,
      hints: ['Lis B7.'],
    },
  ],
  hints: ['Les nombres s’alignent à droite, le texte à gauche.'],
  solution: {
    explanation:
      'B4 contenait le texte « 64 », ignoré par {fn:SUM}. Retapé en nombre, le total passe de {num:247} à {num:311}.',
    apply: [{ set: { B4: 64 } }],
  },
};
