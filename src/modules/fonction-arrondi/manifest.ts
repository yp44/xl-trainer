import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-arrondi',
  title: 'Les fonctions ARRONDI, ENT et ARRONDI.AU.MULTIPLE',
  description: 'Arrondir vraiment une valeur, vers le haut, vers le bas ou à un multiple.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 15,
  durationMinutes: 20,
  prerequisites: ['formats-nombre'],
  tags: ['fiche', 'arrondi', 'mathématiques'],
  functionsCovered: ['ROUND', 'ROUNDUP', 'ROUNDDOWN', 'INT', 'MROUND'],
  version: '1.0.0',
});
