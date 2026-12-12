import { defineModule } from '@sdk/module';
import Syntaxe from './steps/01-syntaxe';
import Pieges from './steps/02-pieges';
import { inscrits, notes, sansNote, sondage, texteVide } from './exercises';

export default defineModule({
  id: 'fonction-nb-nbval',
  steps: [
    {
      kind: 'explanation',
      id: 'syntaxe',
      title: 'Trois façons de compter',
      Component: Syntaxe,
      demo: {
        rows: 6,
        cols: 3,
        cells: {
          A1: 12,
          A2: 'absent',
          A4: 15,
          B1: '=COUNT(A1:A4)',
          B2: '=COUNTA(A1:A4)',
          B3: '=COUNTBLANK(A1:A4)',
        },
      },
    },
    { kind: 'exercise', id: 'eleves-notes', exercise: notes },
    { kind: 'exercise', id: 'eleves-inscrits', exercise: inscrits },
    { kind: 'exercise', id: 'sans-note', exercise: sansNote },
    {
      kind: 'explanation',
      id: 'pieges',
      title: 'Le piège du texte vide',
      Component: Pieges,
      demo: {
        rows: 4,
        cols: 3,
        cells: {
          A1: 50,
          A2: 150,
          B1: '=IF(A1>100,A1,"")',
          B2: '=IF(A2>100,A2,"")',
          C1: '=COUNTA(B1:B2)',
          C2: '=COUNTBLANK(B1:B2)',
        },
      },
    },
    { kind: 'exercise', id: 'texte-vide', exercise: texteVide },
    { kind: 'exercise', id: 'sondage', exercise: sondage },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
