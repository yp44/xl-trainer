import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'recopie-series',
  title: 'Recopier des formules et créer des séries',
  description:
    'Recopier une formule avec la poignée de recopie, comprendre le décalage des références et créer des séries de nombres, de jours et de mois.',
  level: 'debutant',
  path: 'debutant',
  order: 5,
  durationMinutes: 25,
  prerequisites: ['premieres-formules'],
  tags: ['recopie', 'poignée', 'séries', 'formules'],
  functionsCovered: [],
  version: '1.0.0',
});
