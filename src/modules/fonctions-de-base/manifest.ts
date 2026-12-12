import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonctions-de-base',
  title: 'Fonctions de base et somme automatique',
  description:
    'Écrire une fonction, utiliser SOMME, MOYENNE, MIN, MAX, NB et NBVAL, et le bouton Somme automatique.',
  level: 'debutant',
  path: 'debutant',
  order: 7,
  durationMinutes: 35,
  prerequisites: ['premieres-formules'],
  tags: ['formules', 'fonctions', 'statistiques'],
  functionsCovered: ['SUM', 'AVERAGE', 'MIN', 'MAX', 'COUNT', 'COUNTA'],
  version: '1.0.0',
});
