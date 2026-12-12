import { defineModule } from '@sdk/module';
import Trier from './steps/01-trier';
import Filtrer from './steps/02-filtrer';
import { ventes } from './data';
import {
  challengeClassement,
  filtreMasque,
  filtreSud,
  triDecroissant,
  triDeuxCles,
  uneColonne,
} from './exercises';

export default defineModule({
  id: 'trier-filtrer',
  steps: [
    { kind: 'explanation', id: 'trier', title: 'Trier un tableau', Component: Trier, demo: ventes() },
    { kind: 'exercise', id: 'tri-decroissant', exercise: triDecroissant },
    { kind: 'exercise', id: 'tri-deux-cles', exercise: triDeuxCles },
    { kind: 'exercise', id: 'une-colonne', exercise: uneColonne },
    { kind: 'explanation', id: 'filtrer', title: 'Filtrer un tableau', Component: Filtrer, demo: ventes() },
    { kind: 'exercise', id: 'filtre-sud', exercise: filtreSud },
    { kind: 'exercise', id: 'filtre-masque', exercise: filtreMasque },
    { kind: 'exercise', id: 'classement', exercise: challengeClassement },
  ],
  sandbox: { ...ventes(), rows: 50, cols: 26, locked: [] },
});
