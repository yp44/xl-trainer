import type { Exercise } from '@sdk/exercises';
import { classe } from './data';

const dv = { validation: true };

export const ouiNon: Exercise = {
  type: 'manipulation',
  id: 'oui-non',
  title: 'Oui ou Non',
  instructions:
    'Dans {cell:C2:C9}, n’autorise que « Oui » ou « Non », avec une liste déroulante dans la cellule.',
  sheet: classe(),
  features: dv,
  checks: [{ kind: 'validation', range: 'C2:C9', like: { kind: 'list', source: 'Oui,Non' } }],
  hints: [
    'Une validation des données de type Liste propose les choix dans une flèche à côté de la cellule.',
    'Sélectionne {cell:C2:C9}, puis Validation des données, Autoriser : Liste.',
    'Dans Source, tape Oui;Non et garde « Liste déroulante dans la cellule » cochée.',
  ],
  solution: {
    explanation:
      'La source Oui;Non sépare les choix par un point-virgule (une virgule en anglais), comme les arguments d’une fonction.',
    apply: [{ validation: { range: 'C2:C9', kind: 'list', source: 'Oui,Non' } }],
  },
};

export const notesSur20: Exercise = {
  type: 'manipulation',
  id: 'notes-sur-20',
  title: 'Des notes sur 20',
  instructions:
    'Dans {cell:B2:B9}, n’autorise que les nombres décimaux compris entre {num:0} et {num:20}, et écris un message d’erreur qui explique la règle.',
  sheet: classe(),
  features: dv,
  checks: [
    {
      kind: 'validation',
      range: 'B2:B9',
      like: { kind: 'decimal', operator: 'between', values: ['0', '20'] },
      requireErrorMessage: true,
    },
  ],
  hints: [
    'Une note peut être {num:12.5} : « Nombre entier » ne suffit pas.',
    'Sélectionne {cell:B2:B9}, Validation des données, Autoriser : Décimal, Données : comprise entre, Minimum {num:0}, Maximum {num:20}.',
    'Dans « Alerte d’erreur », tape un message comme « La note doit être comprise entre 0 et 20 ».',
  ],
  solution: {
    explanation:
      '« Décimal comprise entre 0 et 20 » accepte {num:0}, {num:12.5} et {num:20}, et refuse {num:21}, {num:-1} et le texte. Le message d’erreur remplace le message général d’Excel.',
    apply: [
      {
        validation: {
          range: 'B2:B9',
          kind: 'decimal',
          operator: 'between',
          values: ['0', '20'],
          error: { title: 'Note invalide', text: 'La note doit être comprise entre 0 et 20.' },
        },
      },
    ],
  },
};

export const valeurExistante: Exercise = {
  type: 'quiz',
  id: 'valeur-existante',
  title: 'Une note déjà saisie',
  question:
    '{cell:B5} contient {num:25}. Tu ajoutes ensuite sur {cell:B2:B9} la règle « Décimal compris entre {num:0} et {num:20} ». Que devient {cell:B5} ?',
  choices: [
    { id: 'a', label: 'Rien : {num:25} reste, la règle contrôle seulement les nouvelles saisies' },
    {
      id: 'b',
      label: 'La cellule est vidée',
      feedback: 'Ajouter une règle ne modifie jamais le contenu des cellules.',
    },
    {
      id: 'c',
      label: 'Excel refuse d’ajouter la règle',
      feedback: 'Excel ajoute la règle sans regarder les valeurs déjà saisies.',
    },
  ],
  correct: ['a'],
  hints: ['Quand Excel vérifie-t-il une validation : à la saisie, ou à la création de la règle ?'],
  solution: {
    explanation:
      'La validation agit au moment où tu valides une saisie. {num:25} était là avant : il reste, sans alerte. Tu ne pourras pas le retaper dans la cellule.',
  },
};

export const collerRemplace: Exercise = {
  type: 'quiz',
  id: 'coller-remplace',
  title: 'Un copier-coller sur une liste',
  question:
    '{cell:C3} a la liste Oui;Non. Tu copies {cell:F3}, une cellule vide sans validation, et tu la colles sur {cell:C3} avec un simple Ctrl+V. Que devient la liste de {cell:C3} ?',
  choices: [
    {
      id: 'a',
      label: 'Elle reste : on peut toujours choisir Oui ou Non',
      feedback: 'Le collage ordinaire colle tout ce que contient la cellule copiée, validation comprise.',
    },
    { id: 'b', label: 'Elle disparaît : {cell:C3} prend la validation de {cell:F3}, c’est-à-dire aucune' },
    {
      id: 'c',
      label: 'Excel refuse le collage, car une cellule vide n’est ni Oui ni Non',
      feedback: 'La règle contrôle ce qui est tapé dans la cellule, pas ce qui est collé.',
    },
  ],
  correct: ['b'],
  hints: ['Un collage ordinaire copie la valeur, le format… et quoi d’autre ?'],
  solution: {
    explanation:
      'Ctrl+V colle tout, y compris la validation de la cellule copiée. Pour garder la liste, colle les valeurs seules (Collage spécial, Valeurs).',
  },
};

export const statutListe: Exercise = {
  type: 'manipulation',
  id: 'statut-liste',
  title: 'Une liste qui suit la plage',
  instructions:
    'Dans {cell:D2:D9}, propose la liste des statuts écrits en {cell:G2:G5}, avec une source qui lit la plage : si la liste en G change, les choix doivent suivre.',
  sheet: classe(),
  features: dv,
  checks: [
    {
      kind: 'validation',
      range: 'D2:D9',
      like: { kind: 'list', source: '=$G$2:$G$5' },
      perturb: [{ set: { G3: 'Malade', G5: 'Dispensé' }, label: 'quand la liste des statuts change' }],
    },
  ],
  hints: [
    'Taper les statuts à la main dans Source ne suivrait pas les changements de la colonne G.',
    'Dans Source, écris une plage qui commence par = .',
    'Sélectionne {cell:D2:D9} depuis {cell:D2}, Autoriser : Liste, Source : =$G$2:$G$5.',
  ],
  solution: {
    explanation:
      'La source =$G$2:$G$5 lit la plage : si « Absent » devient « Malade » en {cell:G3}, la liste propose « Malade ». Les $ gardent la même plage pour toutes les cellules de {cell:D2:D9}.',
    apply: [{ validation: { range: 'D2:D9', kind: 'list', source: '=$G$2:$G$5' } }],
  },
};

export const dateRendu: Exercise = {
  type: 'manipulation',
  id: 'date-rendu',
  title: 'Une date de rendu dans le trimestre',
  instructions:
    'Dans {cell:E2:E9}, n’autorise que les dates comprises entre le {date:2026-09-01} et le {date:2026-12-18}, et ajoute un message de saisie qui rappelle ces dates.',
  sheet: classe(),
  features: dv,
  checks: [
    {
      kind: 'validation',
      range: 'E2:E9',
      like: { kind: 'date', operator: 'between', values: ['=DATE(2026,9,1)', '=DATE(2026,12,18)'] },
      requireInputMessage: true,
    },
  ],
  hints: [
    'Une date est un nombre pour Excel : la règle Date compare ces nombres.',
    'Sélectionne {cell:E2:E9}, Autoriser : Date, Données : comprise entre, puis les deux dates.',
    'Tape 01/09/2026 et 18/12/2026, puis remplis l’onglet « Message de saisie ».',
  ],
  solution: {
    explanation:
      'La règle Date accepte le {date:2026-09-01}, le {date:2026-12-18} et les jours entre les deux. Le message de saisie s’affiche dès que tu sélectionnes une cellule de {cell:E2:E9}.',
    apply: [
      {
        validation: {
          range: 'E2:E9',
          kind: 'date',
          operator: 'between',
          values: ['=DATE(2026,9,1)', '=DATE(2026,12,18)'],
          input: { title: 'Date de rendu', text: 'Entre le 01/09/2026 et le 18/12/2026.' },
        },
      },
    ],
  },
};
