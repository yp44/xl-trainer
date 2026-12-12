import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-moyenne-si',
  title: 'Les fonctions MOYENNE.SI, MAX.SI.ENS et MIN.SI.ENS',
  description:
    'Calculer une moyenne, un maximum ou un minimum sur les seules lignes qui remplissent des critères.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 11,
  durationMinutes: 20,
  prerequisites: ['fonction-somme-si', 'fonction-sierreur'],
  tags: ['fiche', 'conditionnel', 'statistiques'],
  functionsCovered: ['AVERAGEIF', 'AVERAGEIFS', 'MAXIFS', 'MINIFS'],
  version: '1.0.0',
});
