import { defineModule } from '@sdk/module';
import Debordement from './steps/01-debordement';
import Combiner from './steps/02-combiner';
import { ventes } from './data';
import {
  calc,
  classement,
  debloquer,
  diese,
  regionsUniques,
  tableauDeBord,
  totalParRegion,
  ventesNord,
} from './exercises';

export default defineModule({
  id: 'tableaux-dynamiques',
  steps: [
    {
      kind: 'explanation',
      id: 'debordement',
      title: 'Une formule, plusieurs cellules',
      Component: Debordement,
      demo: ventes({ F2: '=UNIQUE(B2:B11)', G2: '=SEQUENCE(4)' }),
    },
    { kind: 'exercise', id: 'regions-uniques', exercise: regionsUniques },
    { kind: 'exercise', id: 'ventes-nord', exercise: ventesNord },
    { kind: 'exercise', id: 'classement', exercise: classement },
    { kind: 'exercise', id: 'debloquer', exercise: debloquer },
    {
      kind: 'explanation',
      id: 'combiner',
      title: 'Combiner et réutiliser',
      Component: Combiner,
      demo: ventes({ F2: '=SORT(UNIQUE(B2:B11))', G2: '=SUMIF(B2:B11,F2#,D2:D11)' }),
    },
    { kind: 'exercise', id: 'diese', exercise: diese },
    { kind: 'exercise', id: 'total-par-region', exercise: totalParRegion },
    { kind: 'exercise', id: 'filtre-vide', exercise: calc },
    { kind: 'exercise', id: 'tableau-de-bord', exercise: tableauDeBord },
  ],
  sandbox: { ...ventes(), rows: 50, cols: 26, locked: [] },
});
