import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonctions-logiques',
  title: 'Fonctions logiques : SI, ET, OU',
  description:
    'Écrire un test logique, choisir entre deux résultats avec SI, combiner des conditions avec ET et OU, imbriquer des tests et gérer les erreurs.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 1,
  durationMinutes: 40,
  prerequisites: ['fonctions-de-base', 'messages-erreur'],
  tags: ['logique', 'conditions'],
  functionsCovered: ['IF', 'AND', 'OR', 'NOT', 'IFS', 'IFERROR'],
  version: '1.0.0',
});
