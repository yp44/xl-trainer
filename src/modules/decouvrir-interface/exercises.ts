import type { Exercise } from '@sdk/exercises';
import { commandes } from './data';

const lectureSeule = { edit: false, fillHandle: false, copyPaste: false, autosum: false };

export const zoneNom: Exercise = {
  type: 'quiz',
  id: 'zone-nom',
  title: 'La zone Nom',
  question: 'À quoi sert la zone Nom, la petite case à gauche de la barre de formule ?',
  choices: [
    {
      id: 'a',
      label: 'À donner un titre au classeur',
      feedback: 'Le titre du classeur est le nom du fichier, pas la zone Nom.',
    },
    { id: 'b', label: 'À afficher l’adresse de la cellule active et à aller à une autre cellule' },
    {
      id: 'c',
      label: 'À écrire le contenu de la cellule',
      feedback: 'Le contenu se lit et se modifie dans la barre de formule, juste à droite.',
    },
  ],
  correct: ['b'],
  hints: ['Clique sur une cellule de la feuille et regarde ce qui change dans la zone Nom.'],
  solution: {
    explanation:
      'La zone Nom affiche l’adresse de la cellule active, par exemple C4. Tape une adresse dedans puis {kbd:Entrée} pour y aller.',
  },
};

export const cliquerCellule: Exercise = {
  type: 'manipulation',
  id: 'cliquer-c4',
  title: 'Sélectionner une cellule',
  instructions: 'Clique sur la cellule {cell:C4} : colonne C, ligne 4.',
  sheet: commandes(),
  features: lectureSeule,
  checks: [{ kind: 'selection', range: 'C4' }],
  hints: ['Repère la lettre C en haut de la feuille, puis descends jusqu’à la ligne 4.'],
  solution: {
    explanation:
      'La cellule C4 est à l’intersection de la colonne C et de la ligne 4. Elle contient 240,00 €.',
    apply: [{ select: 'C4' }],
  },
};

export const allerZoneNom: Exercise = {
  type: 'manipulation',
  id: 'aller-zone-nom',
  title: 'Aller loin avec la zone Nom',
  instructions:
    'La cellule {cell:E25} est hors de l’écran. Clique dans la zone Nom, tape E25 puis appuie sur {kbd:Entrée}.',
  sheet: { rows: 30, cols: 8, cells: { E25: 'Bravo, tu y es !' } },
  features: lectureSeule,
  checks: [{ kind: 'selection', range: 'E25' }],
  hints: [
    'La zone Nom est la case à gauche de la barre de formule ; elle affiche A1 pour l’instant.',
    'Les minuscules sont acceptées : e25 fonctionne aussi.',
  ],
  solution: {
    explanation:
      'Taper une adresse dans la zone Nom puis {kbd:Entrée} sélectionne cette cellule, même très loin.',
    apply: [{ select: 'E25' }],
  },
};

export const adresseCellule: Exercise = {
  type: 'quiz',
  id: 'adresse-cellule',
  title: 'Lire une adresse',
  question: 'Dans la feuille ci-dessous, quelle est l’adresse de la cellule qui contient « Ici » ?',
  sheet: { rows: 6, cols: 5, cells: { C4: { v: 'Ici', bold: true } } },
  choices: [
    { id: 'a', label: 'C4' },
    {
      id: 'b',
      label: '4C',
      feedback: 'Une adresse commence toujours par la colonne (lettre), puis la ligne (numéro).',
    },
    { id: 'c', label: 'D3', feedback: 'Compte encore : la cellule est dans la troisième colonne.' },
    { id: 'd', label: 'C:4', feedback: 'Une adresse s’écrit sans séparateur entre la lettre et le numéro.' },
  ],
  correct: ['a'],
  hints: ['Lis d’abord la lettre de la colonne, puis le numéro de la ligne.'],
  solution: { explanation: 'La cellule est dans la colonne C et la ligne 4 : son adresse est C4.' },
};

export const barreFormule: Exercise = {
  type: 'quiz',
  id: 'barre-formule',
  title: 'Ce que montre la barre de formule',
  question:
    'Dans la feuille ci-dessous, {cell:B2} affiche 30. Quand tu sélectionnes B2, que montre la barre de formule ?',
  sheet: { rows: 4, cols: 3, cells: { A2: 10, B2: '=A2*3' } },
  choices: [
    {
      id: 'a',
      label: '30',
      feedback: 'La cellule affiche le résultat, mais la barre de formule montre ce qui est vraiment écrit.',
    },
    { id: 'b', label: '{f:=A2*3}' },
    {
      id: 'c',
      label: 'B2',
      feedback: 'L’adresse de la cellule s’affiche dans la zone Nom, pas dans la barre.',
    },
  ],
  correct: ['b'],
  hints: ['Clique sur B2 dans la feuille et regarde la barre de formule.'],
  solution: {
    explanation:
      'La cellule affiche le résultat (30), la barre de formule montre son contenu réel : la formule {f:=A2*3}.',
  },
};

export const derniereColonne: Exercise = {
  type: 'quiz',
  id: 'derniere-colonne',
  title: 'Les limites d’une feuille',
  question: 'Quelle est la dernière colonne d’une feuille Excel 365 ?',
  choices: [
    { id: 'a', label: 'Z', feedback: 'Après Z viennent AA, AB… : il y a bien plus de 26 colonnes.' },
    { id: 'b', label: 'IV', feedback: 'IV était la dernière colonne jusqu’à Excel 2003 (256 colonnes).' },
    { id: 'c', label: 'XFD' },
    { id: 'd', label: 'ZZZ', feedback: 'Il n’y a pas autant de colonnes : la feuille s’arrête avant.' },
  ],
  correct: ['c'],
  hints: ['Une feuille compte 16 384 colonnes.'],
  solution: {
    explanation:
      'Une feuille compte 16 384 colonnes, de A à XFD, et 1 048 576 lignes. La dernière cellule est XFD1048576.',
  },
};

export const chasseAuTresor: Exercise = {
  type: 'challenge',
  id: 'chasse-au-tresor',
  title: 'Défi : la liste des commandes',
  context: 'Voici la liste des commandes de la semaine. Utilise la feuille pour répondre.',
  sheet: commandes(),
  features: lectureSeule,
  tasks: [
    {
      kind: 'answer',
      question: 'Quel client a passé la commande écrite en {cell:B6} ?',
      answer: 'Martin',
      hints: ['Clique sur le lien B6 : la cellule est sélectionnée dans la feuille.'],
    },
    {
      kind: 'manipulation',
      instructions: 'Sélectionne la cellule qui contient le montant de la commande de ce client.',
      checks: [
        {
          kind: 'selection',
          range: 'C6',
          message: 'Sélectionne le montant de la commande de Martin : même ligne, colonne Montant.',
        },
      ],
      hints: ['Le montant est sur la même ligne que le client, dans la colonne C.'],
    },
    {
      kind: 'answer',
      question: 'Quelle est l’adresse de la cellule que tu viens de sélectionner ?',
      answer: 'C6',
      hints: ['La zone Nom l’affiche.'],
    },
  ],
  hints: ['Les lettres des colonnes sont en haut, les numéros des lignes à gauche.'],
  solution: {
    explanation:
      'B6 contient « Martin ». Son montant est sur la même ligne, en colonne C : la cellule C6 (98,00 €).',
    apply: [{ select: 'C6' }],
  },
};
