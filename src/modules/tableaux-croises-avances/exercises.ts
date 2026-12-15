import type { Exercise } from '@sdk/exercises';
import { PAR_REGION, PAR_VENDEUR, SOURCE, ventes } from './data';

const pivot = { pivot: true };
const SUM = { field: 'Montant', agg: 'sum' as const };

export const deuxNiveaux: Exercise = {
  type: 'manipulation',
  id: 'deux-niveaux',
  title: 'Les vendeurs de chaque région',
  instructions:
    'Le tableau croisé dynamique en {cell:F1} donne le total par région. Détaille chaque région par ses vendeurs : ajoute le champ Vendeur en lignes, sous Région. Tu dois voir la ligne Nord {num:550}, puis Alice {num:280} et David {num:270} juste en dessous.',
  sheet: ventes([PAR_REGION]),
  features: pivot,
  checks: [{ kind: 'pivot', source: SOURCE, rows: ['Région', 'Vendeur'], values: [SUM] }],
  hints: [
    'Clique dans le tableau croisé dynamique, puis sur « Champs du tableau croisé… ».',
    'Le premier champ en lignes reste Région ; le second champ est celui qui détaille chaque région.',
    'Lignes : Région, puis Vendeur.',
  ],
  solution: {
    explanation:
      'Chaque région garde sa ligne, en gras, avec son sous-total ; ses vendeurs suivent, en retrait. Nord {num:550} se détaille en Alice {num:280} et David {num:270}.',
    apply: [{ changePivot: { at: 'F2', fields: { ...PAR_REGION, rows: ['Région', 'Vendeur'] } } }],
  },
};

export const sousTotal: Exercise = {
  type: 'quiz',
  id: 'sous-total',
  title: 'La ligne d’une région',
  question:
    'Avec Région puis Vendeur en lignes, que montre la cellule de valeurs sur la ligne « Nord », au-dessus de ses vendeurs ?',
  choices: [
    { id: 'a', label: 'Le sous-total de la région Nord : {num:550}' },
    {
      id: 'b',
      label: 'Rien : la cellule reste vide',
      feedback: 'Dans la disposition compactée, le sous-total s’affiche sur la ligne de la région.',
    },
    {
      id: 'c',
      label: 'Le montant du premier vendeur : {num:280}',
      feedback: '{num:280} est la ligne d’Alice, juste en dessous.',
    },
  ],
  correct: ['a'],
  hints: ['Excel affiche les sous-totaux en haut de chaque groupe par défaut.'],
  solution: {
    explanation:
      'Le sous-total de chaque région s’affiche sur sa propre ligne : Nord {num:550} = Alice {num:280} + David {num:270}.',
  },
};

export const moyenneEtMax: Exercise = {
  type: 'manipulation',
  id: 'moyenne-et-max',
  title: 'Somme, moyenne et plus grande vente',
  instructions:
    'Le tableau en {cell:F1} donne la somme des montants par région. Ajoute deux colonnes à sa droite : la moyenne des montants (Valeur 2, synthèse Moyenne), puis la plus grosse vente (Valeur 3, synthèse Max). Pour Nord, tu dois lire {num:550}, {num:110} et {num:200}.',
  sheet: ventes([PAR_REGION]),
  features: pivot,
  checks: [
    {
      kind: 'pivot',
      source: SOURCE,
      rows: 'Région',
      values: [SUM, { field: 'Montant', agg: 'average' }, { field: 'Montant', agg: 'max' }],
    },
  ],
  hints: [
    'Un même champ peut être plusieurs fois en valeurs, avec un calcul différent.',
    'Dans « Champs du tableau croisé… », remplis Valeur 2 et Valeur 3 avec Montant.',
    'Valeur 2 : Montant, par Moyenne. Valeur 3 : Montant, par Max.',
  ],
  solution: {
    explanation:
      'Nord : somme {num:550}, moyenne {num:110} (5 ventes), plus grande vente {num:200}. La ligne Total général calcule la moyenne de toutes les ventes, {num:100}, pas la moyenne des moyennes.',
    apply: [
      {
        changePivot: {
          at: 'F2',
          fields: {
            ...PAR_REGION,
            values: [SUM, { field: 'Montant', agg: 'average' }, { field: 'Montant', agg: 'max' }],
          },
        },
      },
    ],
  },
};

export const moyenneTotale: Exercise = {
  type: 'quiz',
  id: 'moyenne-totale',
  title: 'La moyenne du total général',
  question:
    'Les moyennes par région sont Est {num:86.67}, Nord {num:110} et Sud {num:97.5}. Que vaut la moyenne sur la ligne Total général ?',
  choices: [
    { id: 'a', label: '{num:100}, la moyenne des 12 ventes' },
    {
      id: 'b',
      label: '{num:98.06}, la moyenne des trois moyennes',
      feedback:
        'Le total général reprend toutes les ventes de la source : 1200 / 12. Les régions n’ont pas le même nombre de ventes.',
    },
    {
      id: 'c',
      label: '{num:294.17}, la somme des moyennes',
      feedback: 'Le total général applique le même calcul, une moyenne, à toutes les ventes.',
    },
  ],
  correct: ['a'],
  hints: ['Un total de tableau croisé dynamique recalcule à partir des lignes de la source.'],
  solution: {
    explanation:
      'Le total général calcule la moyenne sur les 12 ventes : {num:1200} / {num:12} = {num:100}. La moyenne des moyennes donnerait un autre résultat, car Nord a 5 ventes et Est seulement 3.',
  },
};

export const partDuTotal: Exercise = {
  type: 'manipulation',
  id: 'part-du-total',
  title: 'La part de chaque région',
  instructions:
    'Le tableau en {cell:F1} donne la somme des montants par région. Affiche-la en pourcentage du total général, pour voir la part de chaque région : Nord doit afficher 45,83 %. Garde une seule colonne de valeurs : c’est elle qui passe en pourcentage.',
  sheet: ventes([PAR_REGION]),
  features: pivot,
  checks: [{ kind: 'pivot', source: SOURCE, rows: 'Région', values: [{ ...SUM, show: 'percentOfTotal' }] }],
  hints: [
    'Le calcul reste une somme ; c’est son affichage qui change.',
    'Dans « Champs du tableau croisé… », regarde « Afficher les valeurs ».',
    'Afficher les valeurs : % du total général.',
  ],
  solution: {
    explanation:
      'Chaque somme est divisée par le total général {num:1200} : Nord {num:550} devient 45,83 %, Sud 32,50 %, Est 21,67 %, et le total général 100,00 %.',
    apply: [
      { changePivot: { at: 'F2', fields: { ...PAR_REGION, values: [{ ...SUM, show: 'percentOfTotal' }] } } },
    ],
  },
};

export const classement: Exercise = {
  type: 'manipulation',
  id: 'classement',
  title: 'Le classement des vendeurs',
  instructions:
    'Le tableau croisé dynamique en {cell:F1} donne les montants par vendeur, dans l’ordre alphabétique. Classe les vendeurs du plus grand montant au plus petit : Alice ({num:280}) doit arriver en tête et Emma ({num:160}) en dernier.',
  sheet: ventes([PAR_VENDEUR]),
  features: pivot,
  checks: [
    {
      kind: 'pivot',
      source: SOURCE,
      rows: 'Vendeur',
      values: [SUM],
      sort: { Vendeur: { order: 'desc', by: 0 } },
    },
  ],
  hints: [
    'Le tri d’un tableau croisé dynamique se règle avec ses filtres.',
    'Clique dans le tableau croisé dynamique, puis sur « Filtres et tri du tableau croisé… ».',
    'Trier Vendeur : Décroissant par Somme de Montant.',
  ],
  solution: {
    explanation:
      'Alice {num:280} passe en tête, puis David {num:270}, Chloé {num:260}, Bruno {num:230} et Emma {num:160}. Le tri suit les valeurs : il restera juste après une actualisation.',
    apply: [
      {
        changePivot: {
          at: 'F2',
          fields: { ...PAR_VENDEUR, sort: [{ field: 'Vendeur', order: 'desc', by: 0 }] },
        },
      },
    ],
  },
};

export const filtreProduit: Exercise = {
  type: 'manipulation',
  id: 'filtre-produit',
  title: 'Seulement les stylos',
  instructions:
    'Fais en sorte que le tableau croisé dynamique ne compte que les ventes de stylos. Deux étapes : place le champ Produit dans la zone Filtres, puis ne garde que Stylo. Le total général doit passer de {num:1200} à {num:430}.',
  sheet: ventes([PAR_REGION]),
  features: pivot,
  checks: [
    {
      kind: 'pivot',
      source: SOURCE,
      rows: 'Région',
      values: [SUM],
      filter: { field: 'Produit', items: ['Stylo'] },
    },
  ],
  hints: [
    'Deux étapes : placer Produit dans la zone Filtres, puis choisir l’élément à garder.',
    'Champs du tableau croisé… : Filtres : Produit. Le filtre s’affiche au-dessus, avec (Tous).',
    'Puis Filtres et tri du tableau croisé… : ne garde que Stylo coché.',
  ],
  solution: {
    explanation:
      'Le filtre s’affiche au-dessus du tableau, qui descend de deux lignes. Avec Stylo seul : Nord {num:190}, Sud {num:150}, Est {num:90}, total général {num:430}.',
    apply: [
      {
        changePivot: {
          at: 'F2',
          fields: { ...PAR_REGION, filter: { field: 'Produit', items: ['Stylo'] } },
        },
      },
    ],
  },
};

export const masquerEst: Exercise = {
  type: 'manipulation',
  id: 'masquer-est',
  title: 'Sans la région Est',
  instructions:
    'La région Est ne fait plus partie de l’étude. Retire-la du tableau croisé dynamique en la décochant, sans modifier les ventes de la feuille. Le total général doit passer de {num:1200} à {num:940}.',
  sheet: ventes([PAR_REGION]),
  features: pivot,
  checks: [{ kind: 'pivot', source: SOURCE, rows: 'Région', values: [SUM], hidden: { Région: ['Est'] } }],
  hints: [
    'Les éléments d’un champ en lignes se cochent et se décochent comme dans un filtre.',
    'Filtres et tri du tableau croisé… : la liste Région.',
    'Décoche Est, puis OK.',
  ],
  solution: {
    explanation:
      'Est disparaît, et le total général ne compte plus ses ventes : {num:550} + {num:390} = {num:940}.',
    apply: [
      { changePivot: { at: 'F2', fields: { ...PAR_REGION, hidden: [{ field: 'Région', items: ['Est'] }] } } },
    ],
  },
};

export const totalFiltre: Exercise = {
  type: 'quiz',
  id: 'total-filtre',
  title: 'Le total après un filtre',
  question:
    'Dans le tableau des montants par région (total {num:1200}), tu décoches la région Est ({num:260}). Que devient le total général ?',
  choices: [
    { id: 'a', label: '{num:940} : il ne compte plus que les régions affichées' },
    {
      id: 'b',
      label: '{num:1200} : le total général compte toujours toutes les ventes',
      feedback: 'Les éléments décochés sortent aussi des totaux.',
    },
    {
      id: 'c',
      label: 'Une erreur, puisqu’une région manque',
      feedback: 'Aucune erreur : le tableau se recalcule sur les lignes gardées.',
    },
  ],
  correct: ['a'],
  hints: ['Un filtre change les lignes de la source prises en compte, totaux compris.'],
  solution: {
    explanation:
      'Le total général d’un tableau croisé dynamique ne compte que ce qui est affiché : {num:1200} − {num:260} = {num:940}.',
  },
};

export const sourceTableau: Exercise = {
  type: 'manipulation',
  id: 'source-tableau',
  title: 'Partir du tableau Ventes',
  instructions:
    'Les ventes de {cell:A1:D13} forment un tableau nommé Ventes. Trois étapes : 1) crée en {cell:F1} un tableau croisé dynamique à partir du tableau Ventes, avec Région en lignes et la somme de Montant en valeurs ; 2) tape la vente Est, Chloé, Stylo, {num:60} en ligne {num:14} ; 3) actualise le tableau croisé : Est doit passer de {num:260} à {num:320}.',
  sheet: ventes([], { table: true }),
  features: pivot,
  checks: [
    { kind: 'values', cells: { A14: 'Est', B14: 'Chloé', C14: 'Stylo', D14: 60 } },
    { kind: 'pivot', at: 'F1', source: 'Ventes', rows: 'Région', values: [SUM] },
  ],
  hints: [
    'Clique dans le tableau avant « Tableau croisé dynamique… » : Excel propose son nom, Ventes. Emplacement : F1.',
    'Tape la nouvelle vente juste sous le tableau : il s’agrandit tout seul.',
    'Clique ensuite dans le tableau croisé dynamique, puis sur Actualiser : Est passe à {num:320}.',
  ],
  solution: {
    explanation:
      'Avec un tableau comme source, l’actualisation relit le tableau avec ses nouvelles lignes : Est passe de {num:260} à {num:320} et le total général à {num:1260}.',
    apply: [
      { pivot: { ...PAR_REGION, source: 'Ventes' } },
      { set: { A14: 'Est', B14: 'Chloé', C14: 'Stylo', D14: 60 } },
      { refreshPivot: 'F2' },
    ],
  },
};
