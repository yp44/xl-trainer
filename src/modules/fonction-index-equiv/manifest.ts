import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-index-equiv',
  title: 'Les fonctions INDEX, EQUIV et EQUIVX',
  description: 'Lire une cellule par sa position, trouver la position d’une valeur, et combiner les deux.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 14,
  durationMinutes: 25,
  prerequisites: ['fonction-recherchev'],
  tags: ['fiche', 'recherche'],
  functionsCovered: ['INDEX', 'MATCH', 'XMATCH'],
  version: '1.0.0',
});
