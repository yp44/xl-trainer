import { defineModule } from '@sdk/module';
import Tester from './steps/01-tester';
import { aSaisir, controleImport, nombreTexte, videOuPas, verifierType } from './exercises';

export default defineModule({
  id: 'fonction-est',
  steps: [
    {
      kind: 'explanation',
      id: 'tester',
      title: 'Tester le type d’une valeur',
      Component: Tester,
      demo: {
        rows: 4,
        cols: 3,
        cells: {
          A1: 12,
          A2: 'abc',
          A3: '=""',
          B1: '=ISNUMBER(A1)',
          B2: '=ISTEXT(A2)',
          B3: '=ISBLANK(A3)',
          C1: '=ISBLANK(C2)',
        },
      },
    },
    { kind: 'exercise', id: 'a-saisir', exercise: aSaisir },
    { kind: 'exercise', id: 'vide-ou-pas', exercise: videOuPas },
    { kind: 'exercise', id: 'verifier-type', exercise: verifierType },
    { kind: 'exercise', id: 'nombre-texte', exercise: nombreTexte },
    { kind: 'exercise', id: 'controle-import', exercise: controleImport },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
