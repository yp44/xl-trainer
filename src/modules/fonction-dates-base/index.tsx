import { defineModule } from '@sdk/module';
import Construire from './steps/01-construire';
import Extraire from './steps/02-extraire';
import { assembler, dateDeborde, dimancheDefaut, echeances, joursEcoules, weekEnd } from './exercises';

export default defineModule({
  id: 'fonction-dates-base',
  steps: [
    {
      kind: 'explanation',
      id: 'construire',
      title: 'Aujourd’hui et DATE',
      Component: Construire,
      demo: {
        rows: 4,
        cols: 3,
        cells: {
          A1: { v: '=DATE(2026,3,15)', format: 'date' },
          A2: { v: '=DATE(2026,14,1)', format: 'date' },
          A3: { v: '=DATE(2026,3,0)', format: 'date' },
        },
      },
    },
    { kind: 'exercise', id: 'assembler', exercise: assembler },
    { kind: 'exercise', id: 'jours-ecoules', exercise: joursEcoules },
    { kind: 'exercise', id: 'date-deborde', exercise: dateDeborde },
    {
      kind: 'explanation',
      id: 'extraire',
      title: 'Découper une date',
      Component: Extraire,
      demo: {
        rows: 3,
        cols: 5,
        cells: {
          A1: { v: '2026-03-15', format: 'date' },
          B1: '=YEAR(A1)',
          C1: '=MONTH(A1)',
          D1: '=DAY(A1)',
          E1: '=WEEKDAY(A1)',
        },
      },
    },
    { kind: 'exercise', id: 'week-end', exercise: weekEnd },
    { kind: 'exercise', id: 'dimanche-defaut', exercise: dimancheDefaut },
    { kind: 'exercise', id: 'echeances', exercise: echeances },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
