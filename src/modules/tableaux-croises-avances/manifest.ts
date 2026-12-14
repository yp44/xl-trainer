import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'tableaux-croises-avances',
  title: 'Tableaux croisés dynamiques avancés',
  description:
    'Aller plus loin avec les tableaux croisés dynamiques : deux champs en lignes, plusieurs calculs (Moyenne, Max, Min), pourcentages du total, tri, filtres et source dans un tableau.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 15,
  durationMinutes: 60,
  prerequisites: ['tableaux-croises', 'tableaux-structures'],
  tags: ['tableaux croisés', 'synthèse', 'analyse', 'filtres'],
  functionsCovered: [],
  version: '1.0.0',
});
