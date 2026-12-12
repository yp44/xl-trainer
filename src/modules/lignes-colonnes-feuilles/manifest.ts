import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'lignes-colonnes-feuilles',
  title: 'Lignes, colonnes et feuilles',
  description:
    'Insérer et supprimer des lignes et des colonnes en voyant les formules s’adapter, masquer et élargir des colonnes, renommer et ranger les onglets.',
  level: 'debutant',
  path: 'debutant',
  order: 9,
  durationMinutes: 25,
  prerequisites: ['references-relatives-absolues'],
  tags: ['lignes', 'colonnes', 'feuilles', 'onglets'],
  functionsCovered: [],
  version: '1.0.0',
});
