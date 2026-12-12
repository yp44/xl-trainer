import { defineModule } from '@sdk/module';
import Arrondi from './steps/01-arrondi';
import EntMultiple from './steps/02-ent-multiple';
import { affichageSeul, cartons, entNegatif, factureArrondie, prixTtc, tempsFacture } from './exercises';

export default defineModule({
  id: 'fonction-arrondi',
  steps: [
    {
      kind: 'explanation',
      id: 'arrondi',
      title: 'Trois façons d’arrondir',
      Component: Arrondi,
      demo: {
        rows: 4,
        cols: 4,
        cells: { A1: 2.3456, B1: '=ROUND(A1,2)', C1: '=ROUNDUP(A1,1)', D1: '=ROUNDDOWN(A1,0)' },
      },
    },
    { kind: 'exercise', id: 'prix-ttc', exercise: prixTtc },
    { kind: 'exercise', id: 'cartons', exercise: cartons },
    {
      kind: 'explanation',
      id: 'ent-multiple',
      title: 'ENT, multiples et affichage',
      Component: EntMultiple,
      demo: { rows: 4, cols: 3, cells: { A1: -2.5, B1: '=INT(A1)', A2: 52, B2: '=MROUND(A2,15)' } },
    },
    { kind: 'exercise', id: 'ent-negatif', exercise: entNegatif },
    { kind: 'exercise', id: 'temps-facture', exercise: tempsFacture },
    { kind: 'exercise', id: 'affichage-seul', exercise: affichageSeul },
    { kind: 'exercise', id: 'facture-arrondie', exercise: factureArrondie },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
