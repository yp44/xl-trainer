import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-decaler-dates',
  title: 'Les fonctions MOIS.DECALER, FIN.MOIS et SERIE.JOUR.OUVRE',
  description: 'Avancer une date d’un nombre de mois ou de jours ouvrés, et trouver une fin de mois.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 26,
  durationMinutes: 20,
  prerequisites: ['fonction-dates-base'],
  tags: ['fiche', 'dates'],
  functionsCovered: ['EDATE', 'EOMONTH', 'WORKDAY'],
  version: '1.0.0',
});
