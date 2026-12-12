import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-recherchex',
  title: 'La fonction RECHERCHEX',
  description:
    'La recherche moderne : dans n’importe quel sens, avec une valeur si absent et des modes de correspondance.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 13,
  durationMinutes: 25,
  prerequisites: ['fonction-si'],
  tags: ['fiche', 'recherche'],
  functionsCovered: ['XLOOKUP'],
  version: '1.0.0',
});
