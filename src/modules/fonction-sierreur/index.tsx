import { defineModule } from '@sdk/module';
import Syntaxe from './steps/01-syntaxe';
import Pieges from './steps/02-pieges';
import { fauteCachee, naSeulement, panierMoyen, prixCatalogue, tauxReussite } from './exercises';

export default defineModule({
  id: 'fonction-sierreur',
  steps: [
    {
      kind: 'explanation',
      id: 'syntaxe',
      title: 'Une valeur de secours',
      Component: Syntaxe,
      demo: { rows: 4, cols: 4, cells: { A1: 10, B1: 0, C1: '=A1/B1', D1: '=IFERROR(A1/B1,"")' } },
    },
    { kind: 'exercise', id: 'panier-moyen', exercise: panierMoyen },
    { kind: 'exercise', id: 'prix-catalogue', exercise: prixCatalogue },
    {
      kind: 'explanation',
      id: 'pieges',
      title: 'Ne pas tout cacher',
      Component: Pieges,
      demo: { rows: 4, cols: 3, cells: { A1: 5, A2: 7, B1: '=IFERROR(SUMM(A1:A2),0)', B2: '=SUM(A1:A2)' } },
    },
    { kind: 'exercise', id: 'faute-cachee', exercise: fauteCachee },
    { kind: 'exercise', id: 'na-seulement', exercise: naSeulement },
    { kind: 'exercise', id: 'taux-reussite', exercise: tauxReussite },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
