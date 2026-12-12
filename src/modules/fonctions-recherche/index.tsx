import { defineModule } from '@sdk/module';
import Principe from './steps/01-principe';
import Introuvable from './steps/02-introuvable';
import RechercheV from './steps/03-recherchev';
import Bareme from './steps/04-bareme';
import IndexEquiv from './steps/05-index-equiv';
import { catalogue } from './data';
import {
  facture,
  nonTrouve,
  prixRechercheV,
  prixRechercheX,
  quizRechercheV,
  rechercheGauche,
  remiseBareme,
} from './exercises';

export default defineModule({
  id: 'fonctions-recherche',
  steps: [
    {
      kind: 'explanation',
      id: 'principe',
      title: 'Chercher dans une table',
      Component: Principe,
      demo: catalogue({
        D1: { v: 'Référence', bold: true },
        E1: { v: 'Prix', bold: true },
        D2: 'P-106',
        E2: '=XLOOKUP(D2,A2:A9,C2:C9)',
      }),
    },
    { kind: 'exercise', id: 'prix-recherchex', exercise: prixRechercheX },
    {
      kind: 'explanation',
      id: 'introuvable',
      title: 'Quand rien n’est trouvé',
      Component: Introuvable,
      demo: catalogue({
        D1: { v: 'Référence', bold: true },
        E1: { v: 'Sans 4e argument', bold: true },
        F1: { v: 'Avec', bold: true },
        D2: 'P-999',
        E2: '=XLOOKUP(D2,A2:A9,C2:C9)',
        F2: '=XLOOKUP(D2,A2:A9,C2:C9,"Introuvable")',
      }),
    },
    { kind: 'exercise', id: 'non-trouve', exercise: nonTrouve },
    {
      kind: 'explanation',
      id: 'recherchev',
      title: 'RECHERCHEV, l’ancienne méthode',
      Component: RechercheV,
      demo: catalogue({
        D1: { v: 'Référence', bold: true },
        E1: { v: 'Exacte', bold: true },
        F1: { v: 'Approximative', bold: true },
        D2: 'P-104',
        E2: '=VLOOKUP(D2,A2:C9,3,FALSE)',
        F2: '=VLOOKUP(D2,A2:C9,3)',
      }),
    },
    { kind: 'exercise', id: 'prix-recherchev', exercise: prixRechercheV },
    { kind: 'exercise', id: 'quiz-recherchev', exercise: quizRechercheV },
    { kind: 'explanation', id: 'bareme', title: 'Chercher dans un barème', Component: Bareme },
    { kind: 'exercise', id: 'remise-bareme', exercise: remiseBareme },
    { kind: 'explanation', id: 'index-equiv', title: 'INDEX et EQUIV', Component: IndexEquiv },
    { kind: 'exercise', id: 'recherche-gauche', exercise: rechercheGauche },
    { kind: 'exercise', id: 'facture', exercise: facture },
  ],
  sandbox: catalogue({}, { rows: 50, cols: 26, locked: [] }),
});
