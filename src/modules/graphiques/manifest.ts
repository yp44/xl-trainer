import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'graphiques',
  title: 'Graphiques',
  description:
    'Choisir le bon type de graphique, sélectionner les bonnes données avant de le créer, puis lire un graphique d’un œil critique.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 13,
  durationMinutes: 40,
  prerequisites: ['trier-filtrer'],
  tags: ['graphiques', 'analyse', 'visualisation'],
  functionsCovered: [],
  version: '1.0.0',
});
