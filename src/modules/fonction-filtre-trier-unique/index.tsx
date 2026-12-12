import { defineModule } from '@sdk/module';
import Filtre from './steps/01-filtre';
import TrierUnique from './steps/02-trier-unique';
import {
  deuxConditions,
  exactementUneFois,
  grossesVentes,
  listeTriee,
  sansResultat,
  triDefaut,
  vendeursParMontant,
} from './exercises';

export default defineModule({
  id: 'fonction-filtre-trier-unique',
  steps: [
    {
      kind: 'explanation',
      id: 'filtre',
      title: 'FILTRE : plusieurs conditions',
      Component: Filtre,
      demo: {
        rows: 5,
        cols: 5,
        cells: {
          A1: 'Nord',
          A2: 'Sud',
          A3: 'Nord',
          A4: 'Est',
          B1: 1250,
          B2: 830,
          B3: 310,
          B4: 2100,
          D1: '=FILTER(A1:B4,(A1:A4="Nord")*(B1:B4>=1000))',
        },
      },
    },
    { kind: 'exercise', id: 'deux-conditions', exercise: deuxConditions },
    { kind: 'exercise', id: 'sans-resultat', exercise: sansResultat },
    { kind: 'exercise', id: 'grosses-ventes', exercise: grossesVentes },
    {
      kind: 'explanation',
      id: 'trier-unique',
      title: 'TRIER, TRIERPAR, UNIQUE',
      Component: TrierUnique,
      demo: {
        rows: 5,
        cols: 4,
        cells: {
          A1: 'Sud',
          A2: 'Nord',
          A3: 'Sud',
          A4: 'Est',
          C1: '=SORT(UNIQUE(A1:A4))',
          D1: '=UNIQUE(A1:A4,,TRUE)',
        },
      },
    },
    { kind: 'exercise', id: 'vendeurs-par-montant', exercise: vendeursParMontant },
    { kind: 'exercise', id: 'tri-defaut', exercise: triDefaut },
    { kind: 'exercise', id: 'exactement-une-fois', exercise: exactementUneFois },
    { kind: 'exercise', id: 'liste-triee', exercise: listeTriee },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
