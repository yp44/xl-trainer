import { defineModule } from '@sdk/module';
import { salesDataset } from '@sdk/data';
import NbSi from './steps/01-nb-si';
import SommeSi from './steps/02-somme-si';
import Ens from './steps/03-ens';
import Jokers from './steps/04-jokers';
import { grossesVentes, joker, nbNord, nordMars, quizNonVide, tableauDeBord, totalNord } from './exercises';

const ventes = salesDataset({ rows: 12 });

export default defineModule({
  id: 'calculs-conditionnels',
  steps: [
    {
      kind: 'explanation',
      id: 'nb-si',
      title: 'Compter sous condition',
      Component: NbSi,
      demo: {
        ...ventes,
        cells: { ...ventes.cells, F1: { v: 'Ventes du Nord', bold: true }, F2: '=COUNTIF(A2:A13,"Nord")' },
      },
    },
    { kind: 'exercise', id: 'nb-nord', exercise: nbNord },
    {
      kind: 'explanation',
      id: 'somme-si',
      title: 'Additionner sous condition',
      Component: SommeSi,
      demo: {
        ...ventes,
        cells: {
          ...ventes.cells,
          F1: { v: 'Total du Nord', bold: true },
          F2: '=SUMIF(A2:A13,"Nord",D2:D13)',
        },
      },
    },
    { kind: 'exercise', id: 'total-nord', exercise: totalNord },
    { kind: 'exercise', id: 'grosses-ventes', exercise: grossesVentes },
    { kind: 'explanation', id: 'ens', title: 'Plusieurs conditions', Component: Ens },
    { kind: 'exercise', id: 'nord-mars', exercise: nordMars },
    { kind: 'explanation', id: 'jokers', title: 'Les jokers et les critères en cellule', Component: Jokers },
    { kind: 'exercise', id: 'joker', exercise: joker },
    { kind: 'exercise', id: 'quiz-non-vide', exercise: quizNonVide },
    { kind: 'exercise', id: 'tableau-de-bord', exercise: tableauDeBord },
  ],
  sandbox: { ...salesDataset({ rows: 30 }), rows: 50, cols: 26 },
});
