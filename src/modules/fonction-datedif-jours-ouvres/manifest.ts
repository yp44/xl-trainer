import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-datedif-jours-ouvres',
  title: 'Les fonctions DATEDIF et NB.JOURS.OUVRES',
  description: 'Mesurer un écart entre deux dates en années, mois ou jours, et compter les jours ouvrés.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 21,
  durationMinutes: 25,
  prerequisites: ['fonction-dates-base'],
  tags: ['fiche', 'dates'],
  functionsCovered: ['DATEDIF', 'NETWORKDAYS', 'NETWORKDAYS.INTL'],
  version: '1.0.0',
});
