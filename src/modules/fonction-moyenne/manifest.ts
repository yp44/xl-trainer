import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-moyenne',
  title: 'La fonction MOYENNE',
  description: 'Calculer une moyenne et savoir quelles cellules comptent : vides ignorées, zéros comptés.',
  level: 'debutant',
  path: 'fonctions',
  order: 2,
  durationMinutes: 15,
  prerequisites: ['premieres-formules'],
  tags: ['fiche', 'moyenne', 'statistiques'],
  functionsCovered: ['AVERAGE'],
  version: '1.0.0',
});
