import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-sierreur',
  title: 'Les fonctions SIERREUR et SI.NON.DISP',
  description: 'Remplacer une erreur par une valeur de secours, sans cacher les vraies erreurs.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 7,
  durationMinutes: 15,
  prerequisites: ['fonction-si', 'fonctions-recherche'],
  tags: ['fiche', 'erreurs', 'logique'],
  functionsCovered: ['IFERROR', 'IFNA'],
  version: '1.0.0',
});
