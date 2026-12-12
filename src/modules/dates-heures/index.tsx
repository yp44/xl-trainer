import { defineModule } from '@sdk/module';
import Numeros from './steps/01-numeros';
import Durees from './steps/02-durees';
import Heures from './steps/03-heures';
import {
  age,
  celluleDate,
  conges,
  construireDate,
  finDeMois,
  heuresTravaillees,
  joursOuvres,
  joursRestants,
  moisCommande,
} from './exercises';

export default defineModule({
  id: 'dates-heures',
  steps: [
    {
      kind: 'explanation',
      id: 'numeros',
      title: 'Une date est un nombre',
      Component: Numeros,
      demo: {
        rows: 5,
        cols: 3,
        cells: {
          A1: { v: '2026-03-15', format: 'date' },
          B1: 46096,
          A2: '=DATE(2026,3,15)',
          B2: '=YEAR(A2)',
        },
        columnWidths: { A: 110 },
      },
    },
    { kind: 'exercise', id: 'cellule-date', exercise: celluleDate },
    { kind: 'exercise', id: 'construire-date', exercise: construireDate },
    { kind: 'exercise', id: 'mois-commande', exercise: moisCommande },
    {
      kind: 'explanation',
      id: 'durees',
      title: 'Calculer des durées',
      Component: Durees,
      demo: {
        rows: 5,
        cols: 3,
        today: '2026-03-15',
        cells: {
          A1: { v: '1990-05-12', format: 'date' },
          B1: '=TODAY()',
          C1: '=DATEDIF(A1,B1,"Y")',
          A2: '=EOMONTH(B1,0)',
        },
        formats: { A2: 'date' },
        columnWidths: { A: 110, B: 110 },
      },
    },
    { kind: 'exercise', id: 'jours-restants', exercise: joursRestants },
    { kind: 'exercise', id: 'age', exercise: age },
    { kind: 'exercise', id: 'jours-ouvres', exercise: joursOuvres },
    { kind: 'exercise', id: 'fin-de-mois', exercise: finDeMois },
    {
      kind: 'explanation',
      id: 'heures',
      title: 'Les heures sont des fractions de jour',
      Component: Heures,
      demo: {
        rows: 4,
        cols: 4,
        cells: {
          A1: { v: '08:30', format: 'time' },
          B1: { v: '10:00', format: 'time' },
          C1: { v: '=B1-A1', format: 'time' },
          D1: { v: '=(B1-A1)*24', format: 'number' },
        },
      },
    },
    { kind: 'exercise', id: 'heures-travaillees', exercise: heuresTravaillees },
    { kind: 'exercise', id: 'conges', exercise: conges },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
