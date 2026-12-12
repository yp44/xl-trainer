import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-trouve-cherche-substitue',
  title: 'Les fonctions TROUVE, CHERCHE, SUBSTITUE et REMPLACER',
  description: 'Trouver la position d’un texte dans un autre, et remplacer une partie d’un texte.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 24,
  durationMinutes: 20,
  prerequisites: ['fonction-gauche-droite-stxt'],
  tags: ['fiche', 'texte'],
  functionsCovered: ['FIND', 'SEARCH', 'SUBSTITUTE', 'REPLACE'],
  version: '1.0.0',
});
