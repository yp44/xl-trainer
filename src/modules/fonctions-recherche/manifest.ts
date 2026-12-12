import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonctions-recherche',
  title: 'Fonctions de recherche : RECHERCHEX et RECHERCHEV',
  description:
    'Retrouver une information dans une table avec RECHERCHEX, connaître les pièges de RECHERCHEV, utiliser un barème et INDEX + EQUIV.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 5,
  durationMinutes: 50,
  prerequisites: ['fonctions-logiques', 'references-relatives-absolues'],
  tags: ['recherche', 'tables'],
  functionsCovered: ['XLOOKUP', 'VLOOKUP', 'INDEX', 'MATCH'],
  version: '1.0.0',
});
