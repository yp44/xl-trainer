import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6];

export const longueurs: Exercise = {
  type: 'formula',
  id: 'longueurs',
  title: 'La longueur des libellés',
  instructions:
    'Un logiciel n’accepte pas les libellés de plus de 20 caractères. En {cell:B2}, avec {fn:LEN}, compte les caractères du libellé, puis recopie jusqu’en {cell:B6}.',
  sheet: {
    rows: 8,
    cols: 2,
    cells: {
      A1: h('Libellé'),
      B1: h('Caractères'),
      ...Object.fromEntries(
        R.map((r, i) => [
          `A${r}`,
          [
            'Stylo bille bleu',
            'Cahier grand format 96 pages',
            'Règle 30 cm',
            'Agrafeuse de bureau',
            'Classeur à levier A4',
          ][i]!,
        ]),
      ),
    },
    columnWidths: { A: 230, B: 100 },
    locked: ['A1:B1', 'A2:A6'],
  },
  target: 'B2:B6',
  expected: { formula: '=LEN(A2)' },
  rules: { requireFunctions: ['LEN'], perturb: [{ set: { A3: ' Gomme ' } }] },
  hints: ['{f:=LEN(A2)}'],
  solution: {
    explanation: '{f:=LEN(A2)} : « Cahier grand format 96 pages » fait 28 caractères, espaces compris.',
    apply: [{ set: Object.fromEntries(R.map((r) => [`B${r}`, `=LEN(A${r})`])) }],
  },
};

export const telephoneValide: Exercise = {
  type: 'formula',
  id: 'telephone-valide',
  title: 'Un numéro complet ?',
  instructions:
    'Un numéro de téléphone saisi sans espace doit compter 10 caractères. En {cell:B2}, avec {fn:IF} et {fn:LEN}, affiche « OK » s’il en compte 10, sinon « À vérifier ». Recopie jusqu’en {cell:B6}.',
  sheet: {
    rows: 8,
    cols: 2,
    cells: {
      A1: h('Téléphone'),
      B1: h('Contrôle'),
      ...Object.fromEntries(
        R.map((r, i) => [
          `A${r}`,
          ['0612345678', '061234567', '0145678901', '06 12 34 56', '07987654321'][i]!,
        ]),
      ),
    },
    formats: { 'A2:A6': 'text' },
    columnWidths: { A: 120, B: 100 },
    locked: ['A1:B1', 'A2:A6'],
  },
  target: 'B2:B6',
  expected: { formula: '=IF(LEN(A2)=10,"OK","À vérifier")' },
  rules: { requireFunctions: ['LEN'], perturb: [{ set: { A3: '0611223344' } }] },
  hints: ['{f:LEN(A2)=10} est le test.', '{f:=IF(LEN(A2)=10,"OK","À vérifier")}'],
  solution: {
    explanation:
      '{f:=IF(LEN(A2)=10,"OK","À vérifier")} : « 06 12 34 56 » compte 11 caractères avec ses espaces, mais il lui manque des chiffres.',
    apply: [{ set: Object.fromEntries(R.map((r) => [`B${r}`, `=IF(LEN(A${r})=10,"OK","À vérifier")`])) }],
  },
};

export const longueurNombre: Exercise = {
  type: 'quiz',
  id: 'longueur-nombre',
  title: 'La longueur d’un nombre',
  question: '{cell:A1} contient {num:12.5}, au format monétaire. Que renvoie {f:=LEN(A1)} ?',
  choices: [
    { id: 'a', label: '{num:4}' },
    { id: 'b', label: '{num:7}', feedback: '{fn:LEN} compte la valeur, pas l’affichage avec le symbole €.' },
    { id: 'c', label: '{err:VALUE}', feedback: '{fn:LEN} accepte les nombres.' },
  ],
  correct: ['a'],
  hints: ['Le format change-t-il la valeur ?'],
  solution: {
    explanation: 'La valeur est {num:12.5} : 4 caractères. Le format monétaire n’est que de l’affichage.',
  },
};

const NOMS = ['  Martin', 'Petit  ', 'Roux   Inès', ' Morel  Paul ', 'Blanc'];

export const nettoyer: Exercise = {
  type: 'formula',
  id: 'nettoyer',
  title: 'Nettoyer une liste',
  instructions:
    'La liste de la colonne A contient des espaces en trop. En {cell:B2}, avec {fn:TRIM}, nettoie le texte, puis recopie jusqu’en {cell:B6}.',
  sheet: {
    rows: 8,
    cols: 2,
    cells: { A1: h('Saisie'), B1: h('Nettoyé'), ...Object.fromEntries(R.map((r, i) => [`A${r}`, NOMS[i]!])) },
    columnWidths: { A: 140, B: 140 },
    locked: ['A1:B1', 'A2:A6'],
  },
  target: 'B2:B6',
  expected: { formula: '=TRIM(A2)' },
  rules: { requireFunctions: ['TRIM'], perturb: [{ set: { A6: ' Blanc ' } }] },
  hints: ['{f:=TRIM(A2)}'],
  solution: {
    explanation: '{f:=TRIM(A2)} : « ␣Morel␣␣Paul␣ » devient « Morel Paul ».',
    apply: [{ set: Object.fromEntries(R.map((r) => [`B${r}`, `=TRIM(A${r})`])) }],
  },
};

export const resultatTrim: Exercise = {
  type: 'quiz',
  id: 'resultat-trim',
  title: 'Les espaces du milieu',
  question: '{cell:A1} contient « ␣Jean␣␣␣Dupont␣ » (␣ représente un espace). Que renvoie {f:=TRIM(A1)} ?',
  choices: [
    {
      id: 'a',
      label: '« Jean␣␣␣Dupont »',
      feedback: '{fn:TRIM} réduit aussi les espaces multiples à l’intérieur.',
    },
    { id: 'b', label: '« JeanDupont »', feedback: '{fn:TRIM} garde un espace entre les mots.' },
    { id: 'c', label: '« Jean␣Dupont »' },
  ],
  correct: ['c'],
  hints: ['{fn:TRIM} ne supprime pas tous les espaces.'],
  solution: {
    explanation:
      'Les espaces du début et de la fin disparaissent, et les trois du milieu deviennent un seul.',
  },
};

export const espacesEnTrop: Exercise = {
  type: 'challenge',
  id: 'espaces-en-trop',
  title: 'Cas réel : mesurer le ménage',
  context: 'Avant de nettoyer un fichier clients, on veut savoir combien d’espaces en trop il contient.',
  sheet: {
    rows: 9,
    cols: 3,
    cells: {
      A1: h('Client'),
      B1: h('Espaces en trop'),
      ...Object.fromEntries(
        R.map((r, i) => [
          `A${r}`,
          ['Café  du Port', ' Brico+', 'Dupont SA  ', 'Épicerie   Max', 'Atelier Lune'][i]!,
        ]),
      ),
      A8: h('Total'),
    },
    columnWidths: { A: 150, B: 130 },
    locked: ['A1:B1', 'A2:A6', 'A8'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:B2:B6}, calcule le nombre d’espaces en trop : la longueur du texte moins celle du texte nettoyé.',
      target: 'B2:B6',
      expected: { formula: '=LEN(A2)-LEN(TRIM(A2))' },
      rules: { perturb: [{ set: { A6: '  Atelier  Lune  ' } }] },
      hints: [
        'La différence de longueur avant et après {fn:TRIM} compte les espaces en trop.',
        '{f:=LEN(A2)-LEN(TRIM(A2))}',
      ],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:B8}, calcule le total des espaces en trop.',
      target: 'B8',
      expected: { formula: '=SUM(B2:B6)' },
      hints: ['{f:=SUM(B2:B6)}'],
    },
  ],
  hints: ['{fn:TRIM} enlève les espaces en trop ; la différence de longueur les compte.'],
  solution: {
    explanation: '{f:=LEN(A2)-LEN(TRIM(A2))} donne 1, 1, 2, 2 et 0 : 6 espaces en trop au total.',
    apply: [
      {
        set: {
          ...Object.fromEntries(R.map((r) => [`B${r}`, `=LEN(A${r})-LEN(TRIM(A${r}))`])),
          B8: '=SUM(B2:B6)',
        },
      },
    ],
  },
};
