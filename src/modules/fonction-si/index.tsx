import { defineModule } from '@sdk/module';
import Syntaxe from './steps/01-syntaxe';
import Pieges from './steps/02-pieges';
import { fraisPort, guillemets, sansSinon, stock } from './exercises';

export default defineModule({
  id: 'fonction-si',
  steps: [
    {
      kind: 'explanation',
      id: 'syntaxe',
      title: 'À quoi sert SI ?',
      Component: Syntaxe,
      demo: {
        rows: 4,
        cols: 3,
        cells: { A1: 12, B1: '=IF(A1>=10,"Admis","Refusé")', A2: 8, B2: '=IF(A2>=10,"Admis","Refusé")' },
      },
    },
    { kind: 'exercise', id: 'frais-port', exercise: fraisPort },
    {
      kind: 'explanation',
      id: 'pieges',
      title: 'Les pièges',
      Component: Pieges,
      demo: { rows: 4, cols: 3, cells: { A1: 8, B1: '=IF(A1>=10,"Admis")', B2: '=IF(A1>=10,"Admis","")' } },
    },
    { kind: 'exercise', id: 'sans-sinon', exercise: sansSinon },
    { kind: 'exercise', id: 'guillemets', exercise: guillemets },
    { kind: 'exercise', id: 'stock', exercise: stock },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
