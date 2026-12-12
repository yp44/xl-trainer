import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'trier-filtrer',
  title: 'Trier et filtrer',
  description:
    'Trier un tableau sur une ou plusieurs colonnes sans séparer les lignes, puis filtrer pour n’afficher que certaines lignes, sans rien supprimer.',
  level: 'debutant',
  path: 'debutant',
  order: 10,
  durationMinutes: 25,
  prerequisites: ['selectionner-naviguer'],
  tags: ['tri', 'filtre', 'tableau'],
  functionsCovered: [],
  version: '1.0.0',
});
