import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'calculs-conditionnels',
  title: 'Calculs conditionnels : NB.SI, SOMME.SI',
  description:
    'Compter et additionner seulement les lignes qui respectent une ou plusieurs conditions, avec des critères bien écrits.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 2,
  durationMinutes: 45,
  prerequisites: ['fonctions-logiques'],
  tags: ['calculs conditionnels', 'critères'],
  functionsCovered: ['COUNTIF', 'SUMIF', 'AVERAGEIF', 'COUNTIFS', 'SUMIFS'],
  version: '1.0.0',
});
