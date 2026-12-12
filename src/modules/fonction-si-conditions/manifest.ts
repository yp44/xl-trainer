import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-si-conditions',
  title: 'Les fonctions SI.CONDITIONS et SI.MULTIPLE',
  description: 'Choisir entre plusieurs résultats sans imbriquer des SI.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 8,
  durationMinutes: 20,
  prerequisites: ['fonction-si'],
  tags: ['fiche', 'logique'],
  functionsCovered: ['IFS', 'SWITCH'],
  version: '1.0.0',
});
