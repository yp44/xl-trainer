import { defineModule } from '@sdk/module';
import Syntaxe from './steps/01-syntaxe';
import Pieges from './steps/02-pieges';
import { encadrement, entreDeux, inscription, ouExclusif, remise } from './exercises';

export default defineModule({
  id: 'fonction-et-ou',
  steps: [
    {
      kind: 'explanation',
      id: 'syntaxe',
      title: 'Combiner des conditions',
      Component: Syntaxe,
      demo: {
        rows: 4,
        cols: 4,
        cells: {
          A1: 12,
          B1: 9,
          C1: '=AND(A1>=10,B1>=10)',
          D1: '=OR(A1>=10,B1>=10)',
          C2: '=NOT(A1>=10)',
          D2: '=XOR(A1>=10,B1>=10)',
        },
      },
    },
    { kind: 'exercise', id: 'entre-deux', exercise: entreDeux },
    { kind: 'exercise', id: 'remise', exercise: remise },
    {
      kind: 'explanation',
      id: 'pieges',
      title: 'Les écritures trompeuses',
      Component: Pieges,
      demo: { rows: 3, cols: 3, cells: { A1: 15, B1: '=10<A1<20', B2: '=AND(A1>10,A1<20)' } },
    },
    { kind: 'exercise', id: 'encadrement', exercise: encadrement },
    { kind: 'exercise', id: 'ou-exclusif', exercise: ouExclusif },
    { kind: 'exercise', id: 'inscription', exercise: inscription },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
