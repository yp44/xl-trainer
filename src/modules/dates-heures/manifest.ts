import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'dates-heures',
  title: 'Dates et heures',
  description:
    'Comprendre les numéros de série, construire et décomposer une date, calculer des durées en jours, en années et en jours ouvrés, et compter des heures.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 4,
  durationMinutes: 45,
  prerequisites: ['formats-nombre'],
  tags: ['dates', 'heures', 'durées', 'jours ouvrés'],
  functionsCovered: ['DATE', 'YEAR', 'MONTH', 'DAY', 'TODAY', 'DATEDIF', 'NETWORKDAYS', 'WORKDAY', 'EOMONTH'],
  version: '1.0.0',
});
