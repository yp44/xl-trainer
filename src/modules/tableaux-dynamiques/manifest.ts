import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'tableaux-dynamiques',
  title: 'Tableaux dynamiques',
  description:
    'Écrire une seule formule qui remplit plusieurs cellules : extraire, trier et dédoublonner une liste avec FILTRE, TRIER et UNIQUE, et réutiliser le résultat avec #.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 11,
  durationMinutes: 45,
  prerequisites: ['calculs-conditionnels', 'fonctions-recherche'],
  tags: ['tableaux dynamiques', 'débordement', 'listes'],
  functionsCovered: ['FILTER', 'SORT', 'SORTBY', 'UNIQUE', 'SEQUENCE'],
  version: '1.0.0',
});
