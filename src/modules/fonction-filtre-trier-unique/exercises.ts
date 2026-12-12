import type { Exercise } from '@sdk/exercises';
import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });

const VENTES: [string, string, string, number][] = [
  ['Camille', 'Nord', 'Tables', 1250],
  ['Lucas', 'Sud', 'Chaises', 830],
  ['Inès', 'Est', 'Tables', 2100],
  ['Hugo', 'Sud', 'Lampes', 460],
  ['Léa', 'Nord', 'Chaises', 1720],
  ['Nathan', 'Ouest', 'Lampes', 990],
  ['Emma', 'Sud', 'Tables', 1480],
  ['Farid', 'Est', 'Chaises', 640],
  ['Alice', 'Nord', 'Lampes', 310],
  ['Bilal', 'Ouest', 'Tables', 1150],
];

/** Sales A1:D11; results go from F2. */
function ventes(extra: Record<string, CellSpec | string | number> = {}, locked: string[] = []): SheetSpec {
  return {
    rows: 16,
    cols: 10,
    cells: {
      A1: h('Vendeur'),
      B1: h('Région'),
      C1: h('Produit'),
      D1: h('Montant'),
      ...Object.fromEntries(
        VENTES.flatMap(([v, r, p, m], i) => [
          [`A${i + 2}`, v],
          [`B${i + 2}`, r],
          [`C${i + 2}`, p],
          [`D${i + 2}`, m],
        ]),
      ),
      ...extra,
    },
    columnWidths: { A: 90, F: 100, G: 90 },
    locked: ['A1:D11', ...locked],
  };
}

const DEUX = '=FILTER(A2:D11,(B2:B11="Sud")*(D2:D11>=800))';

export const deuxConditions: Exercise = {
  type: 'formula',
  id: 'deux-conditions',
  title: 'Deux conditions à la fois',
  instructions:
    'En {cell:F2}, avec {fn:FILTER}, renvoie les lignes entières (A à D) des ventes du Sud d’un montant d’au moins {num:800}.',
  sheet: ventes(),
  target: 'F2',
  expected: { formula: DEUX },
  rules: { requireFunctions: ['FILTER'], perturb: [{ set: { D5: 800, B3: 'Est' } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=FILTER(A2:D11,(B2:B11="Sud")+(D2:D11>=800))',
      message: 'Additionner les conditions donne un OU. Pour exiger les deux, multiplie-les avec *.',
    },
  ],
  hints: [
    'Chaque condition s’écrit entre parenthèses : {f:=(B2:B11="Sud")} et {f:=(D2:D11>=800)}.',
    'Multiplie-les : {f:=FILTER(A2:D11,(B2:B11="Sud")*(D2:D11>=800))}.',
  ],
  solution: {
    explanation: `{f:${DEUX}} renvoie Lucas et Emma ; Hugo ({num:460}) est écarté.`,
    apply: [{ set: { F2: DEUX } }],
  },
};

export const sansResultat: Exercise = {
  type: 'quiz',
  id: 'sans-resultat',
  title: 'ET dans FILTRE',
  question:
    'Pourquoi {f:=FILTER(A2:D11,AND(B2:B11="Sud",D2:D11>=800))} ne donne-t-elle pas les ventes voulues ?',
  choices: [
    {
      id: 'a',
      label: '{fn:AND} renvoie une seule valeur pour toute la plage, au lieu d’une valeur par ligne',
    },
    {
      id: 'b',
      label: '{fn:FILTER} n’accepte qu’une seule condition',
      feedback: 'Plusieurs conditions se combinent par * ou +.',
    },
    {
      id: 'c',
      label: 'Il faut trier le tableau avant',
      feedback: '{fn:FILTER} n’a pas besoin de données triées.',
    },
  ],
  correct: ['a'],
  hints: ['Que renvoie {fn:AND} quand on lui donne des plages ?'],
  solution: {
    explanation:
      '{fn:AND} résume toute la plage en un seul {bool:true} ou {bool:false}. Pour une condition par ligne, multiplie : {f:=FILTER(A2:D11,(B2:B11="Sud")*(D2:D11>=800))}.',
  },
};

const GROSSES = '=FILTER(A2:A11,D2:D11>=F1,"Aucun")';

export const grossesVentes: Exercise = {
  type: 'formula',
  id: 'grosses-ventes',
  title: 'Un message si rien ne correspond',
  instructions:
    'En {cell:F2}, avec {fn:FILTER}, liste les vendeurs dont le montant atteint le seuil de {cell:F1}. Si aucun ne l’atteint, la formule doit afficher « Aucun ».',
  sheet: ventes({ E1: h('Seuil'), F1: 1500 }, ['E1:F1']),
  target: 'F2',
  expected: { formula: GROSSES },
  rules: {
    requireFunctions: ['FILTER'],
    perturb: [{ set: { F1: 5000 } }, { set: { F1: 900 } }, { set: { F1: 1480 } }],
  },
  hints: ['Le 3e argument de {fn:FILTER} est la valeur à afficher si aucune ligne ne correspond.'],
  solution: {
    explanation: `{f:${GROSSES}} : Inès et Léa. Avec un seuil de {num:5000}, « Aucun » au lieu de {err:CALC}.`,
    apply: [{ set: { F2: GROSSES } }],
  },
};

const PAR_MONTANT = '=SORTBY(A2:A11,D2:D11,-1)';

export const vendeursParMontant: Exercise = {
  type: 'formula',
  id: 'vendeurs-par-montant',
  title: 'Les vendeurs, du meilleur au moins bon',
  instructions:
    'En {cell:F2}, avec {fn:SORTBY}, liste les seuls noms des vendeurs, classés par montant décroissant.',
  sheet: ventes(),
  target: 'F2',
  expected: { formula: PAR_MONTANT },
  rules: { requireFunctions: ['SORTBY'], perturb: [{ set: { D11: 3000 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=SORTBY(A2:A11,D2:D11)',
      message: 'Le tri est croissant : ajoute -1 après la plage de tri.',
    },
  ],
  hints: ['{fn:SORTBY} trie la plage des noms selon une autre plage : celle des montants.'],
  solution: {
    explanation: `{f:${PAR_MONTANT}} : Inès, Léa, Emma… Le montant sert au tri sans apparaître dans le résultat.`,
    apply: [{ set: { F2: PAR_MONTANT } }],
  },
};

export const triDefaut: Exercise = {
  type: 'quiz',
  id: 'tri-defaut',
  title: 'TRIER sans options',
  question: 'Comment {f:=SORT(A2:D11)} trie-t-elle le tableau ?',
  choices: [
    { id: 'a', label: 'Selon la 1re colonne, en ordre croissant' },
    {
      id: 'b',
      label: 'Selon la dernière colonne, en ordre décroissant',
      feedback: 'Sans option, c’est la 1re colonne, en croissant.',
    },
    {
      id: 'c',
      label: 'Elle ne trie pas : il faut préciser la colonne',
      feedback: 'Les options ont des valeurs par défaut.',
    },
  ],
  correct: ['a'],
  hints: ['Quelles sont les valeurs par défaut de index_tri et ordre_tri ?'],
  solution: {
    explanation: 'Par défaut, index_tri vaut 1 et ordre_tri vaut 1 : 1re colonne, ordre croissant.',
  },
};

export const exactementUneFois: Exercise = {
  type: 'formula',
  id: 'exactement-une-fois',
  title: 'Les clients d’une seule commande',
  instructions:
    'En {cell:G2}, avec {fn:UNIQUE}, liste les clients de {cell:F2:F9} qui n’apparaissent qu’une seule fois.',
  sheet: ventes(
    Object.fromEntries([
      ['F1', h('Clients')],
      ...[
        'Brico+',
        'Café Sol',
        'Brico+',
        'Dupont SA',
        'Épicerie Max',
        'Café Sol',
        'Atelier Lune',
        'Brico+',
      ].map((c, i) => [`F${i + 2}`, c]),
    ]),
    ['F1:F9'],
  ),
  target: 'G2',
  expected: { formula: '=UNIQUE(F2:F9,,TRUE)' },
  rules: { requireFunctions: ['UNIQUE'], perturb: [{ set: { F5: 'Brico+' } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=UNIQUE(F2:F9)',
      message:
        'Cette formule retire les doublons mais garde chaque client. Le 3e argument {bool:true} ne garde que ceux présents une seule fois.',
    },
  ],
  hints: ['Le 2e argument peut rester vide ; le 3e, exactement_une_fois, vaut {bool:true}.'],
  solution: {
    explanation: '{f:=UNIQUE(F2:F9,,TRUE)} : Dupont SA, Épicerie Max et Atelier Lune.',
    apply: [{ set: { G2: '=UNIQUE(F2:F9,,TRUE)' } }],
  },
};

export const listeTriee: Exercise = {
  type: 'challenge',
  id: 'liste-triee',
  title: 'Cas réel : une liste de choix',
  context: 'On prépare une liste des produits et un classement pour le tableau de bord.',
  sheet: ventes({ F1: h('Produits'), H1: h('Top Nord') }, ['F1', 'H1']),
  tasks: [
    {
      kind: 'formula',
      instructions:
        'En {cell:F2}, avec {fn:SORT} et {fn:UNIQUE}, liste chaque produit une seule fois, par ordre alphabétique.',
      target: 'F2',
      expected: { formula: '=SORT(UNIQUE(C2:C11))' },
      rules: { requireFunctions: ['SORT', 'UNIQUE'], perturb: [{ set: { C3: 'Bureaux' } }] },
      hints: ['Imbrique : {fn:UNIQUE} retire les doublons, {fn:SORT} trie le résultat.'],
    },
    {
      kind: 'formula',
      instructions:
        'En {cell:H2}, liste les noms des vendeurs du Nord, du plus gros montant au plus petit, avec {fn:SORTBY} et {fn:FILTER}.',
      target: 'H2',
      expected: { formula: '=SORTBY(FILTER(A2:A11,B2:B11="Nord"),FILTER(D2:D11,B2:B11="Nord"),-1)' },
      rules: { requireFunctions: ['SORTBY', 'FILTER'], perturb: [{ set: { D10: 1900 } }] },
      hints: [
        'Filtre les noms, et filtre les montants avec la même condition pour trier.',
        '{f:=SORTBY(FILTER(A2:A11,B2:B11="Nord"),FILTER(D2:D11,B2:B11="Nord"),-1)}',
      ],
    },
  ],
  hints: ['Les fonctions qui renvoient une liste peuvent s’imbriquer.'],
  solution: {
    explanation:
      '{f:=SORT(UNIQUE(C2:C11))} donne Chaises, Lampes, Tables. Pour le Nord : Léa, Camille, Alice.',
    apply: [
      {
        set: {
          F2: '=SORT(UNIQUE(C2:C11))',
          H2: '=SORTBY(FILTER(A2:A11,B2:B11="Nord"),FILTER(D2:D11,B2:B11="Nord"),-1)',
        },
      },
    ],
  },
};
