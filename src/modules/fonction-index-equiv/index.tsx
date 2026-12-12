import { defineModule } from '@sdk/module';
import Index from './steps/01-index';
import Equiv from './steps/02-equiv';
import { equivDefaut, grilleTarifs, indexHorsPlage, nieme, positionClient, prixParNom } from './exercises';

export default defineModule({
  id: 'fonction-index-equiv',
  steps: [
    {
      kind: 'explanation',
      id: 'index',
      title: 'Lire une cellule par sa position',
      Component: Index,
      demo: { rows: 5, cols: 3, cells: { A1: 'Or', A2: 'Argent', A3: 'Bronze', C1: '=INDEX(A1:A3,2)' } },
    },
    { kind: 'exercise', id: 'nieme', exercise: nieme },
    { kind: 'exercise', id: 'index-hors-plage', exercise: indexHorsPlage },
    {
      kind: 'explanation',
      id: 'equiv',
      title: 'Trouver une position',
      Component: Equiv,
      demo: {
        rows: 5,
        cols: 4,
        cells: {
          A1: 'Kiwi',
          A2: 'Pomme',
          A3: 'Poire',
          B1: 3,
          B2: 2,
          B3: 2.5,
          D1: 'Poire',
          D2: '=MATCH(D1,A1:A3,0)',
          D3: '=INDEX(B1:B3,D2)',
        },
      },
    },
    { kind: 'exercise', id: 'position-client', exercise: positionClient },
    { kind: 'exercise', id: 'equiv-defaut', exercise: equivDefaut },
    { kind: 'exercise', id: 'prix-par-nom', exercise: prixParNom },
    { kind: 'exercise', id: 'grille-tarifs', exercise: grilleTarifs },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
