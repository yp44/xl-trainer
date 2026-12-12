import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-dates-base',
  title: 'Les fonctions AUJOURDHUI, MAINTENANT, DATE, ANNEE, MOIS, JOUR et JOURSEM',
  description:
    'Obtenir la date du jour, construire une date et en extraire l’année, le mois, le jour ou le jour de la semaine.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 20,
  durationMinutes: 20,
  prerequisites: ['formats-nombre'],
  tags: ['fiche', 'dates'],
  functionsCovered: ['TODAY', 'NOW', 'DATE', 'YEAR', 'MONTH', 'DAY', 'WEEKDAY'],
  version: '1.0.0',
});
