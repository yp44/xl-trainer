import { defineModule } from '@sdk/module';
import Arrondir from './steps/01-arrondir';
import Autres from './steps/02-autres';
import {
  arrondiNegatif,
  cartons,
  centaines,
  entNegatif,
  facture,
  multipleDe5,
  prixAuCentime,
} from './exercises';

export default defineModule({
  id: 'arrondir',
  steps: [
    {
      kind: 'explanation',
      id: 'arrondir',
      title: 'Arrondir pour de vrai',
      Component: Arrondir,
      demo: {
        rows: 5,
        cols: 3,
        cells: {
          A1: { v: 2.345, format: 'number' },
          B1: '=A1*2',
          A2: '=ROUND(2.345,2)',
          B2: '=A2*2',
          A3: '=ROUND(1234,-2)',
          A4: '=ROUND(-2.5,0)',
        },
      },
    },
    { kind: 'exercise', id: 'prix-au-centime', exercise: prixAuCentime },
    { kind: 'exercise', id: 'arrondi-negatif', exercise: arrondiNegatif },
    {
      kind: 'explanation',
      id: 'autres',
      title: 'Vers le haut, vers le bas, au multiple',
      Component: Autres,
      demo: {
        rows: 5,
        cols: 3,
        cells: { A1: '=ROUNDUP(10.1,0)', A2: '=ROUNDDOWN(10.9,0)', A3: '=INT(-2.5)', A4: '=MROUND(23,5)' },
      },
    },
    { kind: 'exercise', id: 'cartons', exercise: cartons },
    { kind: 'exercise', id: 'ent-negatif', exercise: entNegatif },
    { kind: 'exercise', id: 'multiple-de-5', exercise: multipleDe5 },
    { kind: 'exercise', id: 'centaines', exercise: centaines },
    { kind: 'exercise', id: 'facture', exercise: facture },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
