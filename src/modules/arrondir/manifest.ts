import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'arrondir',
  title: 'Arrondir',
  description:
    'Distinguer l’arrondi affiché de l’arrondi calculé, et arrondir avec ARRONDI, ARRONDI.SUP, ARRONDI.INF, ENT et ARRONDI.AU.MULTIPLE.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 6,
  durationMinutes: 25,
  prerequisites: ['formats-nombre'],
  tags: ['arrondi', 'calcul', 'facture'],
  functionsCovered: ['ROUND', 'ROUNDUP', 'ROUNDDOWN', 'INT', 'MROUND'],
  version: '1.0.0',
});
