import { defineModule } from '@sdk/module';
import Nombres from './steps/01-nombres';
import Dates from './steps/02-dates';
import { livraisons, prix } from './data';
import { codeAnglais, etiquette, jourSemaine, livraison, moisAnnee, sommeTextes } from './exercises';

export default defineModule({
  id: 'fonction-texte',
  steps: [
    {
      kind: 'explanation',
      id: 'nombres',
      title: 'Un nombre mis en forme dans un texte',
      Component: Nombres,
      demo: {
        ...prix(),
        cells: { ...prix().cells, C2: '=A2&" : "&TEXT(B2,"0.00")&" €"', C3: '="Prix : "&B3' },
      },
    },
    { kind: 'exercise', id: 'etiquette', exercise: etiquette },
    { kind: 'exercise', id: 'somme-textes', exercise: sommeTextes },
    {
      kind: 'explanation',
      id: 'dates',
      title: 'Les dates et la langue d’Excel',
      Component: Dates,
      demo: {
        ...livraisons(),
        cells: {
          ...livraisons().cells,
          C2: '="Livraison le "&TEXT(B2,"dd/mm/yyyy")',
          C3: '="Livraison le "&B3',
          C4: '=TEXT(B4,"dddd d mmmm yyyy")',
        },
      },
    },
    { kind: 'exercise', id: 'livraison', exercise: livraison },
    { kind: 'exercise', id: 'jour-semaine', exercise: jourSemaine },
    { kind: 'exercise', id: 'mois-annee', exercise: moisAnnee },
    { kind: 'exercise', id: 'code-anglais', exercise: codeAnglais },
  ],
  sandbox: { ...livraisons(), rows: 40, cols: 12, locked: [] },
});
