import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'selectionner-naviguer',
  title: 'Sélectionner et se déplacer',
  description:
    'Sélectionner une plage, une ligne ou une colonne, étendre une sélection au clavier et sauter au bord des données.',
  level: 'debutant',
  path: 'debutant',
  order: 3,
  durationMinutes: 20,
  prerequisites: ['decouvrir-interface'],
  tags: ['sélection', 'plage', 'clavier', 'navigation'],
  functionsCovered: [],
  version: '1.0.0',
});
