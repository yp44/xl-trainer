import { defineModule } from '@sdk/module';
import Datedif from './steps/01-datedif';
import JoursOuvres from './steps/02-jours-ouvres';
import { anciennete, bornesIncluses, debutApresFin, dureeProjets, magasin, moisRestants } from './exercises';

export default defineModule({
  id: 'fonction-datedif-jours-ouvres',
  steps: [
    {
      kind: 'explanation',
      id: 'datedif',
      title: 'Un écart en années, mois ou jours',
      Component: Datedif,
      demo: {
        rows: 3,
        cols: 5,
        cells: {
          A1: { v: '2019-09-02', format: 'date' },
          B1: { v: '2026-03-15', format: 'date' },
          C1: '=DATEDIF(A1,B1,"Y")',
          D1: '=DATEDIF(A1,B1,"YM")',
          E1: '=DATEDIF(A1,B1,"D")',
        },
      },
    },
    { kind: 'exercise', id: 'anciennete', exercise: anciennete },
    { kind: 'exercise', id: 'mois-restants', exercise: moisRestants },
    { kind: 'exercise', id: 'debut-apres-fin', exercise: debutApresFin },
    {
      kind: 'explanation',
      id: 'jours-ouvres',
      title: 'Les jours ouvrés',
      Component: JoursOuvres,
      demo: {
        rows: 3,
        cols: 3,
        cells: {
          A1: { v: '2026-03-02', format: 'date' },
          B1: { v: '2026-03-06', format: 'date' },
          C1: '=NETWORKDAYS(A1,B1)',
        },
      },
    },
    { kind: 'exercise', id: 'duree-projets', exercise: dureeProjets },
    { kind: 'exercise', id: 'bornes-incluses', exercise: bornesIncluses },
    { kind: 'exercise', id: 'magasin', exercise: magasin },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
