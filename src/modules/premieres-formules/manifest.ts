import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'premieres-formules',
  title: 'Premières formules',
  description:
    'Écrire une formule avec =, utiliser les opérateurs et les parenthèses, assembler du texte et comparer des valeurs.',
  level: 'debutant',
  path: 'debutant',
  order: 4,
  durationMinutes: 30,
  prerequisites: ['saisir-donnees', 'selectionner-naviguer'],
  tags: ['formules', 'opérateurs', 'priorité', 'concaténation'],
  functionsCovered: [],
  version: '1.0.0',
});
