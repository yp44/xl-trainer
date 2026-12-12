import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-si',
  title: 'La fonction SI',
  description:
    'Choisir entre deux résultats selon un test : syntaxe, guillemets, et que se passe-t-il sans troisième argument.',
  level: 'debutant',
  path: 'fonctions',
  order: 5,
  durationMinutes: 20,
  prerequisites: ['premieres-formules'],
  tags: ['fiche', 'condition', 'logique'],
  functionsCovered: ['IF'],
  version: '1.0.0',
});
