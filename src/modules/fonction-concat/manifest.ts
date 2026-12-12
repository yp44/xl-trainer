import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-concat',
  title: 'Les fonctions CONCAT, JOINDRE.TEXTE et l’opérateur &',
  description: 'Assembler des textes et des valeurs de plusieurs cellules.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 16,
  durationMinutes: 20,
  prerequisites: ['premieres-formules'],
  tags: ['fiche', 'texte'],
  functionsCovered: ['CONCAT', 'TEXTJOIN', 'CONCATENATE'],
  version: '1.0.0',
});
