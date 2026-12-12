import type { Exercise } from '@sdk/exercises';
import { classeur, fournitures, moyennes } from './data';

const rows = { insertDelete: true };

export const nouvelArticle: Exercise = {
  type: 'manipulation',
  id: 'nouvel-article',
  title: 'Ajouter un article dans la liste',
  instructions:
    'Insère une ligne au-dessus des gommes (ligne 5), puis saisis « Classeurs » et {num:6} dans la nouvelle ligne. Le total doit en tenir compte.',
  sheet: fournitures(),
  features: rows,
  checks: [
    { kind: 'usedAction', action: 'insertDelete' },
    {
      kind: 'values',
      cells: { A5: 'Classeurs', B5: 6, A6: 'Gommes' },
      message: 'La ligne 5 doit contenir « Classeurs » et 6, les gommes juste en dessous.',
    },
    {
      kind: 'formulaShape',
      range: 'B7',
      like: '=SUM(B2:B6)',
      message: 'Le total, descendu en {cell:B7}, doit être {f:=SUM(B2:B6)}.',
    },
  ],
  hints: [
    'Une ligne insérée à l’intérieur de la plage du total agrandit cette plage : le total en tiendra compte.',
    'Fais un clic droit sur le numéro de ligne 5, puis « Insérer ».',
    'La ligne 5 est maintenant vide : saisis l’article en {cell:A5} et la quantité en {cell:B5}.',
  ],
  solution: {
    explanation:
      'La ligne insérée est dans la plage du total : {f:=SUM(B2:B5)} devient {f:=SUM(B2:B6)} et donne {num:40}.',
    apply: [{ structure: 'insertRows', range: '5:5' }, { set: { A5: 'Classeurs', B5: 6 } }],
  },
};

export const ligneSupprimee: Exercise = {
  type: 'quiz',
  id: 'ligne-supprimee',
  title: 'Supprimer une ligne utilisée',
  question:
    '{cell:D2} contient {f:=B5*2}. Tu supprimes la ligne 5 entière. Que devient la formule de {cell:D2} ?',
  choices: [
    {
      id: 'a',
      label: '{f:=B6*2}',
      feedback: 'Excel ne choisit pas une autre cellule à la place de celle qui a disparu.',
    },
    { id: 'b', label: '{f:=#REF!*2}' },
    { id: 'c', label: '{f:=B4*2}', feedback: 'La cellule visée a disparu : Excel ne la remplace pas.' },
    { id: 'd', label: 'Elle est effacée', feedback: 'La formule reste, mais sa référence est cassée.' },
  ],
  correct: ['b'],
  hints: ['La cellule {cell:B5} n’existe plus après la suppression.'],
  solution: {
    explanation:
      'La référence à une cellule supprimée devient {err:REF} : la formule devient {f:=#REF!*2} et affiche {err:REF}.',
  },
};

export const colonneMasquee: Exercise = {
  type: 'manipulation',
  id: 'colonne-masquee',
  title: 'Masquer une colonne de calcul',
  instructions:
    'La colonne C ne sert qu’au calcul de la moyenne. Masque-la, sans la supprimer : les moyennes doivent rester justes.',
  sheet: moyennes(),
  features: rows,
  checks: [
    { kind: 'hidden', cols: ['C'] },
    {
      kind: 'formulaShape',
      range: 'D2:D4',
      like: '=B2/C2',
      message: 'Les moyennes de {cell:D2:D4} doivent toujours diviser les points par les épreuves.',
    },
  ],
  hints: [
    'Masquer cache la colonne sans toucher aux cellules ; la supprimer casserait les formules.',
    'Fais un clic droit sur la lettre C, en haut de la colonne, puis « Masquer ».',
  ],
  solution: {
    explanation:
      'Masquée, la colonne C n’est plus affichée mais ses valeurs restent : {f:=B2/C2} donne toujours {num:9}.',
    apply: [{ structure: 'hideCols', range: 'C:C' }],
  },
};

export const sommeMasquee: Exercise = {
  type: 'quiz',
  id: 'somme-masquee',
  title: 'Une somme avec une ligne masquée',
  question:
    '{cell:B2:B4} contient {num:10}, {num:20} et {num:30}. Tu masques la ligne 3. Que donne {f:=SUM(B2:B4)} ?',
  choices: [
    { id: 'a', label: '{num:60}' },
    {
      id: 'b',
      label: '{num:40}',
      feedback: 'Masquer ne fait que cacher l’affichage : la valeur de {cell:B3} compte toujours.',
    },
    { id: 'c', label: '{err:REF}', feedback: 'Rien n’est supprimé : la référence reste valide.' },
  ],
  correct: ['a'],
  hints: ['Masquer une ligne ne supprime pas ses cellules.'],
  solution: { explanation: '{fn:SUM} compte toutes les cellules de la plage, visibles ou non : {num:60}.' },
};

export const elargir: Exercise = {
  type: 'manipulation',
  id: 'elargir',
  title: 'Élargir une colonne',
  instructions:
    'Les intitulés de la colonne A sont coupés. Élargis la colonne A à au moins {num:180} pixels.',
  sheet: {
    name: 'Feuil1',
    rows: 6,
    cols: 4,
    cells: {
      A1: { v: 'Poste de dépense', bold: true },
      B1: { v: 'Montant', bold: true },
      A2: 'Fournitures diverses',
      B2: 240,
      A3: 'Logiciels en ligne',
      B3: 515,
    },
    locked: ['A1:B3'],
  },
  features: rows,
  checks: [
    {
      kind: 'custom',
      id: 'largeur-a',
      check: (s) => ({
        ok: s.columnWidth('A') >= 180,
        message: 'La colonne A doit mesurer au moins {num:180} pixels.',
      }),
    },
    { kind: 'usedAction', action: 'columnWidth' },
  ],
  hints: [
    'La largeur se règle depuis l’en-tête de la colonne, la lettre A.',
    'Fais glisser vers la droite le bord droit de la lettre A.',
    'Ou : clic droit sur la lettre A, « Largeur de colonne… », puis tape {num:220}.',
  ],
  solution: {
    explanation: 'Une largeur de {num:220} pixels affiche les intitulés en entier.',
    apply: [{ columnWidth: 'A', px: 220 }],
  },
};

export const ranger: Exercise = {
  type: 'manipulation',
  id: 'ranger-onglets',
  title: 'Renommer et ranger les onglets',
  instructions: 'Renomme la feuille Feuil1 en « Janvier », puis place l’onglet Bilan en premier.',
  sheet: classeur(),
  features: { sheets: true },
  checks: [
    {
      kind: 'sheets',
      names: ['Bilan', 'Janvier'],
      message: 'Les onglets doivent être, dans l’ordre : Bilan, puis Janvier.',
    },
  ],
  hints: [
    'Les onglets, en bas de la feuille, se renomment et se déplacent directement.',
    'Double-clique sur l’onglet Feuil1, tape le nouveau nom, puis valide avec {kbd:Entrée}.',
    'Fais glisser l’onglet Bilan sur l’onglet Janvier, ou clic droit sur Bilan, « Déplacer… ».',
  ],
  solution: {
    explanation:
      'Après le renommage, la formule de la feuille Bilan devient {f:=Janvier!B6} : elle suit la feuille.',
    apply: [
      { renameSheet: 'Feuil1', to: 'Janvier' },
      { moveSheet: 'Bilan', index: 0 },
    ],
  },
};

export const feuilleRenommee: Exercise = {
  type: 'quiz',
  id: 'feuille-renommee',
  title: 'Une formule vers une feuille renommée',
  question:
    'La feuille Bilan contient {f:=Feuil1!B6}. Tu renommes Feuil1 en Janvier. Que devient la formule ?',
  choices: [
    { id: 'a', label: '{f:=Janvier!B6}' },
    {
      id: 'b',
      label: '{f:=#REF!}',
      feedback: 'La feuille existe toujours, sous un autre nom : la référence n’est pas cassée.',
    },
    {
      id: 'c',
      label: 'Elle ne change pas',
      feedback: 'Excel met à jour le nom de la feuille dans toutes les formules qui la citent.',
    },
  ],
  correct: ['a'],
  hints: ['Renommer une feuille ne supprime aucune cellule.'],
  solution: { explanation: 'Les formules suivent la feuille renommée : {f:=Janvier!B6}.' },
};
