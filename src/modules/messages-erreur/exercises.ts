import type { Exercise } from '@sdk/exercises';
import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

export const quelleErreur: Exercise = {
  type: 'quiz',
  id: 'quelle-erreur',
  title: 'Une faute de frappe',
  question:
    'Tu tapes {f:=SUMM(A1:A3)} : le nom de la fonction est mal orthographié. Quelle erreur affiche Excel ?',
  choices: [
    { id: 'a', label: '{err:NAME}' },
    {
      id: 'b',
      label: '{err:VALUE}',
      feedback: 'Excel ne va pas jusqu’au calcul : il ne reconnaît pas le nom de la fonction.',
    },
    {
      id: 'c',
      label: '{err:REF}',
      feedback: 'La plage A1:A3 existe bien : c’est le nom de la fonction qui pose problème.',
    },
  ],
  correct: ['a'],
  hints: ['Excel ne connaît aucune fonction de ce nom.'],
  solution: {
    explanation: 'Un nom de fonction inconnu donne {err:NAME}. Corrige l’orthographe : {f:=SUM(A1:A3)}.',
  },
};

const depenses = (extra: Record<string, CellSpec>, locked: string[] = []): SheetSpec => ({
  rows: 9,
  cols: 4,
  cells: {
    A1: h('Poste'),
    B1: h('Montant'),
    A2: 'Loyer',
    B2: 750,
    A3: 'Courses',
    B3: 380,
    A4: 'Transport',
    B4: 95,
    A5: 'Loisirs',
    B5: 120,
    A6: 'Énergie',
    B6: 85,
    A7: h('Total'),
    ...extra,
  },
  formats: { 'B2:B7': 'currency' },
  columnWidths: { B: 100 },
  locked: ['A1:B6', 'A7', ...locked],
});

export const reparerNom: Exercise = {
  type: 'formula',
  id: 'reparer-nom',
  title: 'Une fonction inconnue',
  instructions: '{cell:B7} affiche {err:NAME}. Corrige la formule pour obtenir le total des dépenses.',
  sheet: depenses({ B7: '=SUMM(B2:B6)' }),
  target: 'B7',
  expected: { formula: '=SUM(B2:B6)' },
  rules: { requireFunctions: ['SUM'], forbidHardcodedNumbers: true },
  hints: ['Regarde bien le nom de la fonction.', 'La formule est {f:=SUM(B2:B6)}.'],
  solution: {
    explanation: 'Le nom de la fonction était mal orthographié. {f:=SUM(B2:B6)} donne 1 430.',
    apply: [{ set: { B7: '=SUM(B2:B6)' } }],
  },
};

export const reparerCirculaire: Exercise = {
  type: 'formula',
  id: 'reparer-circulaire',
  title: 'Une référence circulaire',
  instructions:
    '{cell:B7} affiche 0 et le simulateur signale une référence circulaire. Corrige la formule pour qu’elle additionne seulement les dépenses.',
  sheet: depenses({ B7: '=SUM(B2:B7)' }),
  target: 'B7',
  expected: { formula: '=SUM(B2:B6)' },
  rules: { requireFunctions: ['SUM'], forbidHardcodedNumbers: true },
  hints: [
    'La plage de la somme contient B7, la cellule du total elle-même.',
    'La plage doit s’arrêter à la dernière dépense, en B6.',
  ],
  solution: {
    explanation: 'Le total ne doit pas s’inclure lui-même : {f:=SUM(B2:B6)} additionne B2 à B6.',
    apply: [{ set: { B7: '=SUM(B2:B6)' } }],
  },
};

export const reparerDiv0: Exercise = {
  type: 'formula',
  id: 'reparer-div0',
  title: 'Une division par une cellule vide',
  instructions:
    '{cell:C2} doit afficher la part du loyer dans le total de {cell:B7}, mais elle affiche {err:DIV0}. Corrige la formule de C2.',
  sheet: {
    ...depenses({ B7: '=SUM(B2:B6)', C1: h('Part'), C2: { v: '=B2/B8', format: 'percent' } }, ['B7', 'C1']),
    cols: 4,
  },
  target: 'C2',
  expected: { formula: '=B2/B7' },
  rules: { forbidHardcodedNumbers: true },
  hints: ['Par quelle cellule la formule divise-t-elle ? Que contient-elle ?', 'Le total est en B7.'],
  solution: {
    explanation: 'La formule divisait par B8, une cellule vide. {f:=B2/B7} donne la part du loyer : 52 %.',
    apply: [{ set: { C2: { v: '=B2/B7', format: 'percent' } } }],
  },
};

export const reparerValeur: Exercise = {
  type: 'manipulation',
  id: 'reparer-valeur',
  title: 'Un calcul avec du texte',
  instructions:
    '{cell:D4} affiche {err:VALUE}. Trouve la donnée qui pose problème et corrige-la : il y a 12 classeurs.',
  sheet: {
    rows: 8,
    cols: 5,
    cells: {
      A1: h('Produit'),
      B1: h('Quantité'),
      C1: h('Prix'),
      D1: h('Montant'),
      A2: 'Stylos',
      B2: 20,
      C2: 1.5,
      A3: 'Cahiers',
      B3: 8,
      C3: 3.2,
      A4: 'Classeurs',
      B4: 'douze',
      C4: 4.9,
      ...Object.fromEntries([2, 3, 4].map((r) => [`D${r}`, `=B${r}*C${r}`])),
    },
    formats: { 'C2:D4': 'currency' },
    locked: ['A1:D1', 'A2:A4', 'C2:D4'],
  },
  checks: [
    { kind: 'values', cells: { B4: 12, D4: 58.8 }, message: 'B4 doit contenir le nombre 12, pas du texte.' },
  ],
  hints: [
    'D4 multiplie B4 par C4. Que contient B4 ?',
    'On ne peut pas multiplier un texte : tape le nombre 12.',
  ],
  solution: {
    explanation: 'B4 contenait le texte « douze ». Avec le nombre 12, D4 calcule 12 × 4,90 = 58,80.',
    apply: [{ set: { B4: 12 } }],
  },
};

export const reparerRef: Exercise = {
  type: 'formula',
  id: 'reparer-ref',
  title: 'Une référence perdue',
  instructions:
    'La colonne qui contenait le taux de TVA a été supprimée : la formule de {cell:C2} est devenue {f:=B2*#REF!}. Le taux est maintenant en {cell:F1}. Corrige C2 pour calculer la TVA.',
  sheet: {
    rows: 5,
    cols: 6,
    cells: {
      A1: h('Article'),
      B1: h('Prix HT'),
      C1: h('TVA'),
      E1: h('Taux'),
      F1: { v: 0.2, format: 'percent' },
      A2: 'Chaise',
      B2: { v: 65, format: 'currency' },
      C2: { v: '=B2*#REF!', format: 'currency' },
    },
    locked: ['A1:F1', 'A2:B2'],
  },
  target: 'C2',
  expected: { formula: '=B2*F1' },
  rules: { forbidHardcodedNumbers: true, perturb: [{ set: { F1: 0.055 } }] },
  hints: [
    '{err:REF} remplace la référence perdue : remplace-le par la cellule du taux.',
    'La formule est {f:=B2*F1}.',
  ],
  solution: {
    explanation:
      '{err:REF} signale une référence vers une cellule qui n’existe plus. Il faut la remplacer : {f:=B2*F1} donne 13 €.',
    apply: [{ set: { C2: { v: '=B2*F1', format: 'currency' } } }],
  },
};

export const propagation: Exercise = {
  type: 'quiz',
  id: 'propagation',
  title: 'Une erreur qui se propage',
  question:
    '{cell:B2} affiche {err:DIV0}. {cell:C2} contient {f:=B2*2} et {cell:D2} contient {f:=C2+1}. Qu’affiche D2 ?',
  sheet: {
    rows: 3,
    cols: 5,
    cells: { A2: 0, B2: '=10/A2', C2: '=B2*2', D2: '=C2+1' },
    locked: ['A2:D2'],
  },
  choices: [
    { id: 'a', label: '{num:1}', feedback: 'Une erreur n’est pas remplacée par 0 : elle se transmet.' },
    { id: 'b', label: '{err:DIV0}' },
    { id: 'c', label: '{err:VALUE}', feedback: 'L’erreur se transmet telle quelle, sans changer de type.' },
  ],
  correct: ['b'],
  hints: ['Une formule qui utilise une cellule en erreur ne peut pas calculer.'],
  solution: {
    explanation:
      'L’erreur de B2 passe à C2, puis à D2 : les trois affichent {err:DIV0}. Il faut corriger B2.',
  },
};

export const debordement: Exercise = {
  type: 'quiz',
  id: 'debordement',
  title: 'Pas la place',
  question:
    '{cell:A1} contient {f:=SEQUENCE(5)}, qui doit remplir A1:A5, mais elle affiche {err:SPILL}. Comment la réparer ?',
  sheet: {
    rows: 6,
    cols: 3,
    cells: { A1: '=SEQUENCE(5)', A3: 'note' },
    locked: ['A1:A5'],
  },
  choices: [
    { id: 'a', label: 'Vider A3, qui bloque le résultat' },
    {
      id: 'b',
      label: 'Élargir la colonne A',
      feedback: 'La largeur n’y est pour rien : une cellule de A1:A5 est occupée.',
    },
    {
      id: 'c',
      label: 'Recopier la formule jusqu’en A5',
      feedback: 'Une seule formule remplit les cinq cellules : il faut leur laisser la place.',
    },
  ],
  correct: ['a'],
  hints: ['Regarde ce que contiennent les cellules de A1 à A5.'],
  solution: {
    explanation:
      'A3 contient du texte : le résultat ne peut pas déborder. Vide A3 et les nombres 1 à 5 s’affichent.',
  },
};

/** Budget with five errors to repair. */
const budget: SheetSpec = {
  rows: 10,
  cols: 6,
  cells: {
    A1: h('Poste'),
    B1: h('Prévu'),
    C1: h('Réel'),
    D1: h('Écart'),
    E1: h('Part du réel'),
    A2: 'Loyer',
    B2: 800,
    C2: 800,
    A3: 'Courses',
    B3: 400,
    C3: 'n.c.',
    A4: 'Transport',
    B4: 120,
    C4: 95,
    A5: 'Loisirs',
    B5: 150,
    C5: 175,
    A6: 'Énergie',
    B6: 90,
    C6: 85,
    A7: h('Total'),
    ...Object.fromEntries([2, 3, 4, 5, 6].map((r) => [`D${r}`, `=C${r}-B${r}`])),
    B7: '=SUMM(B2:B6)',
    C7: '=SUM(C2:C7)',
    D7: '=C7-#REF!',
    E2: '=C2/C8',
  },
  formats: { 'B2:D7': 'currency', 'E2:E6': 'percent' },
  columnWidths: { E: 110 },
  locked: ['A1:E1', 'A2:A7', 'B2:B6', 'C2', 'C4:C6', 'D2:D6'],
};

export const budgetErreurs: Exercise = {
  type: 'challenge',
  id: 'budget-erreurs',
  title: 'Défi : le budget aux cinq erreurs',
  context:
    'Ce budget compare les dépenses prévues et réelles. Il contient cinq erreurs : répare-les une par une.',
  sheet: budget,
  tasks: [
    {
      kind: 'manipulation',
      instructions:
        '{cell:D3} affiche {err:VALUE} : la dépense réelle de courses, 430 €, a été remplacée par un texte. Corrige {cell:C3}.',
      checks: [{ kind: 'values', cells: { C3: 430 }, message: 'C3 doit contenir le nombre 430.' }],
      hints: ['Tape 430 en C3.'],
    },
    {
      kind: 'formula',
      instructions: '{cell:B7} affiche {err:NAME}. Corrige le total prévu.',
      target: 'B7',
      expected: { formula: '=SUM(B2:B6)' },
      rules: { requireFunctions: ['SUM'] },
      hints: ['Le nom de la fonction est mal orthographié.'],
    },
    {
      kind: 'formula',
      instructions: '{cell:C7} crée une référence circulaire. Corrige le total réel.',
      target: 'C7',
      expected: { formula: '=SUM(C2:C6)' },
      rules: { requireFunctions: ['SUM'] },
      hints: ['La somme ne doit pas inclure C7.'],
    },
    {
      kind: 'formula',
      instructions: '{cell:D7} affiche {err:REF}. Corrige l’écart total : réel moins prévu.',
      target: 'D7',
      expected: { formula: '=C7-B7' },
      hints: ['Le prévu total est en B7.'],
    },
    {
      kind: 'formula',
      instructions: '{cell:E2} affiche {err:DIV0}. Corrige la part du loyer dans le total réel.',
      target: 'E2',
      expected: { formula: '=C2/C7' },
      hints: ['Le total réel est en C7, pas en C8.'],
    },
  ],
  hints: ['Commence par les erreurs à la source : une erreur se propage aux cellules qui l’utilisent.'],
  solution: {
    explanation:
      'C3 : 430. B7 : {f:=SUM(B2:B6)} (1 560). C7 : {f:=SUM(C2:C6)} (1 585). D7 : {f:=C7-B7} (25). E2 : {f:=C2/C7} (50 %).',
    apply: [{ set: { C3: 430, B7: '=SUM(B2:B6)', C7: '=SUM(C2:C6)', D7: '=C7-B7', E2: '=C2/C7' } }],
  },
};
