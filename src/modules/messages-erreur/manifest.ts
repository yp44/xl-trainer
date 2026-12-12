import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'messages-erreur',
  title: 'Comprendre et corriger les erreurs',
  description:
    'Reconnaître les messages d’erreur d’Excel, comprendre leur cause, suivre une erreur qui se propage et réparer les formules.',
  level: 'debutant',
  path: 'debutant',
  order: 11,
  durationMinutes: 30,
  prerequisites: ['fonctions-de-base'],
  tags: ['erreurs', 'débogage', 'formules'],
  functionsCovered: [],
  version: '1.0.0',
});
