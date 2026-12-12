import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-majuscule-minuscule',
  title: 'Les fonctions MAJUSCULE, MINUSCULE et NOMPROPRE',
  description:
    'Changer la casse d’un texte : tout en majuscules, tout en minuscules, ou une majuscule à chaque mot.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 25,
  durationMinutes: 15,
  prerequisites: ['premieres-formules'],
  tags: ['fiche', 'texte', 'nettoyage'],
  functionsCovered: ['UPPER', 'LOWER', 'PROPER'],
  version: '1.0.0',
});
