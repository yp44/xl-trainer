import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-sommeprod',
  title: 'La fonction SOMMEPROD',
  description: 'Multiplier des plages ligne à ligne et additionner, avec ou sans conditions.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 22,
  durationMinutes: 20,
  prerequisites: ['fonction-somme-si'],
  tags: ['fiche', 'mathématiques', 'conditionnel'],
  functionsCovered: ['SUMPRODUCT'],
  version: '1.0.0',
});
