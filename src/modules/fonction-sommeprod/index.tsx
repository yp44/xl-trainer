import { defineModule } from '@sdk/module';
import Produits from './steps/01-produits';
import Conditions from './steps/02-conditions';
import { booleensSeuls, caNord, moyennePonderee, tailles, totalFacture, ventesCiblees } from './exercises';

export default defineModule({
  id: 'fonction-sommeprod',
  steps: [
    {
      kind: 'explanation',
      id: 'produits',
      title: 'Multiplier puis additionner',
      Component: Produits,
      demo: {
        rows: 4,
        cols: 4,
        cells: { A1: 2, A2: 3, A3: 1, B1: 10, B2: 4, B3: 7, D1: '=SUMPRODUCT(A1:A3,B1:B3)' },
      },
    },
    { kind: 'exercise', id: 'total-facture', exercise: totalFacture },
    { kind: 'exercise', id: 'moyenne-ponderee', exercise: moyennePonderee },
    { kind: 'exercise', id: 'tailles', exercise: tailles },
    {
      kind: 'explanation',
      id: 'conditions',
      title: 'Des conditions multipliées',
      Component: Conditions,
      demo: {
        rows: 4,
        cols: 5,
        cells: {
          A1: 'Nord',
          A2: 'Sud',
          A3: 'Nord',
          B1: 2,
          B2: 3,
          B3: 1,
          C1: 10,
          C2: 4,
          C3: 7,
          E1: '=SUMPRODUCT((A1:A3="Nord")*B1:B3*C1:C3)',
          E2: '=SUMPRODUCT(--(A1:A3="Nord"))',
        },
      },
    },
    { kind: 'exercise', id: 'ca-nord', exercise: caNord },
    { kind: 'exercise', id: 'booleens-seuls', exercise: booleensSeuls },
    { kind: 'exercise', id: 'ventes-ciblees', exercise: ventesCiblees },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
