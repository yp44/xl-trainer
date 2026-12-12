import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6];

const SAISIR = (r: number) => `=IF(ISBLANK(C${r}),"À saisir","OK")`;

export const aSaisir: Exercise = {
  type: 'formula',
  id: 'a-saisir',
  title: 'Les montants manquants',
  instructions:
    'En {cell:D2}, avec {fn:ISBLANK}, affiche « À saisir » si le montant de la colonne C est vide, sinon « OK ». Recopie jusqu’en {cell:D6}.',
  sheet: {
    rows: 8,
    cols: 4,
    cells: {
      A1: h('Note de frais'),
      B1: h('Salarié'),
      C1: h('Montant'),
      D1: h('Contrôle'),
      ...Object.fromEntries(
        R.flatMap((r, i) => [
          [`A${r}`, `NF-${41 + i}`],
          [`B${r}`, ['Léa', 'Hugo', 'Inès', 'Paul', 'Sarah'][i]!],
        ]),
      ),
      C2: { v: 45.5, format: 'currency' },
      C4: { v: 0, format: 'currency' },
      C5: { v: 120, format: 'currency' },
    },
    columnWidths: { A: 110 },
    locked: ['A1:D1', 'A2:C6'],
  },
  target: 'D2:D6',
  expected: { formula: SAISIR(2) },
  rules: { requireFunctions: ['ISBLANK'], perturb: [{ set: { C3: 10 } }] },
  hints: ['{fn:ISBLANK} renvoie {bool:true} pour une cellule vide.', '{f:=IF(ISBLANK(C2),"À saisir","OK")}'],
  solution: {
    explanation: `{f:${SAISIR(2)}} : NF-42 et NF-45 sont à saisir. Le montant {num:0} de NF-43 n’est pas vide.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`D${r}`, SAISIR(r)])) }],
  },
};

export const videOuPas: Exercise = {
  type: 'quiz',
  id: 'vide-ou-pas',
  title: 'Vide ou pas vide ?',
  question:
    '{cell:B1} contient la formule {f:=IF(A1>0,A1,"")} et A1 vaut 0 : B1 paraît vide. Que renvoie {f:=ISBLANK(B1)} ?',
  choices: [
    {
      id: 'a',
      label: '{bool:true}',
      feedback: 'B1 contient une formule : elle n’est pas vide, même si elle n’affiche rien.',
    },
    { id: 'b', label: '{bool:false}' },
    { id: 'c', label: '{err:VALUE}', feedback: '{fn:ISBLANK} ne renvoie jamais d’erreur.' },
  ],
  correct: ['b'],
  hints: ['Une cellule qui contient une formule est-elle vide ?'],
  solution: {
    explanation:
      '{fn:ISBLANK} ne renvoie {bool:true} que pour une cellule réellement vide. Pour traiter "" comme vide, teste {f:=B1=""}.',
  },
};

const TYPE = (r: number) => `=IF(ISNUMBER(A${r}),"Nombre",IF(ISTEXT(A${r}),"Texte","Autre"))`;

export const verifierType: Exercise = {
  type: 'formula',
  id: 'verifier-type',
  title: 'Nombre ou texte ?',
  instructions:
    'Un import mélange des nombres et des textes. En {cell:B2}, avec {fn:ISNUMBER} et {fn:ISTEXT}, affiche « Nombre », « Texte », ou « Autre » pour le reste (vide, booléen, erreur). Recopie jusqu’en {cell:B7}.',
  sheet: {
    rows: 9,
    cols: 2,
    cells: {
      A1: h('Valeur importée'),
      B1: h('Type'),
      A2: 125,
      A3: { v: '125', format: 'text' },
      A4: 'Paris',
      A5: { v: '2026-03-15', format: 'date' },
      A6: true,
    },
    columnWidths: { A: 130, B: 100 },
    locked: ['A1:B1', 'A2:A7'],
  },
  target: 'B2:B7',
  expected: { formula: TYPE(2) },
  rules: { requireFunctions: ['ISNUMBER', 'ISTEXT'], perturb: [{ set: { A7: 'x' } }] },
  hints: [
    'Imbrique deux {fn:IF} : d’abord le test du nombre, puis celui du texte.',
    '{f:=IF(ISNUMBER(A2),"Nombre",IF(ISTEXT(A2),"Texte","Autre"))}',
  ],
  solution: {
    explanation: `{f:${TYPE(2)}} : « 125 » saisi en texte n’est pas un nombre ; la date est un nombre ; {bool:true} et la cellule vide donnent « Autre ».`,
    apply: [{ set: Object.fromEntries([2, 3, 4, 5, 6, 7].map((r) => [`B${r}`, TYPE(r)])) }],
  },
};

export const nombreTexte: Exercise = {
  type: 'quiz',
  id: 'erreur-ou-na',
  title: 'ESTERREUR ou ESTNA ?',
  question: '{cell:A1} contient {f:=1/0}. Que renvoient {f:=ISERROR(A1)} et {f:=ISNA(A1)} ?',
  choices: [
    { id: 'a', label: '{bool:true} et {bool:true}', feedback: '{fn:ISNA} ne reconnaît que {err:NA}.' },
    { id: 'b', label: '{bool:true} et {bool:false}' },
    { id: 'c', label: '{bool:false} et {bool:false}', feedback: '{err:DIV0} est bien une erreur.' },
  ],
  correct: ['b'],
  hints: ['{f:=1/0} donne {err:DIV0}.'],
  solution: {
    explanation: '{err:DIV0} est une erreur ({fn:ISERROR} vrai) mais pas {err:NA} ({fn:ISNA} faux).',
  },
};

const CTRL = (r: number) => `=IF(ISNA(XLOOKUP(A${r},$E$2:$E$5,$E$2:$E$5)),"Inconnu","OK")`;

export const controleImport: Exercise = {
  type: 'challenge',
  id: 'controle-import',
  title: 'Cas réel : contrôler un import',
  context: 'Avant d’intégrer un fichier de commandes, on vérifie les codes clients et les quantités.',
  sheet: {
    rows: 8,
    cols: 5,
    cells: {
      A1: h('Client'),
      B1: h('Quantité'),
      C1: h('Contrôle'),
      E1: h('Clients connus'),
      E2: 'CL-01',
      E3: 'CL-02',
      E4: 'CL-03',
      E5: 'CL-04',
      A2: 'CL-02',
      A3: 'CL-07',
      A4: 'CL-04',
      A5: 'CL-01',
      A6: 'CL-09',
      B2: 5,
      B3: 12,
      B4: { v: '8', format: 'text' },
      B5: 3,
      B6: 1,
      A7: h('Quantités'),
    },
    columnWidths: { C: 100, E: 120 },
    locked: ['A1:C1', 'A2:B6', 'E1:E5', 'A7'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:C2:C6}, affiche « Inconnu » si le client n’existe pas dans {cell:E2:E5}, sinon « OK ». Utilise {fn:ISNA} sur une recherche.',
      target: 'C2:C6',
      expected: { formula: CTRL(2) },
      rules: { requireFunctions: ['ISNA'], perturb: [{ set: { A2: 'CL-08' } }] },
      hints: [
        'Une recherche qui échoue renvoie {err:NA}.',
        '{f:=IF(ISNA(XLOOKUP(A2,$E$2:$E$5,$E$2:$E$5)),"Inconnu","OK")}, ou avec {f:MATCH(A2,$E$2:$E$5,0)}.',
      ],
    },
    {
      kind: 'formula',
      instructions:
        'En {cell:B7}, avec {fn:SUMPRODUCT} et {fn:ISNUMBER}, compte les quantités de {cell:B2:B6} qui sont de vrais nombres.',
      target: 'B7',
      expected: { formula: '=SUMPRODUCT(--ISNUMBER(B2:B6))' },
      rules: { requireFunctions: ['ISNUMBER'], perturb: [{ set: { B5: { v: '3', format: 'text' } } }] },
      hints: ['{f:=ISNUMBER(B2:B6)} donne une liste de booléens ; -- les convertit en 1 et 0.'],
    },
  ],
  hints: ['Les fonctions EST ne renvoient jamais d’erreur : elles servent à tester.'],
  solution: {
    explanation: `{f:${CTRL(2)}} signale CL-07 et CL-09. {f:=SUMPRODUCT(--ISNUMBER(B2:B6))} donne {num:4} : le « 8 » importé est du texte. {f:=COUNT(B2:B6)} donne aussi {num:4}.`,
    apply: [
      {
        set: {
          ...Object.fromEntries(R.map((r) => [`C${r}`, CTRL(r)])),
          B7: '=SUMPRODUCT(--ISNUMBER(B2:B6))',
        },
      },
    ],
  },
};
