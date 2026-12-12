import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-et-ou',
  title: 'Les fonctions ET, OU, NON et OUX',
  description:
    'Combiner plusieurs conditions, et éviter les écritures qui ont l’air justes mais ne le sont pas.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 6,
  durationMinutes: 15,
  prerequisites: ['fonction-si'],
  tags: ['fiche', 'logique', 'conditions'],
  functionsCovered: ['AND', 'OR', 'NOT', 'XOR'],
  version: '1.0.0',
});
