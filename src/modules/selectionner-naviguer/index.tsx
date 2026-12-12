import { defineModule } from '@sdk/module';
import Plages from './steps/01-plages';
import Clavier from './steps/02-clavier';
import { ventes } from './data';
import {
  compterCellules,
  ctrlFlecheTrou,
  derniereLigne,
  selectionnerColonne,
  selectionnerPlage,
  tableauVentes,
} from './exercises';

const tableau = ventes();

export default defineModule({
  id: 'selectionner-naviguer',
  steps: [
    { kind: 'explanation', id: 'plages', title: 'Les plages', Component: Plages, demo: tableau },
    { kind: 'exercise', id: 'selectionner-plage', exercise: selectionnerPlage },
    { kind: 'exercise', id: 'compter-cellules', exercise: compterCellules },
    {
      kind: 'explanation',
      id: 'clavier',
      title: 'Se déplacer au clavier',
      Component: Clavier,
      demo: tableau,
    },
    { kind: 'exercise', id: 'derniere-ligne', exercise: derniereLigne },
    { kind: 'exercise', id: 'ctrl-fleche-trou', exercise: ctrlFlecheTrou },
    { kind: 'exercise', id: 'selectionner-colonne', exercise: selectionnerColonne },
    { kind: 'exercise', id: 'tableau-ventes', exercise: tableauVentes },
  ],
  sandbox: { ...tableau, rows: 50, cols: 26 },
});
