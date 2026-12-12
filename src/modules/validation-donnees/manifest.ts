import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'validation-donnees',
  title: 'Validation des données',
  description:
    'Proposer une liste de choix dans une cellule, limiter la saisie à des nombres ou des dates, afficher un message de saisie et une alerte d’erreur.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 9,
  durationMinutes: 25,
  prerequisites: ['fonctions-de-base'],
  tags: ['saisie', 'listes', 'contrôle'],
  functionsCovered: [],
  version: '1.0.0',
});
