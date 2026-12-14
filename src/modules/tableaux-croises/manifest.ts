import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'tableaux-croises',
  title: 'Tableaux croisés dynamiques',
  description:
    'Résumer une liste de ventes par catégories avec un tableau croisé dynamique : champs en lignes, en colonnes et en valeurs, somme ou nombre, actualisation.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 14,
  durationMinutes: 50,
  prerequisites: ['calculs-conditionnels', 'trier-filtrer'],
  tags: ['tableaux croisés', 'synthèse', 'analyse'],
  functionsCovered: [],
  version: '1.0.0',
});
