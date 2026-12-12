import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-filtre-trier-unique',
  title: 'Les fonctions FILTRE, TRIER, TRIERPAR et UNIQUE',
  description:
    'Les fonctions qui renvoient une liste entière : filtrer, trier et dédoublonner avec une seule formule.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 23,
  durationMinutes: 30,
  prerequisites: ['tableaux-dynamiques'],
  tags: ['fiche', 'tableaux dynamiques'],
  functionsCovered: ['FILTER', 'SORT', 'SORTBY', 'UNIQUE'],
  version: '1.0.0',
});
