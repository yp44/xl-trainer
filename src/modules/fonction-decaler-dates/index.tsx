import { defineModule } from '@sdk/module';
import Decaler from './steps/01-decaler';
import { finFevrier, finDuMois, livraisons, nombreAffiche, renouvellement } from './exercises';

export default defineModule({
  id: 'fonction-decaler-dates',
  steps: [
    {
      kind: 'explanation',
      id: 'decaler',
      title: 'Décaler une date',
      Component: Decaler,
      demo: {
        rows: 4,
        cols: 4,
        cells: {
          A1: { v: '2026-01-31', format: 'date' },
          B1: { v: '=EDATE(A1,1)', format: 'date' },
          C1: { v: '=EOMONTH(A1,1)', format: 'date' },
          D1: '=EDATE(A1,1)',
        },
      },
    },
    { kind: 'exercise', id: 'renouvellement', exercise: renouvellement },
    { kind: 'exercise', id: 'fin-fevrier', exercise: finFevrier },
    { kind: 'exercise', id: 'fin-du-mois', exercise: finDuMois },
    { kind: 'exercise', id: 'nombre-affiche', exercise: nombreAffiche },
    { kind: 'exercise', id: 'livraisons', exercise: livraisons },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
