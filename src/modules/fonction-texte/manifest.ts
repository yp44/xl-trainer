import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-texte',
  title: 'La fonction TEXTE',
  description:
    'Convertir un nombre ou une date en texte mis en forme, avec des codes de format qui dépendent de la langue d’Excel.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 19,
  durationMinutes: 25,
  prerequisites: ['formats-nombre'],
  tags: ['fiche', 'texte', 'dates', 'formats'],
  functionsCovered: ['TEXT'],
  version: '1.0.0',
});
