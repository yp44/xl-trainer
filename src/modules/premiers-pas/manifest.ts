import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'premiers-pas',
  title: 'Premiers pas avec les formules',
  description: 'Écrire ta première formule, comprendre le signe = et additionner une colonne avec SOMME.',
  level: 'debutant',
  path: 'debutant',
  order: 5,
  durationMinutes: 10,
  tags: ['formules'],
  functionsCovered: ['SUM'],
  version: '1.0.0',
});
