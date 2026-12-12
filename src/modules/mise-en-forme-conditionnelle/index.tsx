import { defineModule } from '@sdk/module';
import Surbrillance from './steps/01-surbrillance';
import RegleFormule from './steps/02-formule';
import Gerer from './steps/03-gerer';
import { deuxRegles, notes, taches } from './data';
import { celluleVide, ligneEnRetard, notesRouges, priorite, quelleReference, rupture } from './exercises';

export default defineModule({
  id: 'mise-en-forme-conditionnelle',
  steps: [
    {
      kind: 'explanation',
      id: 'surbrillance',
      title: 'Mettre des valeurs en évidence',
      Component: Surbrillance,
      demo: notes(),
    },
    { kind: 'exercise', id: 'notes-rouges', exercise: notesRouges },
    { kind: 'exercise', id: 'cellule-vide', exercise: celluleVide },
    { kind: 'exercise', id: 'rupture', exercise: rupture },
    {
      kind: 'explanation',
      id: 'regle-formule',
      title: 'Une règle avec une formule',
      Component: RegleFormule,
      demo: {
        ...taches(),
        conditional: [{ range: 'A2:C8', kind: 'formula', values: ['=$C2="En retard"'], style: 'rougeClair' }],
      },
    },
    { kind: 'exercise', id: 'ligne-en-retard', exercise: ligneEnRetard },
    { kind: 'exercise', id: 'quelle-reference', exercise: quelleReference },
    { kind: 'explanation', id: 'gerer', title: 'L’ordre des règles', Component: Gerer, demo: deuxRegles() },
    { kind: 'exercise', id: 'priorite', exercise: priorite },
  ],
  sandbox: { ...notes(), rows: 40, cols: 12, locked: [] },
});
