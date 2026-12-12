import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-gauche-droite-stxt',
  title: 'Les fonctions GAUCHE, DROITE et STXT',
  description: 'Extraire une partie d’un texte : le début, la fin ou un morceau au milieu.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 17,
  durationMinutes: 20,
  prerequisites: ['premieres-formules'],
  tags: ['fiche', 'texte'],
  functionsCovered: ['LEFT', 'RIGHT', 'MID'],
  version: '1.0.0',
});
