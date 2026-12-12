import { defineModule } from '@sdk/module';
import Nbcar from './steps/01-nbcar';
import Supprespace from './steps/02-supprespace';
import {
  espacesEnTrop,
  longueurNombre,
  longueurs,
  nettoyer,
  resultatTrim,
  telephoneValide,
} from './exercises';

export default defineModule({
  id: 'fonction-nbcar-supprespace',
  steps: [
    {
      kind: 'explanation',
      id: 'nbcar',
      title: 'Compter les caractères',
      Component: Nbcar,
      demo: { rows: 3, cols: 2, cells: { A1: 'Le Mans', B1: '=LEN(A1)' } },
    },
    { kind: 'exercise', id: 'longueurs', exercise: longueurs },
    { kind: 'exercise', id: 'telephone-valide', exercise: telephoneValide },
    { kind: 'exercise', id: 'longueur-nombre', exercise: longueurNombre },
    {
      kind: 'explanation',
      id: 'supprespace',
      title: 'Nettoyer les espaces',
      Component: Supprespace,
      demo: { rows: 3, cols: 3, cells: { A1: '  Jean   Dupont ', B1: '=TRIM(A1)', C1: '=LEN(A1)-LEN(B1)' } },
    },
    { kind: 'exercise', id: 'nettoyer', exercise: nettoyer },
    { kind: 'exercise', id: 'resultat-trim', exercise: resultatTrim },
    { kind: 'exercise', id: 'espaces-en-trop', exercise: espacesEnTrop },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
