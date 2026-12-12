import { defineModule } from '@sdk/module';
import AutreFeuille from './steps/01-autre-feuille';
import Nommer from './steps/02-nommer';
import Gestionnaire from './steps/03-gestionnaire';
import { prix, trimestre } from './data';
import { apostrophes, bilanTrimestre, nommerTaux, nomSupprime, prixTTC, recopieNom } from './exercises';

export default defineModule({
  id: 'feuilles-et-noms',
  steps: [
    {
      kind: 'explanation',
      id: 'autre-feuille',
      title: 'Lire une autre feuille',
      Component: AutreFeuille,
      demo: trimestre(),
    },
    { kind: 'exercise', id: 'bilan-trimestre', exercise: bilanTrimestre },
    { kind: 'exercise', id: 'apostrophes', exercise: apostrophes },
    { kind: 'explanation', id: 'nommer', title: 'Nommer une cellule', Component: Nommer, demo: prix() },
    { kind: 'exercise', id: 'nommer-taux', exercise: nommerTaux },
    { kind: 'exercise', id: 'prix-ttc-nom', exercise: prixTTC },
    { kind: 'exercise', id: 'recopie-nom', exercise: recopieNom },
    {
      kind: 'explanation',
      id: 'gestionnaire',
      title: 'Le gestionnaire de noms',
      Component: Gestionnaire,
      demo: prix({ TauxTVA: '$B$1' }),
    },
    { kind: 'exercise', id: 'nom-supprime', exercise: nomSupprime },
  ],
  sandbox: { ...trimestre(), rows: 40, cols: 12, locked: [] },
});
