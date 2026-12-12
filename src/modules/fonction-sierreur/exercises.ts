import type { Exercise } from '@sdk/exercises';
import type { CellSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = [2, 3, 4, 5, 6];

export const panierMoyen: Exercise = {
  type: 'formula',
  id: 'panier-moyen',
  title: 'Un panier moyen sans erreur',
  instructions:
    'En {cell:D2}, calcule le panier moyen (CA ÷ nombre de ventes). Un vendeur sans vente doit afficher une cellule vide au lieu de {err:DIV0}. Recopie jusqu’en {cell:D6}.',
  sheet: {
    rows: 8,
    cols: 5,
    cells: {
      A1: h('Vendeur'),
      B1: h('CA'),
      C1: h('Ventes'),
      D1: h('Panier moyen'),
      ...Object.fromEntries(
        [
          ['Léa', 4200, 12],
          ['Hugo', 0, 0],
          ['Inès', 3150, 9],
          ['Paul', 980, 4],
          ['Sarah', 0, 0],
        ].flatMap(([v, ca, n], i) => [
          [`A${R[i]}`, v],
          [`B${R[i]}`, ca],
          [`C${R[i]}`, n],
        ]),
      ),
    },
    formats: { 'D2:D6': 'currency' },
    columnWidths: { D: 110 },
    locked: ['A1:D1', 'A2:C6'],
  },
  target: 'D2:D6',
  expected: { formula: '=IFERROR(B2/C2,"")' },
  rules: { perturb: [{ set: { B4: 0, C4: 0 } }, { set: { B3: 0, C3: 3 } }] },
  hints: ['Écris d’abord {f:=B2/C2}, puis entoure-la de {fn:IFERROR}.', 'Le texte vide s’écrit "".'],
  solution: {
    explanation: '{f:=IFERROR(B2/C2,"")} : Léa a un panier moyen de 350 €, Hugo et Sarah n’ont rien.',
    apply: [
      {
        set: Object.fromEntries(
          R.map((r) => [`D${r}`, { v: `=IFERROR(B${r}/C${r},"")`, format: 'currency' as const }]),
        ),
      },
    ],
  },
};

export const prixCatalogue: Exercise = {
  type: 'formula',
  id: 'prix-catalogue',
  title: 'Une référence inconnue',
  instructions:
    'En {cell:B2}, cherche le prix de la référence de A2 dans le catalogue {cell:E2:F6} avec {fn:XLOOKUP}, puis remplace avec {fn:IFNA} une référence absente par « Inconnue » : seule l’absence doit être remplacée. Recopie jusqu’en {cell:B6}.',
  sheet: {
    rows: 8,
    cols: 6,
    cells: {
      A1: h('Référence'),
      B1: h('Prix'),
      E1: h('Réf.'),
      F1: h('Prix'),
      A2: 'R-10',
      A3: 'R-42',
      A4: 'R-12',
      A5: 'R-99',
      A6: 'R-11',
      ...Object.fromEntries(
        [
          ['R-10', 12.5],
          ['R-11', 8],
          ['R-12', 21],
          ['R-13', 4.75],
          ['R-14', 16],
        ].flatMap(([r, p], i) => [
          [`E${i + 2}`, r],
          [`F${i + 2}`, { v: p, format: 'currency' as const }],
        ]),
      ),
    },
    formats: { 'B2:B6': 'currency' },
    locked: ['A1:B1', 'A2:A6', 'E1:F6'],
  },
  target: 'B2:B6',
  expected: { formula: '=IFNA(XLOOKUP(A2,$E$2:$E$6,$F$2:$F$6),"Inconnue")' },
  rules: { requireFunctions: ['XLOOKUP', 'IFNA'], perturb: [{ set: { A3: 'R-13' } }] },
  hints: [
    'La recherche : {f:XLOOKUP(A2,$E$2:$E$6,$F$2:$F$6)}.',
    '« Seule l’absence » : c’est {err:NA} qu’il faut remplacer, avec {fn:IFNA}.',
  ],
  solution: {
    explanation:
      '{f:=IFNA(XLOOKUP(A2,$E$2:$E$6,$F$2:$F$6),"Inconnue")}. Le 4e argument de {fn:XLOOKUP}, {f:=XLOOKUP(A2,$E$2:$E$6,$F$2:$F$6,"Inconnue")}, donnerait le même résultat, mais ici on s’entraîne à {fn:IFNA}.',
    apply: [
      {
        set: Object.fromEntries(
          R.map((r) => [
            `B${r}`,
            { v: `=IFNA(XLOOKUP(A${r},$E$2:$E$6,$F$2:$F$6),"Inconnue")`, format: 'currency' as const },
          ]),
        ),
      },
    ],
  },
};

export const fauteCachee: Exercise = {
  type: 'quiz',
  id: 'faute-cachee',
  title: 'Une faute cachée',
  question: 'Que renvoie {f:=IFERROR(SUMM(B2:B9),0)}, avec une faute de frappe dans le nom de la fonction ?',
  choices: [
    { id: 'a', label: '{err:NAME}', feedback: '{fn:IFERROR} remplace toutes les erreurs, celle-ci aussi.' },
    { id: 'b', label: '{num:0}' },
    { id: 'c', label: 'La somme de B2:B9', feedback: 'Excel ne corrige pas la faute de frappe.' },
  ],
  correct: ['b'],
  hints: ['Quelle erreur la faute produit-elle, et que fait {fn:IFERROR} des erreurs ?'],
  solution: {
    explanation:
      'La faute donne {err:NAME}, que {fn:IFERROR} remplace par 0 : le résultat est faux sans que rien ne le signale.',
  },
};

export const naSeulement: Exercise = {
  type: 'quiz',
  id: 'na-seulement',
  title: 'SI.NON.DISP et les autres erreurs',
  question: 'Que renvoie {f:=IFNA(1/0,"x")} ?',
  choices: [
    { id: 'a', label: '« x »', feedback: '{fn:IFNA} ne remplace que {err:NA}.' },
    { id: 'b', label: '{err:DIV0}' },
    { id: 'c', label: '{err:NA}' },
  ],
  correct: ['b'],
  hints: ['1/0 donne quelle erreur ?'],
  solution: {
    explanation: '1/0 donne {err:DIV0}, que {fn:IFNA} laisse passer : seule {err:NA} est remplacée.',
  },
};

export const tauxReussite: Exercise = {
  type: 'challenge',
  id: 'taux-reussite',
  title: 'Cas réel : le taux de réussite',
  context: 'Chaque atelier a des inscrits et des reçus. Certains ateliers n’ont encore aucun inscrit.',
  sheet: {
    rows: 8,
    cols: 5,
    cells: {
      A1: h('Atelier'),
      B1: h('Inscrits'),
      C1: h('Reçus'),
      D1: h('Taux'),
      ...Object.fromEntries(
        [
          ['Excel', 20, 17],
          ['Word', 0, 0],
          ['Photo', 12, 9],
          ['Vidéo', 8, 8],
          ['Web', 0, 0],
        ].flatMap(([a, i, r], k) => [
          [`A${k + 2}`, a],
          [`B${k + 2}`, i],
          [`C${k + 2}`, r],
        ]),
      ),
    },
    formats: { 'D2:D6': 'percent' },
    locked: ['A1:D1', 'A2:C6'],
  },
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:D2:D6}, calcule le taux de réussite (reçus ÷ inscrits), et affiche « - » pour un atelier sans inscrit.',
      target: 'D2:D6',
      expected: { formula: '=IFERROR(C2/B2,"-")' },
      rules: { perturb: [{ set: { B3: 5, C3: 4 } }, { set: { B3: 5, C3: 0 } }] },
      hints: ['{f:=IFERROR(C2/B2,"-")}'],
    },
    {
      kind: 'answer',
      question: 'Quel est le taux de réussite de l’atelier Photo, en % (écris seulement le nombre) ?',
      answer: 75,
      hints: ['9 ÷ 12.'],
    },
  ],
  hints: ['Diviser par 0 donne {err:DIV0}.'],
  solution: {
    explanation: '{f:=IFERROR(C2/B2,"-")} : Excel 85 %, Photo 75 %, Vidéo 100 %, et « - » pour Word et Web.',
    apply: [
      {
        set: Object.fromEntries(
          [2, 3, 4, 5, 6].map((r) => [
            `D${r}`,
            { v: `=IFERROR(C${r}/B${r},"-")`, format: 'percent' as const },
          ]),
        ),
      },
    ],
  },
};
