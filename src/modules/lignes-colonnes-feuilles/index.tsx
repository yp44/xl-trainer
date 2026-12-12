import { defineModule } from '@sdk/module';
import Inserer from './steps/01-inserer';
import Masquer from './steps/02-masquer';
import Feuilles from './steps/03-feuilles';
import { classeur, fournitures, moyennes } from './data';
import {
  colonneMasquee,
  elargir,
  feuilleRenommee,
  ligneSupprimee,
  nouvelArticle,
  ranger,
  sommeMasquee,
} from './exercises';

export default defineModule({
  id: 'lignes-colonnes-feuilles',
  steps: [
    {
      kind: 'explanation',
      id: 'inserer',
      title: 'Insérer et supprimer',
      Component: Inserer,
      demo: fournitures(),
    },
    { kind: 'exercise', id: 'nouvel-article', exercise: nouvelArticle },
    { kind: 'exercise', id: 'ligne-supprimee', exercise: ligneSupprimee },
    { kind: 'explanation', id: 'masquer', title: 'Masquer et élargir', Component: Masquer, demo: moyennes() },
    { kind: 'exercise', id: 'colonne-masquee', exercise: colonneMasquee },
    { kind: 'exercise', id: 'somme-masquee', exercise: sommeMasquee },
    { kind: 'exercise', id: 'elargir', exercise: elargir },
    { kind: 'explanation', id: 'feuilles', title: 'Les onglets', Component: Feuilles, demo: classeur() },
    { kind: 'exercise', id: 'ranger-onglets', exercise: ranger },
    { kind: 'exercise', id: 'feuille-renommee', exercise: feuilleRenommee },
  ],
  sandbox: { ...classeur(), rows: 40, cols: 12, locked: [] },
});
