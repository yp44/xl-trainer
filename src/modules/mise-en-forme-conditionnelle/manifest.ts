import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'mise-en-forme-conditionnelle',
  title: 'Mise en forme conditionnelle',
  description:
    'Mettre en évidence des cellules selon leur valeur, colorer une ligne entière avec une règle basée sur une formule, gérer l’ordre et la suppression des règles.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 8,
  durationMinutes: 30,
  prerequisites: ['fonctions-logiques'],
  tags: ['mise en forme', 'conditions'],
  functionsCovered: [],
  version: '1.0.0',
});
