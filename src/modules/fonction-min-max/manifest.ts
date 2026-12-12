import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-min-max',
  title: 'Les fonctions MIN, MAX, GRANDE.VALEUR et PETITE.VALEUR',
  description: 'Trouver la plus petite et la plus grande valeur d’une liste, puis la 2e, la 3e…',
  level: 'debutant',
  path: 'fonctions',
  order: 4,
  durationMinutes: 15,
  prerequisites: ['premieres-formules'],
  tags: ['fiche', 'minimum', 'maximum', 'classement'],
  functionsCovered: ['MIN', 'MAX', 'LARGE', 'SMALL'],
  version: '1.0.0',
});
