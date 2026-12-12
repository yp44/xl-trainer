import { defineModule } from '@sdk/module';
import SigneEgal from './steps/01-signe-egal';
import Somme from './steps/02-somme';
import { quizEgal, totalVentes } from './exercises';

export default defineModule({
  id: 'premiers-pas',
  steps: [
    {
      kind: 'explanation',
      id: 'signe-egal',
      title: 'Une formule commence par =',
      Component: SigneEgal,
      demo: {
        rows: 6,
        cols: 3,
        cells: {
          A1: 'Fruits',
          B1: 'Prix',
          A2: 'Pommes',
          B2: 3,
          A3: 'Poires',
          B3: 4,
          A4: 'Total',
          B4: '=B2+B3',
        },
      },
    },
    { kind: 'exercise', id: 'quiz-egal', exercise: quizEgal },
    {
      kind: 'explanation',
      id: 'somme',
      title: 'Additionner une colonne avec SOMME',
      Component: Somme,
      demo: {
        rows: 6,
        cols: 3,
        cells: {
          A1: 'Jour',
          B1: 'Ventes',
          A2: 'Lundi',
          B2: 12,
          A3: 'Mardi',
          B3: 18,
          A4: 'Mercredi',
          B4: 9,
          A5: 'Total',
          B5: '=SUM(B2:B4)',
        },
      },
    },
    { kind: 'exercise', id: 'total-ventes', exercise: totalVentes },
  ],
  sandbox: {
    rows: 50,
    cols: 26,
    cells: { A1: 'Jour', B1: 'Ventes', A2: 'Lundi', B2: 20, A3: 'Mardi', B3: 25, A4: 'Mercredi', B4: 30 },
  },
});
