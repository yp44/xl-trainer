import { defineModule } from '@sdk/module';
import RechercheV from './steps/01-recherchev';
import RechercheH from './steps/02-rechercheh';
import {
  colonneTropGrande,
  defautApproche,
  fraisZone,
  remiseTranche,
  tarifProduit,
  versLaGauche,
} from './exercises';

export default defineModule({
  id: 'fonction-recherchev',
  steps: [
    {
      kind: 'explanation',
      id: 'recherchev',
      title: 'Chercher dans la première colonne',
      Component: RechercheV,
      demo: {
        rows: 5,
        cols: 5,
        cells: {
          A1: 'R-2',
          B1: '=VLOOKUP(A1,C1:E3,3,FALSE)',
          C1: 'R-1',
          D1: 'Stylo',
          E1: 1.5,
          C2: 'R-2',
          D2: 'Cahier',
          E2: 3.2,
          C3: 'R-3',
          D3: 'Règle',
          E3: 2,
        },
      },
    },
    { kind: 'exercise', id: 'tarif-produit', exercise: tarifProduit },
    { kind: 'exercise', id: 'defaut-approche', exercise: defautApproche },
    {
      kind: 'explanation',
      id: 'recherchech',
      title: 'La version horizontale et les limites',
      Component: RechercheH,
      demo: {
        rows: 4,
        cols: 4,
        cells: {
          A1: 'A',
          B1: 'B',
          C1: 'C',
          A2: 5,
          B2: 8.5,
          C2: 12,
          A4: 'B',
          B4: '=HLOOKUP(A4,A1:C2,2,FALSE)',
        },
      },
    },
    { kind: 'exercise', id: 'frais-zone', exercise: fraisZone },
    { kind: 'exercise', id: 'vers-la-gauche', exercise: versLaGauche },
    { kind: 'exercise', id: 'colonne-trop-grande', exercise: colonneTropGrande },
    { kind: 'exercise', id: 'remise-tranche', exercise: remiseTranche },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
