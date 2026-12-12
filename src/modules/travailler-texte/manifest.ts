import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'travailler-texte',
  title: 'Travailler avec du texte',
  description:
    'Extraire une partie d’un texte, mesurer sa longueur, nettoyer des saisies, chercher un caractère et assembler des textes.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 3,
  durationMinutes: 40,
  prerequisites: ['fonctions-de-base'],
  tags: ['texte', 'nettoyage', 'extraction'],
  functionsCovered: [
    'LEFT',
    'RIGHT',
    'MID',
    'LEN',
    'TRIM',
    'UPPER',
    'LOWER',
    'PROPER',
    'FIND',
    'SEARCH',
    'SUBSTITUTE',
    'CONCAT',
    'TEXTJOIN',
  ],
  version: '1.0.0',
});
