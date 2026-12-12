import { defineModule } from '@sdk/module';
import Syntaxe from './steps/01-syntaxe';
import Modes from './steps/02-modes';
import {
  derniereCommande,
  modeSuperieur,
  nomParMatricule,
  taillesDifferentes,
  tarifPoids,
} from './exercises';

export default defineModule({
  id: 'fonction-recherchex',
  steps: [
    {
      kind: 'explanation',
      id: 'syntaxe',
      title: 'Deux plages au lieu d’un tableau',
      Component: Syntaxe,
      demo: {
        rows: 5,
        cols: 5,
        cells: {
          A1: 'Léa',
          A2: 'Hugo',
          A3: 'Inès',
          B1: 'M-07',
          B2: 'M-12',
          B3: 'M-31',
          D1: 'M-12',
          E1: '=XLOOKUP(D1,B1:B3,A1:A3,"Inconnu")',
        },
      },
    },
    { kind: 'exercise', id: 'nom-par-matricule', exercise: nomParMatricule },
    { kind: 'exercise', id: 'tailles-differentes', exercise: taillesDifferentes },
    {
      kind: 'explanation',
      id: 'modes',
      title: 'Les modes',
      Component: Modes,
      demo: {
        rows: 5,
        cols: 4,
        cells: {
          A1: 10,
          A2: 20,
          A3: 30,
          C1: 25,
          D1: '=XLOOKUP(C1,A1:A3,A1:A3,,-1)',
          D2: '=XLOOKUP(C1,A1:A3,A1:A3,,1)',
        },
      },
    },
    { kind: 'exercise', id: 'tarif-poids', exercise: tarifPoids },
    { kind: 'exercise', id: 'mode-superieur', exercise: modeSuperieur },
    { kind: 'exercise', id: 'derniere-commande', exercise: derniereCommande },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
