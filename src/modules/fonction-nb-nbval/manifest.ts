import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-nb-nbval',
  title: 'Les fonctions NB, NBVAL et NB.VIDE',
  description: 'Compter les nombres, les cellules remplies et les cellules vides d’une plage.',
  level: 'debutant',
  path: 'fonctions',
  order: 3,
  durationMinutes: 15,
  prerequisites: ['premieres-formules'],
  tags: ['fiche', 'compter', 'statistiques'],
  functionsCovered: ['COUNT', 'COUNTA', 'COUNTBLANK'],
  version: '1.0.0',
});
