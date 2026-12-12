import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6];

const PERSONNES: [string, string][] = [
  ['Martin', 'Léa'],
  ['Petit', 'Hugo'],
  ['Roux', 'Inès'],
  ['Morel', 'Paul'],
  ['Blanc', 'Sarah'],
];

const NOM = (r: number) => `=B${r}&" "&A${r}`;

export const nomComplet: Exercise = {
  type: 'formula',
  id: 'nom-complet',
  title: 'Prénom et nom',
  instructions:
    'En {cell:C2}, écris le prénom, un espace, puis le nom (« Léa Martin »). Recopie jusqu’en {cell:C6}.',
  sheet: {
    rows: 8,
    cols: 3,
    cells: {
      A1: h('Nom'),
      B1: h('Prénom'),
      C1: h('Nom complet'),
      ...Object.fromEntries(
        PERSONNES.flatMap(([n, p], i) => [
          [`A${i + 2}`, n],
          [`B${i + 2}`, p],
        ]),
      ),
    },
    columnWidths: { C: 130 },
    locked: ['A1:C1', 'A2:B6'],
  },
  target: 'C2:C6',
  expected: { formula: NOM(2) },
  rules: { perturb: [{ set: { A3: 'Durand' } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=B2&A2',
      message: 'Il manque l’espace : ajoute " " entre le prénom et le nom.',
    },
  ],
  hints: ['L’espace est un texte : {f:" "}.', '{f:=B2&" "&A2}'],
  solution: {
    explanation: `{f:${NOM(2)}}, ou {f:=CONCAT(B2," ",A2)}.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, NOM(r)])) }],
  },
};

const CODE = (r: number) => `=CONCAT(A${r},"-",B${r},"-",C${r})`;

export const codeArticle: Exercise = {
  type: 'formula',
  id: 'code-article',
  title: 'Un code article',
  instructions:
    'En {cell:D2}, construis le code article : famille, tiret, couleur, tiret, taille (« TS-BLEU-M »). Recopie jusqu’en {cell:D6}.',
  sheet: {
    rows: 8,
    cols: 4,
    cells: {
      A1: h('Famille'),
      B1: h('Couleur'),
      C1: h('Taille'),
      D1: h('Code'),
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, ['TS', 'PU', 'TS', 'CH', 'PU'][i]!],
          [`B${r}`, ['BLEU', 'ROUGE', 'NOIR', 'BLANC', 'VERT'][i]!],
          [`C${r}`, ['M', 'L', 'S', 'XL', 'M'][i]!],
        ]),
      ),
    },
    columnWidths: { D: 130 },
    locked: ['A1:D1', 'A2:C6'],
  },
  target: 'D2:D6',
  expected: { formula: CODE(2) },
  rules: { perturb: [{ set: { C2: 'XS', A4: 'PA' } }] },
  hints: ['{f:=CONCAT(A2,"-",B2,"-",C2)}, ou avec & : {f:=A2&"-"&B2&"-"&C2}.'],
  solution: {
    explanation: `{f:${CODE(2)}} donne « TS-BLEU-M ».`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`D${r}`, CODE(r)])) }],
  },
};

export const prixFormat: Exercise = {
  type: 'quiz',
  id: 'prix-format',
  title: 'Un nombre dans un texte',
  question: '{cell:B2} contient {num:12.5} au format monétaire. Que donne {f:="Prix : "&B2} ?',
  choices: [
    {
      id: 'a',
      label: '« Prix : {num:12.5} € », comme affiché dans B2',
      feedback: 'Le format reste dans la cellule B2 : il ne suit pas la valeur.',
    },
    { id: 'b', label: '« Prix : {num:12.5} »' },
    { id: 'c', label: '{err:VALUE}', feedback: '& accepte les nombres et les convertit en texte.' },
  ],
  correct: ['b'],
  hints: ['Le format change l’affichage de B2, pas sa valeur.'],
  solution: {
    explanation:
      '& colle la valeur, pas l’affichage : « Prix : {num:12.5} », sans les décimales ni le symbole €. Écris l’unité toi-même, ou utilise la fonction TEXTE quand elle sera disponible.',
  },
};

const COMP = (r: number) => `=TEXTJOIN(", ",TRUE,B${r}:E${r})`;

export const competences: Exercise = {
  type: 'formula',
  id: 'competences',
  title: 'La liste des compétences',
  instructions:
    'En {cell:F2}, avec {fn:TEXTJOIN}, liste les compétences de {cell:B2:E2} séparées par une virgule et un espace, sans laisser de séparateur pour les cases vides. Recopie jusqu’en {cell:F5}.',
  sheet: {
    rows: 7,
    cols: 6,
    cells: {
      A1: h('Salarié'),
      B1: h('Comp. 1'),
      C1: h('Comp. 2'),
      D1: h('Comp. 3'),
      E1: h('Comp. 4'),
      F1: h('Compétences'),
      A2: 'Léa',
      B2: 'Excel',
      C2: 'Word',
      E2: 'Anglais',
      A3: 'Hugo',
      C3: 'PowerPoint',
      A4: 'Inès',
      B4: 'Excel',
      C4: 'Access',
      D4: 'SQL',
      E4: 'Python',
      A5: 'Paul',
      D5: 'Espagnol',
      E5: 'Word',
    },
    columnWidths: { F: 220 },
    locked: ['A1:F1', 'A2:E5'],
  },
  target: 'F2:F5',
  expected: { formula: COMP(2) },
  rules: { requireFunctions: ['TEXTJOIN'], perturb: [{ set: { D2: 'Allemand', C3: '' } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=TEXTJOIN(", ",FALSE,B2:E2)',
      message:
        'Avec {bool:false}, les cases vides gardent leur séparateur. Mets {bool:true} pour les ignorer.',
    },
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=TEXTJOIN(",",TRUE,B2:E2)',
      message: 'Le séparateur demandé est une virgule suivie d’un espace : ", ".',
    },
  ],
  hints: ['{bool:true} en 2e argument ignore les cases vides.', '{f:=TEXTJOIN(", ",TRUE,B2:E2)}'],
  solution: {
    explanation: `{f:${COMP(2)}} donne « Excel, Word, Anglais » pour Léa.`,
    apply: [{ set: Object.fromEntries([2, 3, 4, 5].map((r) => [`F${r}`, COMP(r)])) }],
  },
};

export const vides: Exercise = {
  type: 'quiz',
  id: 'vides',
  title: 'CONCAT et les plages',
  question:
    '{cell:A1} contient « Ma », {cell:B1} est vide, {cell:C1} contient « tin ». Que donne {f:=CONCAT(A1:C1)} ?',
  choices: [
    { id: 'a', label: '« Matin »' },
    { id: 'b', label: '« Ma tin »', feedback: 'Une cellule vide n’ajoute rien, pas même un espace.' },
    {
      id: 'c',
      label: '{err:VALUE}',
      feedback: '{fn:CONCAT} accepte les plages et colle toutes leurs cellules.',
    },
  ],
  correct: ['a'],
  hints: ['Que vaut une cellule vide transformée en texte ?'],
  solution: {
    explanation: '{fn:CONCAT} colle les cellules de la plage ; la vide n’ajoute rien : « Matin ».',
  },
};

const MAIL = (r: number) => `=B${r}&"."&A${r}&"@"&$F$1`;

export const adresseMail: Exercise = {
  type: 'challenge',
  id: 'adresse-mail',
  title: 'Cas réel : les adresses e-mail',
  context:
    'Les adresses de l’entreprise s’écrivent prénom.nom@domaine, en minuscules. Le domaine est en {cell:F1}.',
  sheet: {
    rows: 8,
    cols: 6,
    cells: {
      A1: h('Nom'),
      B1: h('Prénom'),
      C1: h('E-mail'),
      E1: h('Domaine'),
      F1: 'exemple.fr',
      ...Object.fromEntries(
        [
          ['martin', 'lea'],
          ['petit', 'hugo'],
          ['roux', 'ines'],
          ['morel', 'paul'],
          ['blanc', 'sarah'],
        ].flatMap(([n, p], i) => [
          [`A${i + 2}`, n],
          [`B${i + 2}`, p],
        ]),
      ),
      A8: h('Liste'),
    },
    columnWidths: { C: 200, F: 100 },
    locked: ['A1:C1', 'A2:B6', 'E1:F1', 'A8'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:C2:C6}, construis l’adresse de chaque salarié (« lea.martin@exemple.fr »).',
      target: 'C2:C6',
      expected: { formula: MAIL(2) },
      rules: { perturb: [{ set: { F1: 'societe.com' } }] },
      hints: ['Prénom, point, nom, arobase, domaine.', '{f:=B2&"."&A2&"@"&$F$1}'],
    },
    {
      kind: 'formula',
      instructions:
        'En {cell:B8}, avec {fn:TEXTJOIN}, liste toutes les adresses de {cell:C2:C6} séparées par un point-virgule suivi d’un espace, pour les coller dans un logiciel de messagerie.',
      target: 'B8',
      expected: { formula: '=TEXTJOIN("; ",TRUE,C2:C6)' },
      rules: { requireFunctions: ['TEXTJOIN'] },
      hints: ['{f:=TEXTJOIN("; ",TRUE,C2:C6)}'],
    },
  ],
  hints: ['Le domaine ne bouge pas quand tu recopies : {f:$F$1}.'],
  solution: {
    explanation: `{f:${MAIL(2)}}, puis {f:=TEXTJOIN("; ",TRUE,C2:C6)}.`,
    apply: [
      {
        set: {
          ...Object.fromEntries(R.map((r) => [`C${r}`, MAIL(r)])),
          B8: '=TEXTJOIN("; ",TRUE,C2:C6)',
        },
      },
    ],
  },
};
