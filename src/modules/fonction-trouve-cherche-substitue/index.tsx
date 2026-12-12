import { defineModule } from '@sdk/module';
import Trouver from './steps/01-trouver';
import Remplacer from './steps/02-remplacer';
import { casse, identifiant, introuvable, nouvelleAnnee, separateurs, statutsRemise } from './exercises';

export default defineModule({
  id: 'fonction-trouve-cherche-substitue',
  steps: [
    {
      kind: 'explanation',
      id: 'trouver',
      title: 'Trouver une position',
      Component: Trouver,
      demo: { rows: 3, cols: 3, cells: { A1: 'Excel', B1: '=FIND("e",A1)', C1: '=SEARCH("e",A1)' } },
    },
    { kind: 'exercise', id: 'identifiant', exercise: identifiant },
    { kind: 'exercise', id: 'casse', exercise: casse },
    { kind: 'exercise', id: 'introuvable', exercise: introuvable },
    {
      kind: 'explanation',
      id: 'remplacer',
      title: 'Remplacer',
      Component: Remplacer,
      demo: {
        rows: 3,
        cols: 2,
        cells: { A1: '01.45.67.89.10', B1: '=SUBSTITUTE(A1,".","-")', B2: '=SUBSTITUTE(A1,".","-",2)' },
      },
    },
    { kind: 'exercise', id: 'separateurs', exercise: separateurs },
    { kind: 'exercise', id: 'nouvelle-annee', exercise: nouvelleAnnee },
    { kind: 'exercise', id: 'statuts-remise', exercise: statutsRemise },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
