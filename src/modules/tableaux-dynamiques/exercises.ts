import type { Exercise } from '@sdk/exercises';
import { ventes } from './data';

export const regionsUniques: Exercise = {
  type: 'formula',
  id: 'regions-uniques',
  title: 'Les régions sans doublon',
  instructions: 'En {cell:F2}, écris une seule formule qui liste chaque région une seule fois.',
  sheet: ventes({ F1: { v: 'Régions', bold: true } }),
  target: 'F2',
  expected: { formula: '=UNIQUE(B2:B11)' },
  rules: { requireFunctions: ['UNIQUE'], perturb: [{ set: { B3: 'Centre', B11: 'Littoral' } }] },
  hints: [
    '{fn:UNIQUE} prend la plage des régions.',
    'La formule est {f:=UNIQUE(B2:B11)}. Elle remplit seule F2 à F5.',
  ],
  solution: {
    explanation:
      '{f:=UNIQUE(B2:B11)} renvoie Nord, Sud, Est et Ouest, dans l’ordre de leur première apparition.',
    apply: [{ set: { F2: '=UNIQUE(B2:B11)' } }],
  },
};

export const ventesNord: Exercise = {
  type: 'formula',
  id: 'ventes-nord',
  title: 'Les ventes du Nord',
  instructions:
    'En {cell:F2}, écris une formule qui recopie les lignes entières (A à D) des ventes de la région Nord.',
  sheet: ventes(),
  target: 'F2',
  expected: { formula: '=FILTER(A2:D11,B2:B11="Nord")' },
  rules: { requireFunctions: ['FILTER'], perturb: [{ set: { B4: 'Nord' } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=FILTER(A2:A11,B2:B11="Nord")',
      message: 'Seuls les vendeurs apparaissent : pour des lignes entières, le premier argument est A2:D11.',
    },
  ],
  hints: ['{fn:FILTER} prend la plage à filtrer, puis la condition.', 'La condition est {f:B2:B11="Nord"}.'],
  solution: {
    explanation:
      '{f:=FILTER(A2:D11,B2:B11="Nord")} renvoie les trois lignes de Camille, Léa et Alice, sur quatre colonnes.',
    apply: [{ set: { F2: '=FILTER(A2:D11,B2:B11="Nord")' } }],
  },
};

export const classement: Exercise = {
  type: 'formula',
  id: 'classement',
  title: 'Le classement',
  instructions:
    'En {cell:F2}, écris une formule qui renvoie tout le tableau A2:D11 trié par montant, du plus grand au plus petit.',
  sheet: ventes(),
  target: 'F2',
  expected: { formula: '=SORT(A2:D11,4,-1)' },
  rules: { perturb: [{ set: { D3: 2500 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=SORT(A2:D11,4)',
      message: 'Le tri est croissant : le troisième argument -1 donne l’ordre décroissant.',
    },
  ],
  hints: [
    '{fn:SORT} prend la plage, le numéro de la colonne de tri dans cette plage, puis l’ordre.',
    'Le montant est la 4e colonne ; -1 trie du plus grand au plus petit.',
  ],
  solution: {
    explanation:
      '{f:=SORT(A2:D11,4,-1)} : Inès (2 100) arrive en tête. {f:=SORTBY(A2:D11,D2:D11,-1)} donne le même résultat.',
    apply: [{ set: { F2: '=SORT(A2:D11,4,-1)' } }],
  },
};

export const debloquer: Exercise = {
  type: 'manipulation',
  id: 'debloquer',
  title: 'Débloquer le débordement',
  instructions:
    '{cell:F2} contient {f:=UNIQUE(B2:B11)} mais affiche {err:SPILL}. Trouve la cellule qui bloque le résultat et vide-la.',
  sheet: ventes({ F1: { v: 'Régions', bold: true }, F2: '=UNIQUE(B2:B11)', F4: 'à revoir' }),
  checks: [
    {
      kind: 'formulaShape',
      range: 'F2',
      like: '=UNIQUE(B2:B11)',
      message: 'Garde la formule de F2 : c’est la cellule qui gêne qu’il faut vider.',
    },
    {
      kind: 'values',
      cells: { F2: 'Nord', F3: 'Sud', F4: 'Est', F5: 'Ouest' },
      message: 'Le résultat doit s’afficher de F2 à F5. Une cellule de cette zone n’est pas vide.',
    },
  ],
  hints: [
    'Le résultat a besoin de 4 cellules, de F2 à F5.',
    'F4 contient du texte : sélectionne-la et appuie sur {kbd:Suppr}.',
  ],
  solution: {
    explanation: 'F4 contenait « à revoir ». Une fois F4 vidée, les quatre régions s’affichent de F2 à F5.',
    apply: [{ set: { F4: '' } }],
  },
};

export const diese: Exercise = {
  type: 'quiz',
  id: 'diese',
  title: 'Le #',
  question:
    '{cell:F2} contient {f:=UNIQUE(B2:B11)}, qui déborde jusqu’en F5. Que désigne {f:F2#} dans une autre formule ?',
  choices: [
    {
      id: 'a',
      label: 'La seule cellule F2',
      feedback: 'Sans le #, F2 désignerait seulement la première valeur.',
    },
    { id: 'b', label: 'Toute la plage de débordement, F2:F5, même si elle change de taille' },
    {
      id: 'c',
      label: 'Une erreur, car # n’est pas autorisé',
      feedback: '# est l’opérateur de plage de débordement.',
    },
  ],
  correct: ['b'],
  hints: ['Le # suit la taille du résultat.'],
  solution: {
    explanation:
      '{f:F2#} désigne toute la plage de débordement de F2. Si une région apparaît, F2# s’allonge automatiquement.',
  },
};

export const totalParRegion: Exercise = {
  type: 'formula',
  id: 'total-par-region',
  title: 'Un total par région',
  instructions:
    '{cell:F2} liste les régions triées. En {cell:G2}, écris une seule formule qui calcule le total des montants de chaque région de cette liste.',
  sheet: ventes({
    F1: { v: 'Région', bold: true },
    G1: { v: 'Total', bold: true },
    F2: '=SORT(UNIQUE(B2:B11))',
  }),
  target: 'G2',
  expected: { formula: '=SUMIF(B2:B11,F2#,D2:D11)' },
  rules: { requireFunctions: ['SUMIF'], perturb: [{ set: { B3: 'Centre' } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=SUMIF(B2:B11,F2,D2:D11)',
      message: 'Seule la première région est calculée : utilise {f:F2#} pour toute la liste.',
    },
  ],
  hints: [
    '{fn:SUMIF} accepte une liste de critères : elle renvoie alors un total par critère.',
    'Le critère est {f:F2#}.',
  ],
  solution: {
    explanation:
      '{f:=SUMIF(B2:B11,F2#,D2:D11)} renvoie quatre totaux, un par région, qui suivent la liste de F2#.',
    apply: [{ set: { G2: '=SUMIF(B2:B11,F2#,D2:D11)' } }],
  },
};

export const calc: Exercise = {
  type: 'quiz',
  id: 'filtre-vide',
  title: 'Quand le filtre ne trouve rien',
  question: 'Aucune vente n’est dans la région Centre. Que renvoie {f:=FILTER(A2:A11,B2:B11="Centre")} ?',
  sheet: ventes({ F2: '=FILTER(A2:A11,B2:B11="Centre")' }),
  choices: [
    { id: 'a', label: 'Une cellule vide', feedback: 'Excel signale l’absence de résultat par une erreur.' },
    { id: 'b', label: '{err:CALC}' },
    {
      id: 'c',
      label: '{err:NA}',
      feedback: 'C’est l’erreur des fonctions de recherche ; {fn:FILTER} renvoie une autre erreur.',
    },
  ],
  correct: ['b'],
  hints: ['Le simulateur affiche le résultat en F2.'],
  solution: {
    explanation:
      'Un tableau vide donne {err:CALC}. Le troisième argument évite l’erreur : {f:=FILTER(A2:A11,B2:B11="Centre","Aucune")}.',
  },
};

export const tableauDeBord: Exercise = {
  type: 'challenge',
  id: 'tableau-de-bord',
  title: 'Défi : le tableau de bord',
  context:
    'Tu prépares un tableau de bord qui se mettra à jour tout seul quand de nouvelles ventes arriveront.',
  sheet: ventes({
    F1: { v: 'Produits', bold: true },
    G1: { v: 'Ventes', bold: true },
    I1: { v: 'Grosses ventes du Nord', bold: true },
  }),
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:F2}, liste les produits sans doublon, triés de A à Z.',
      target: 'F2',
      expected: { formula: '=SORT(UNIQUE(C2:C11))' },
      rules: { requireFunctions: ['UNIQUE', 'SORT'] },
      hints: ['Emboîte {fn:UNIQUE} dans {fn:SORT}.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:G2}, compte le nombre de ventes de chaque produit de la liste F2#.',
      target: 'G2',
      expected: { formula: '=COUNTIF(C2:C11,F2#)' },
      rules: { requireFunctions: ['COUNTIF'] },
      hints: ['{fn:COUNTIF} avec {f:F2#} comme critère.'],
    },
    {
      kind: 'formula',
      instructions:
        'En {cell:I2}, liste les vendeurs du Nord dont le montant dépasse 1 000. S’il n’y en a aucun, la formule doit afficher « Aucune ».',
      target: 'I2',
      expected: { formula: '=FILTER(A2:A11,(B2:B11="Nord")*(D2:D11>1000),"Aucune")' },
      rules: {
        requireFunctions: ['FILTER'],
        perturb: [{ set: { D2: 900, D6: 800 }, label: 'plus aucune grosse vente au Nord' }],
      },
      hints: [
        'Multiplie les deux conditions pour un ET.',
        'Le troisième argument de {fn:FILTER} est le texte à afficher si rien ne correspond.',
      ],
    },
    {
      kind: 'answer',
      question: 'Combien de ventes de tables y a-t-il ?',
      answer: 4,
      hints: ['Lis la colonne G, sur la ligne Tables.'],
    },
  ],
  hints: ['Chaque tâche tient en une seule formule.'],
  solution: {
    explanation:
      'Produits : {f:=SORT(UNIQUE(C2:C11))}. Ventes : {f:=COUNTIF(C2:C11,F2#)}. Nord : {f:=FILTER(A2:A11,(B2:B11="Nord")*(D2:D11>1000),"Aucune")} donne Camille et Léa. Il y a 4 ventes de tables.',
    apply: [
      {
        set: {
          F2: '=SORT(UNIQUE(C2:C11))',
          G2: '=COUNTIF(C2:C11,F2#)',
          I2: '=FILTER(A2:A11,(B2:B11="Nord")*(D2:D11>1000),"Aucune")',
        },
      },
    ],
  },
};
