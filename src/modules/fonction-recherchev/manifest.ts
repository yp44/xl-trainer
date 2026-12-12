import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-recherchev',
  title: 'Les fonctions RECHERCHEV et RECHERCHEH',
  description:
    'Retrouver une information dans un tableau à partir d’une clé, et éviter les pièges classiques.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 12,
  durationMinutes: 25,
  prerequisites: ['fonction-si'],
  tags: ['fiche', 'recherche'],
  functionsCovered: ['VLOOKUP', 'HLOOKUP'],
  version: '1.0.0',
});
