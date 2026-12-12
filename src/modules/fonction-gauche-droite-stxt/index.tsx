import { defineModule } from '@sdk/module';
import Extraire from './steps/01-extraire';
import TexteNombre from './steps/02-texte-nombre';
import { anneeNombre, codePostal, codesSites, sansNombre, texteOuNombre, villeFacture } from './exercises';

export default defineModule({
  id: 'fonction-gauche-droite-stxt',
  steps: [
    {
      kind: 'explanation',
      id: 'extraire',
      title: 'Le début, la fin, le milieu',
      Component: Extraire,
      demo: {
        rows: 4,
        cols: 4,
        cells: { A1: 'FAC-2026-0042', B1: '=LEFT(A1,3)', C1: '=MID(A1,5,4)', D1: '=RIGHT(A1,4)' },
      },
    },
    { kind: 'exercise', id: 'code-postal', exercise: codePostal },
    { kind: 'exercise', id: 'ville-facture', exercise: villeFacture },
    { kind: 'exercise', id: 'sans-nombre', exercise: sansNombre },
    {
      kind: 'explanation',
      id: 'texte-nombre',
      title: 'Du texte, même avec des chiffres',
      Component: TexteNombre,
      demo: {
        rows: 4,
        cols: 3,
        cells: { A1: 'FAC-2026-0042', B1: '=MID(A1,5,4)', B2: '=VALUE(MID(A1,5,4))' },
      },
    },
    { kind: 'exercise', id: 'texte-ou-nombre', exercise: texteOuNombre },
    { kind: 'exercise', id: 'annee-nombre', exercise: anneeNombre },
    { kind: 'exercise', id: 'codes-sites', exercise: codesSites },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
