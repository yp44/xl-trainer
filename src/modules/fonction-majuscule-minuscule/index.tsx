import { defineModule } from '@sdk/module';
import Casse from './steps/01-casse';
import { apostrophe, codesMajuscules, comparaison, emailsMinuscules, nomsPropres } from './exercises';

export default defineModule({
  id: 'fonction-majuscule-minuscule',
  steps: [
    {
      kind: 'explanation',
      id: 'casse',
      title: 'Changer la casse',
      Component: Casse,
      demo: {
        rows: 4,
        cols: 4,
        cells: { A1: 'jean-paul durand', B1: '=UPPER(A1)', C1: '=LOWER(A1)', D1: '=PROPER(A1)' },
      },
    },
    { kind: 'exercise', id: 'codes-majuscules', exercise: codesMajuscules },
    { kind: 'exercise', id: 'noms-propres', exercise: nomsPropres },
    { kind: 'exercise', id: 'apostrophe', exercise: apostrophe },
    { kind: 'exercise', id: 'comparaison', exercise: comparaison },
    { kind: 'exercise', id: 'emails-minuscules', exercise: emailsMinuscules },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
