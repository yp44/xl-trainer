import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-nbcar-supprespace',
  title: 'Les fonctions NBCAR et SUPPRESPACE',
  description: 'Compter les caractères d’un texte et nettoyer les espaces en trop.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 18,
  durationMinutes: 15,
  prerequisites: ['fonction-gauche-droite-stxt'],
  tags: ['fiche', 'texte', 'nettoyage'],
  functionsCovered: ['LEN', 'TRIM'],
  version: '1.0.0',
});
