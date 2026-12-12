import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'projet-final',
  title: 'Projet intermédiaire : suivi commercial',
  description:
    'Mener un cas complet sur un fichier de ventes : nettoyer les noms, rechercher des taux, calculer des commissions, faire des totaux par région et sortir la liste des vendeurs primés.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 12,
  durationMinutes: 60,
  prerequisites: [
    'fonctions-logiques',
    'calculs-conditionnels',
    'fonctions-recherche',
    'tableaux-dynamiques',
  ],
  tags: ['projet', 'commissions', 'synthèse'],
  functionsCovered: ['PROPER', 'TRIM', 'XLOOKUP', 'IF', 'SUMIFS', 'UNIQUE', 'SORT', 'FILTER'],
  version: '1.0.0',
});
