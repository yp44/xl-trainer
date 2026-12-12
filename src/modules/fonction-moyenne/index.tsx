import { defineModule } from '@sdk/module';
import Syntaxe from './steps/01-syntaxe';
import Pieges from './steps/02-pieges';
import { aucunNombre, bulletin, moyenneClasse, videOuZero } from './exercises';

export default defineModule({
  id: 'fonction-moyenne',
  steps: [
    {
      kind: 'explanation',
      id: 'syntaxe',
      title: 'À quoi sert MOYENNE ?',
      Component: Syntaxe,
      demo: { rows: 6, cols: 3, cells: { A1: 12, A2: 15, A3: 9, A4: 14, B1: '=AVERAGE(A1:A4)' } },
    },
    { kind: 'exercise', id: 'moyenne-classe', exercise: moyenneClasse },
    {
      kind: 'explanation',
      id: 'pieges',
      title: 'Vides, zéros et texte',
      Component: Pieges,
      demo: { rows: 5, cols: 3, cells: { A1: 10, A3: 0, A4: 20, B1: '=AVERAGE(A1:A4)' } },
    },
    { kind: 'exercise', id: 'vide-ou-zero', exercise: videOuZero },
    { kind: 'exercise', id: 'aucun-nombre', exercise: aucunNombre },
    { kind: 'exercise', id: 'bulletin', exercise: bulletin },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
