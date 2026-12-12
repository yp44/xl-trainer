import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'projet-debutant',
  title: 'Projet débutant : budget personnel',
  description:
    'Construire un budget trimestriel complet : trier les postes, calculer les totaux, la part de chaque poste avec une référence absolue, et mettre en forme.',
  level: 'debutant',
  path: 'debutant',
  order: 12,
  durationMinutes: 40,
  prerequisites: ['references-relatives-absolues', 'fonctions-de-base', 'formats-nombre', 'trier-filtrer'],
  tags: ['projet', 'budget', 'synthèse'],
  functionsCovered: ['SUM', 'MAX'],
  version: '1.0.0',
});
