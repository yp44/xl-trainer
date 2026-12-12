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
        cells: { A2: 'FAC-2026-0042', B2: '=LEFT(A2,3)', C2: '=MID(A2,5,4)', D2: '=RIGHT(A2,4)' },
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
        cells: { A2: 'FAC-2026-0042', B2: '=MID(A2,5,4)', B3: '=VALUE(MID(A2,5,4))' },
      },
    },
    { kind: 'exercise', id: 'texte-ou-nombre', exercise: texteOuNombre },
    { kind: 'exercise', id: 'annee-nombre', exercise: anneeNombre },
    { kind: 'exercise', id: 'codes-sites', exercise: codesSites },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
