import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'feuilles-et-noms',
  title: 'Références entre feuilles et plages nommées',
  description:
    'Lire une cellule d’une autre feuille, faire la synthèse de feuilles mensuelles, nommer une cellule et utiliser ce nom dans les formules.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 7,
  durationMinutes: 30,
  prerequisites: ['references-relatives-absolues', 'lignes-colonnes-feuilles'],
  tags: ['feuilles', 'noms', 'références'],
  functionsCovered: [],
  version: '1.0.0',
});
