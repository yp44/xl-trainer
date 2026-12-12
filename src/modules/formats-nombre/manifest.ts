import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'formats-nombre',
  title: 'Formats de nombre',
  description:
    'Afficher des montants, des pourcentages et des dates avec le bon format, comprendre qu’un format change l’affichage et pas la valeur, et éviter les pièges du pourcentage et du texte.',
  level: 'debutant',
  path: 'debutant',
  order: 8,
  durationMinutes: 25,
  prerequisites: ['saisir-donnees'],
  tags: ['formats', 'monétaire', 'pourcentage', 'dates'],
  functionsCovered: [],
  version: '1.0.0',
});
