import type { Exercise } from '@sdk/exercises';
import { lignesDe, parMontantDecroissant, parRegionPuisVendeur, ventes, ventesCells, VENTES } from './data';

const features = { sort: true, filter: true };

export const triDecroissant: Exercise = {
  type: 'manipulation',
  id: 'tri-decroissant',
  title: 'Du plus grand au plus petit',
  instructions:
    'Trie le tableau des ventes par montant, du plus grand au plus petit. Les lignes doivent rester entières.',
  sheet: ventes(),
  features,
  checks: [
    {
      kind: 'sorted',
      range: 'A1:D11',
      by: [{ col: 'D', order: 'desc' }],
      header: true,
      message: 'Le tableau doit être trié par montant décroissant, en gardant la ligne d’en-tête en haut.',
    },
    { kind: 'usedAction', action: 'sort' },
  ],
  hints: [
    'Clique sur une seule cellule du tableau, puis sur Trier…',
    'Choisis Montant et l’ordre Décroissant.',
  ],
  solution: {
    explanation:
      'Une cellule du tableau, Trier…, colonne Montant, ordre Décroissant : Inès (2 100) passe en tête, Alice (310) en dernier.',
    apply: [{ set: ventesCells(parMontantDecroissant()) }],
  },
};

export const triDeuxCles: Exercise = {
  type: 'manipulation',
  id: 'tri-deux-cles',
  title: 'Trier sur deux colonnes',
  instructions: 'Trie le tableau par région, de A à Z, puis, dans chaque région, par vendeur de A à Z.',
  sheet: ventes(),
  features,
  checks: [
    {
      kind: 'sorted',
      range: 'A1:D11',
      by: [
        { col: 'B', order: 'asc' },
        { col: 'A', order: 'asc' },
      ],
      header: true,
      message:
        'Les régions doivent être dans l’ordre alphabétique, et les vendeurs aussi à l’intérieur de chaque région.',
    },
    { kind: 'usedAction', action: 'sort' },
  ],
  hints: [
    'Dans la fenêtre Trier, choisis d’abord Région.',
    'Clique sur « Ajouter un niveau », puis choisis Vendeur dans « Puis par ».',
  ],
  solution: {
    explanation:
      'Premier niveau : Région, croissant. Second niveau : Vendeur, croissant. Le second niveau ne départage que les lignes d’une même région.',
    apply: [{ set: ventesCells(parRegionPuisVendeur()) }],
  },
};

export const uneColonne: Exercise = {
  type: 'quiz',
  id: 'une-colonne',
  title: 'Trier une seule colonne',
  question:
    'Dans Excel, tu sélectionnes seulement les montants {cell:D2:D11}, tu tries, et tu choisis de continuer avec la sélection actuelle. Que se passe-t-il ?',
  choices: [
    {
      id: 'a',
      label: 'Les lignes entières sont triées',
      feedback: 'Excel ne trie que ce qui est sélectionné quand tu refuses d’étendre la sélection.',
    },
    { id: 'b', label: 'Seuls les montants bougent : ils ne correspondent plus aux bons vendeurs' },
    { id: 'c', label: 'Excel refuse de trier', feedback: 'Excel avertit, mais il accepte si tu insistes.' },
  ],
  correct: ['b'],
  hints: ['Pense à ce qui arrive aux colonnes qui n’étaient pas sélectionnées.'],
  solution: {
    explanation:
      'Les montants sont triés seuls : chaque vendeur reçoit le montant d’un autre. Clique sur une seule cellule du tableau pour trier les lignes entières.',
  },
};

export const filtreSud: Exercise = {
  type: 'manipulation',
  id: 'filtre-sud',
  title: 'Seulement le Sud',
  instructions: 'Ajoute un filtre au tableau et n’affiche que les ventes de la région Sud.',
  sheet: ventes(),
  features,
  checks: [
    {
      kind: 'filtered',
      range: 'A1:D11',
      visibleRows: lignesDe(VENTES, 'Sud'),
    },
    { kind: 'usedAction', action: 'filter' },
  ],
  hints: [
    'Clique dans le tableau, puis sur Filtrer : des flèches apparaissent dans les en-têtes.',
    'Ouvre la flèche de Région et ne garde que Sud.',
  ],
  solution: {
    explanation:
      'Filtrer, puis dans la colonne Région, seulement Sud : il reste Lucas, Hugo et Emma. Les autres lignes sont masquées, pas supprimées.',
    apply: [{ filter: { range: 'A1:D11', column: 'B', show: ['Sud'] } }],
  },
};

export const filtreMasque: Exercise = {
  type: 'quiz',
  id: 'filtre-masque',
  title: 'Masquées, pas supprimées',
  question:
    'Tu filtres le tableau sur la région Sud. {cell:D13} contient {f:=SUM(D2:D11)}. Que calcule-t-elle ?',
  choices: [
    {
      id: 'a',
      label: 'Le total des seules ventes du Sud',
      feedback: '{fn:SUM} ne tient pas compte du filtre.',
    },
    { id: 'b', label: 'Le total de toutes les ventes' },
    {
      id: 'c',
      label: 'Une erreur, car des lignes sont masquées',
      feedback: 'Masquer une ligne ne crée aucune erreur.',
    },
  ],
  correct: ['b'],
  hints: ['Un filtre masque des lignes : elles existent toujours.'],
  solution: {
    explanation:
      'Les lignes filtrées sont seulement masquées : {fn:SUM} les additionne toujours. Le total reste 10 930.',
  },
};

const classement = parMontantDecroissant();

export const challengeClassement: Exercise = {
  type: 'challenge',
  id: 'classement',
  title: 'Défi : le classement du Nord',
  context:
    'Le directeur régional du Nord veut voir ses vendeurs, du meilleur au moins bon, sans les autres régions.',
  sheet: ventes(),
  features,
  tasks: [
    {
      kind: 'manipulation',
      instructions: 'Trie d’abord le tableau par montant décroissant.',
      checks: [{ kind: 'sorted', range: 'A1:D11', by: [{ col: 'D', order: 'desc' }], header: true }],
      hints: ['Une cellule du tableau, Trier…, Montant, Décroissant.'],
    },
    {
      kind: 'manipulation',
      instructions: 'Filtre ensuite le tableau pour n’afficher que la région Nord.',
      checks: [
        {
          kind: 'filtered',
          range: 'A1:D11',
          visibleRows: lignesDe(classement, 'Nord'),
          message: 'Seules les trois lignes du Nord doivent rester visibles, dans l’ordre du tri.',
        },
      ],
      hints: [
        'Le tri d’un tableau filtré n’est pas encore disponible dans le simulateur : trie avant de filtrer.',
      ],
    },
    {
      kind: 'answer',
      question: 'Quel vendeur du Nord a le plus gros montant ?',
      answer: 'Léa',
      hints: [
        'C’est la première ligne visible après le tri et le filtre. Écris le prénom tel qu’il est affiché.',
      ],
    },
  ],
  hints: ['Trie avant de filtrer.'],
  solution: {
    explanation:
      'Après le tri décroissant et le filtre sur Nord, il reste Léa (1 720), Camille (1 250) et Alice (310). Léa est la meilleure vendeuse du Nord.',
    apply: [{ set: ventesCells(classement) }, { filter: { range: 'A1:D11', column: 'B', show: ['Nord'] } }],
  },
};
