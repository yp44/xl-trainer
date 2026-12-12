import { defineModule } from '@sdk/module';
import SommeSi from './steps/01-somme-si';
import SommeSiEns from './steps/02-somme-si-ens';
import { aucuneLigne, caParRegion, grosMontants, notesFrais, ordreArguments, regionMois } from './exercises';

export default defineModule({
  id: 'fonction-somme-si',
  steps: [
    {
      kind: 'explanation',
      id: 'somme-si',
      title: 'Additionner selon un critère',
      Component: SommeSi,
      demo: {
        rows: 5,
        cols: 4,
        cells: {
          A1: 'Paris',
          A2: 'Lyon',
          A3: 'Paris',
          B1: 100,
          B2: 40,
          B3: 25,
          D1: '=SUMIF(A1:A3,"Paris",B1:B3)',
        },
      },
    },
    { kind: 'exercise', id: 'ca-par-region', exercise: caParRegion },
    { kind: 'exercise', id: 'gros-montants', exercise: grosMontants },
    { kind: 'exercise', id: 'aucune-ligne', exercise: aucuneLigne },
    {
      kind: 'explanation',
      id: 'somme-si-ens',
      title: 'Plusieurs critères',
      Component: SommeSiEns,
      demo: {
        rows: 5,
        cols: 5,
        cells: {
          A1: 'Paris',
          A2: 'Paris',
          A3: 'Lyon',
          B1: 'Janvier',
          B2: 'Février',
          B3: 'Janvier',
          C1: 100,
          C2: 40,
          C3: 25,
          E1: '=SUMIFS(C1:C3,A1:A3,"Paris",B1:B3,"Janvier")',
        },
      },
    },
    { kind: 'exercise', id: 'region-mois', exercise: regionMois },
    { kind: 'exercise', id: 'ordre-arguments', exercise: ordreArguments },
    { kind: 'exercise', id: 'notes-frais', exercise: notesFrais },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
