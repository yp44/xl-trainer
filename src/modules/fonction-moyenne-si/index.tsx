import { defineModule } from '@sdk/module';
import MoyenneSi from './steps/01-moyenne-si';
import MaxMinSi from './steps/02-max-min-si';
import {
  aucuneEquipe,
  maxSansLigne,
  meilleureNote,
  moyenneEquipe,
  moyenneEquipeNiveau,
  delaisLivraison,
} from './exercises';

export default defineModule({
  id: 'fonction-moyenne-si',
  steps: [
    {
      kind: 'explanation',
      id: 'moyenne-si',
      title: 'Une moyenne sous conditions',
      Component: MoyenneSi,
      demo: {
        rows: 5,
        cols: 4,
        cells: {
          A1: 'Bleue',
          A2: 'Rouge',
          A3: 'Bleue',
          B1: 12,
          B2: 15,
          B3: 16,
          D1: '=AVERAGEIF(A1:A3,"Bleue",B1:B3)',
        },
      },
    },
    { kind: 'exercise', id: 'moyenne-equipe', exercise: moyenneEquipe },
    { kind: 'exercise', id: 'aucune-equipe', exercise: aucuneEquipe },
    { kind: 'exercise', id: 'moyenne-equipe-niveau', exercise: moyenneEquipeNiveau },
    {
      kind: 'explanation',
      id: 'max-min-si',
      title: 'Le plus grand et le plus petit',
      Component: MaxMinSi,
      demo: {
        rows: 5,
        cols: 4,
        cells: {
          A1: 'Bleue',
          A2: 'Rouge',
          A3: 'Bleue',
          B1: 12,
          B2: 15,
          B3: 16,
          D1: '=MAXIFS(B1:B3,A1:A3,"Bleue")',
          D2: '=MINIFS(B1:B3,A1:A3,"Verte")',
        },
      },
    },
    { kind: 'exercise', id: 'meilleure-note', exercise: meilleureNote },
    { kind: 'exercise', id: 'max-sans-ligne', exercise: maxSansLigne },
    { kind: 'exercise', id: 'delais-livraison', exercise: delaisLivraison },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
