import { defineModule } from '@sdk/module';
import Erreurs from './steps/01-erreurs';
import Propagation from './steps/02-propagation';
import {
  budgetErreurs,
  debordement,
  propagation,
  quelleErreur,
  reparerCirculaire,
  reparerDiv0,
  reparerNom,
  reparerRef,
  reparerValeur,
} from './exercises';

export default defineModule({
  id: 'messages-erreur',
  steps: [
    {
      kind: 'explanation',
      id: 'erreurs',
      title: 'Les messages d’erreur',
      Component: Erreurs,
      demo: {
        rows: 6,
        cols: 3,
        cells: {
          A1: 0,
          B1: '=10/A1',
          B2: '=SUMM(A1)',
          B3: '="abc"*2',
          B4: '=SEQUENCE(2)',
          B5: 'x',
        },
      },
    },
    { kind: 'exercise', id: 'quelle-erreur', exercise: quelleErreur },
    { kind: 'exercise', id: 'reparer-nom', exercise: reparerNom },
    { kind: 'exercise', id: 'reparer-div0', exercise: reparerDiv0 },
    { kind: 'exercise', id: 'reparer-valeur', exercise: reparerValeur },
    { kind: 'exercise', id: 'reparer-ref', exercise: reparerRef },
    {
      kind: 'explanation',
      id: 'cascade',
      title: 'Erreurs en cascade et références circulaires',
      Component: Propagation,
      demo: {
        rows: 4,
        cols: 4,
        cells: { A1: 0, B1: '=10/A1', C1: '=B1*2', D1: '=C1+1', A3: 5, B3: '=A3+B3' },
      },
    },
    { kind: 'exercise', id: 'propagation', exercise: propagation },
    { kind: 'exercise', id: 'reparer-circulaire', exercise: reparerCirculaire },
    { kind: 'exercise', id: 'debordement', exercise: debordement },
    { kind: 'exercise', id: 'budget-erreurs', exercise: budgetErreurs },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
