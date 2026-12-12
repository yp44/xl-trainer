import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-nb-si',
  title: 'Les fonctions NB.SI et NB.SI.ENS',
  description: 'Compter les lignes qui remplissent un ou plusieurs critères.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 9,
  durationMinutes: 20,
  prerequisites: ['fonction-si'],
  tags: ['fiche', 'conditionnel', 'compter'],
  functionsCovered: ['COUNTIF', 'COUNTIFS'],
  version: '1.0.0',
});
