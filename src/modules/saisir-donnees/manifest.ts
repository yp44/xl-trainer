import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'saisir-donnees',
  title: 'Saisir et modifier des données',
  description:
    'Saisir du texte, des nombres et des dates, modifier ou effacer une cellule, et distinguer la valeur stockée de la valeur affichée.',
  level: 'debutant',
  path: 'debutant',
  order: 2,
  durationMinutes: 25,
  prerequisites: ['decouvrir-interface'],
  tags: ['saisie', 'texte', 'nombres', 'dates', 'modifier'],
  functionsCovered: [],
  version: '1.0.0',
});
