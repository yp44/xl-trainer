import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-somme-si',
  title: 'Les fonctions SOMME.SI et SOMME.SI.ENS',
  description: 'Additionner seulement les lignes qui remplissent un ou plusieurs critères.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 10,
  durationMinutes: 20,
  prerequisites: ['fonction-nb-si'],
  tags: ['fiche', 'conditionnel', 'additionner'],
  functionsCovered: ['SUMIF', 'SUMIFS'],
  version: '1.0.0',
});
