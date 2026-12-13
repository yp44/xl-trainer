import { defineModule } from '@sdk/module';
import Tableau from './steps/01-tableau';
import References from './steps/02-references';
import Extension from './steps/03-extension';
import { tableCalculee, ventes } from './data';
import {
  arobase,
  colonneMontant,
  copieTotal,
  creerTableau,
  nommerVentes,
  nouvelleLigne,
  totalVentes,
} from './exercises';

export default defineModule({
  id: 'tableaux-structures',
  steps: [
    {
      kind: 'explanation',
      id: 'tableau',
      title: 'Mettre sous forme de tableau',
      Component: Tableau,
      demo: { ...ventes(), tables: [{ range: 'A1:D7', name: 'Ventes' }] },
    },
    { kind: 'exercise', id: 'creer-tableau', exercise: creerTableau },
    { kind: 'exercise', id: 'nommer-ventes', exercise: nommerVentes },
    {
      kind: 'explanation',
      id: 'references',
      title: 'Les références structurées',
      Component: References,
      demo: tableCalculee(),
    },
    { kind: 'exercise', id: 'colonne-montant', exercise: colonneMontant },
    { kind: 'exercise', id: 'arobase', exercise: arobase },
    { kind: 'exercise', id: 'total-ventes', exercise: totalVentes },
    {
      kind: 'explanation',
      id: 'extension',
      title: 'Un tableau qui grandit',
      Component: Extension,
      demo: { ...tableCalculee(), cells: { ...tableCalculee().cells, F2: '=SUM(Ventes[Montant])' } },
    },
    { kind: 'exercise', id: 'nouvelle-ligne', exercise: nouvelleLigne },
    { kind: 'exercise', id: 'copie-total', exercise: copieTotal },
  ],
  sandbox: { ...tableCalculee(), rows: 40, cols: 12, locked: [] },
});
