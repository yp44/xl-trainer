import { defineModule } from '@sdk/module';
import Syntaxe from './steps/01-syntaxe';
import Pieges from './steps/02-pieges';
import { deuxieme, meilleurTemps, podium, sansNombre } from './exercises';

export default defineModule({
  id: 'fonction-min-max',
  steps: [
    {
      kind: 'explanation',
      id: 'syntaxe',
      title: 'Le plus petit, le plus grand',
      Component: Syntaxe,
      demo: {
        rows: 6,
        cols: 3,
        cells: { A1: 12, A2: 18, A3: 9, A4: 15, B1: '=MIN(A1:A4)', B2: '=MAX(A1:A4)', B3: '=LARGE(A1:A4,2)' },
      },
    },
    { kind: 'exercise', id: 'meilleur-temps', exercise: meilleurTemps },
    { kind: 'exercise', id: 'deuxieme-temps', exercise: deuxieme },
    {
      kind: 'explanation',
      id: 'pieges',
      title: 'Les pièges',
      Component: Pieges,
      demo: {
        rows: 4,
        cols: 3,
        cells: { A1: 'forfait', A2: 'forfait', B1: '=MAX(A1:A2)', B2: '=LARGE(A1:A2,5)' },
      },
    },
    { kind: 'exercise', id: 'sans-nombre', exercise: sansNombre },
    { kind: 'exercise', id: 'podium', exercise: podium },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
