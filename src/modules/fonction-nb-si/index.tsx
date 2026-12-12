import { defineModule } from '@sdk/module';
import NbSi from './steps/01-nb-si';
import NbSiEns from './steps/02-nb-si-ens';
import {
  critereCellule,
  grossesVentes,
  majuscules,
  tailleDifferente,
  ticketsOuverts,
  ventesParVille,
  ventesVilleMontant,
} from './exercises';

export default defineModule({
  id: 'fonction-nb-si',
  steps: [
    {
      kind: 'explanation',
      id: 'nb-si',
      title: 'Compter selon un critère',
      Component: NbSi,
      demo: {
        rows: 5,
        cols: 3,
        cells: { A1: 'Paris', A2: 'Lyon', A3: 'paris', A4: 'Nice', C1: '=COUNTIF(A1:A4,"Paris")' },
      },
    },
    { kind: 'exercise', id: 'ventes-par-ville', exercise: ventesParVille },
    { kind: 'exercise', id: 'grosses-ventes', exercise: grossesVentes },
    { kind: 'exercise', id: 'critere-cellule', exercise: critereCellule },
    { kind: 'exercise', id: 'majuscules', exercise: majuscules },
    {
      kind: 'explanation',
      id: 'nb-si-ens',
      title: 'Plusieurs critères à la fois',
      Component: NbSiEns,
      demo: {
        rows: 5,
        cols: 4,
        cells: {
          A1: 'Paris',
          A2: 'Lyon',
          A3: 'Paris',
          A4: 'Paris',
          B1: 80,
          B2: 150,
          B3: 120,
          B4: 200,
          D1: '=COUNTIFS(A1:A4,"Paris",B1:B4,">=100")',
        },
      },
    },
    { kind: 'exercise', id: 'ventes-ville-montant', exercise: ventesVilleMontant },
    { kind: 'exercise', id: 'taille-differente', exercise: tailleDifferente },
    { kind: 'exercise', id: 'tickets-ouverts', exercise: ticketsOuverts },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
