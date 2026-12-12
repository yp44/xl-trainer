import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-somme',
  title: 'La fonction SOMME',
  description: 'Additionner des cellules, des plages et des nombres, et comprendre ce que SOMME ignore.',
  level: 'debutant',
  path: 'fonctions',
  order: 1,
  durationMinutes: 15,
  prerequisites: ['premieres-formules'],
  tags: ['fiche', 'addition', 'total'],
  functionsCovered: ['SUM'],
  version: '1.0.0',
});
