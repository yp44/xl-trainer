import { defineModule } from '@sdk/module';
import Syntaxe from './steps/01-syntaxe';
import Pieges from './steps/02-pieges';
import { texteDansPlage, totalFaux, totalGeneral, totalMagasin } from './exercises';

export default defineModule({
  id: 'fonction-somme',
  steps: [
    {
      kind: 'explanation',
      id: 'syntaxe',
      title: 'À quoi sert SOMME ?',
      Component: Syntaxe,
      demo: {
        rows: 7,
        cols: 4,
        cells: {
          B2: 10,
          B3: 20,
          B4: 30,
          B5: 40,
          B6: 50,
          D2: 5,
          D3: 5,
          C7: '=SUM(B2:B6)',
          D7: '=SUM(B2:B6,D2:D6)',
        },
      },
    },
    { kind: 'exercise', id: 'total-magasin', exercise: totalMagasin },
    { kind: 'exercise', id: 'total-general', exercise: totalGeneral },
    {
      kind: 'explanation',
      id: 'pieges',
      title: 'Ce que SOMME ignore',
      Component: Pieges,
      demo: { rows: 5, cols: 3, cells: { A1: 10, A2: '5', A3: 2, B1: '=SUM(A1:A3)', B2: '=SUM("5",1)' } },
    },
    { kind: 'exercise', id: 'texte-dans-plage', exercise: texteDansPlage },
    { kind: 'exercise', id: 'total-faux', exercise: totalFaux },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
