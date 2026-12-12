import type { Exercise } from '@sdk/exercises';
import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const ELEVES = ['Alice', 'Bilal', 'Chloé', 'David', 'Emma', 'Farid', 'Inès', 'Hugo'];
const NOTES: (CellSpec | null)[] = [14, 'absent', 9.5, null, 0, 12, 'absent', 11];

function classe(extra: Record<string, CellSpec>): SheetSpec {
  const cells: Record<string, CellSpec> = {
    A1: h('Élève'),
    B1: h('Note'),
    D1: h('Notés'),
    D2: h('Inscrits'),
    D3: h('Sans note'),
    ...extra,
  };
  ELEVES.forEach((e, i) => {
    cells[`A${i + 2}`] = e;
    const n = NOTES[i];
    if (n !== null && n !== undefined) cells[`B${i + 2}`] = n;
  });
  return { rows: 11, cols: 6, cells, columnWidths: { D: 100 }, locked: ['A1:B9', 'D1:D3'] };
}

export const notes: Exercise = {
  type: 'formula',
  id: 'eleves-notes',
  title: 'Combien d’élèves notés ?',
  instructions: 'En {cell:E1}, compte les élèves qui ont une note (un nombre) dans {cell:B2:B9}.',
  sheet: classe({}),
  target: 'E1',
  expected: { formula: '=COUNT(B2:B9)' },
  rules: { perturb: [{ set: { B3: 7 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=COUNTA(B2:B9)',
      message: '{fn:COUNTA} compte aussi les « absent » : il faut compter les nombres seulement.',
    },
  ],
  hints: ['La fonction qui compte les nombres est {fn:COUNT}.'],
  solution: {
    explanation:
      '{f:=COUNT(B2:B9)} donne {num:5} : le 0 d’Emma est un nombre, les « absent » et la case vide ne comptent pas.',
    apply: [{ set: { E1: '=COUNT(B2:B9)' } }],
  },
};

export const inscrits: Exercise = {
  type: 'formula',
  id: 'eleves-inscrits',
  title: 'Combien d’inscrits ?',
  instructions: 'En {cell:E2}, compte les élèves inscrits : les noms de {cell:A2:A9}.',
  sheet: classe({ E1: '=COUNT(B2:B9)' }),
  target: 'E2',
  expected: { formula: '=COUNTA(A2:A9)' },
  rules: { perturb: [{ set: { A9: '' } }] },
  hints: ['Les noms sont du texte : {fn:COUNT} ne les compterait pas.', 'Utilise {fn:COUNTA}.'],
  solution: {
    explanation: '{f:=COUNTA(A2:A9)} compte les {num:8} noms.',
    apply: [{ set: { E2: '=COUNTA(A2:A9)' } }],
  },
};

export const sansNote: Exercise = {
  type: 'formula',
  id: 'sans-note',
  title: 'Les cases vides',
  instructions: 'En {cell:E3}, compte les cases vides de {cell:B2:B9}.',
  sheet: classe({ E1: '=COUNT(B2:B9)', E2: '=COUNTA(A2:A9)' }),
  target: 'E3',
  expected: { formula: '=COUNTBLANK(B2:B9)' },
  rules: { perturb: [{ set: { B6: '' } }] },
  hints: ['{fn:COUNTBLANK} prend une seule plage.'],
  solution: {
    explanation: '{f:=COUNTBLANK(B2:B9)} donne {num:1} : seule la note de David manque.',
    apply: [{ set: { E3: '=COUNTBLANK(B2:B9)' } }],
  },
};

export const texteVide: Exercise = {
  type: 'quiz',
  id: 'texte-vide',
  title: 'Une cellule qui a l’air vide',
  question:
    '{cell:B1} contient {f:=IF(A1>100,A1,"")} et affiche une cellule vide ; {cell:B2} et {cell:B3} contiennent 4 et 7. Que renvoie {f:=COUNTA(B1:B3)} ?',
  sheet: { rows: 4, cols: 3, cells: { A1: 50, B1: '=IF(A1>100,A1,"")', B2: 4, B3: 7 }, locked: ['A1:B3'] },
  choices: [
    {
      id: 'a',
      label: '{num:2}',
      feedback: 'B1 contient une formule : pour {fn:COUNTA}, elle n’est pas vide.',
    },
    { id: 'b', label: '{num:3}' },
    { id: 'c', label: '{num:0}' },
  ],
  correct: ['b'],
  hints: ['B1 affiche du vide, mais contient-elle quelque chose ?'],
  solution: {
    explanation:
      'B1 contient une formule qui renvoie un texte vide : {fn:COUNTA} la compte. {f:=COUNT(B1:B3)} donnerait {num:2}.',
  },
};

export const sondage: Exercise = {
  type: 'challenge',
  id: 'sondage',
  title: 'Cas réel : le sondage',
  context:
    'Un sondage demande l’âge des participants. Certains ont répondu « NSP », d’autres n’ont rien répondu.',
  sheet: {
    rows: 12,
    cols: 5,
    cells: {
      A1: h('Participant'),
      B1: h('Âge'),
      ...Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`A${i + 2}`, `P${i + 1}`])),
      B2: 34,
      B3: 'NSP',
      B4: 51,
      B6: 27,
      B7: 45,
      B8: 'NSP',
      B9: 63,
      D1: h('Âges donnés'),
      D2: h('Sans réponse'),
    },
    columnWidths: { D: 110 },
    locked: ['A1:B10', 'D1:D2'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:E1}, compte les âges donnés (des nombres).',
      target: 'E1',
      expected: { formula: '=COUNT(B2:B10)' },
      rules: { perturb: [{ set: { B10: 40 } }] },
      hints: ['{fn:COUNT}'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:E2}, compte les participants qui n’ont rien répondu.',
      target: 'E2',
      expected: { formula: '=COUNTBLANK(B2:B10)' },
      rules: { perturb: [{ set: { B2: '', B10: 40 } }] },
      hints: ['{fn:COUNTBLANK}'],
    },
    {
      kind: 'answer',
      question: 'Combien de participants ont répondu « NSP » ?',
      answer: 2,
      hints: ['Inscrits − âges donnés − sans réponse.'],
    },
  ],
  hints: ['Chaque fonction compte autre chose.'],
  solution: {
    explanation:
      '{f:=COUNT(B2:B10)} donne 5, {f:=COUNTBLANK(B2:B10)} donne 2 (P4 et P9). Sur 9 participants, il reste 2 « NSP ».',
    apply: [{ set: { E1: '=COUNT(B2:B10)', E2: '=COUNTBLANK(B2:B10)' } }],
  },
};
