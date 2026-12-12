import { defineModule } from '@sdk/module';
import SiConditions from './steps/01-si-conditions';
import SiMultiple from './steps/02-si-multiple';
import { aucuneVraie, fraisZone, mentions, ordreTests, sansDefaut, statutCommande } from './exercises';

export default defineModule({
  id: 'fonction-si-conditions',
  steps: [
    {
      kind: 'explanation',
      id: 'si-conditions',
      title: 'Plusieurs tests, dans l’ordre',
      Component: SiConditions,
      demo: {
        rows: 4,
        cols: 3,
        cells: {
          A1: 15,
          B1: '=IFS(A1>=16,"Très bien",A1>=14,"Bien",TRUE,"Autre")',
          A2: 9,
          B2: '=IFS(A2>=10,"Admis")',
        },
      },
    },
    { kind: 'exercise', id: 'mentions', exercise: mentions },
    { kind: 'exercise', id: 'ordre-tests', exercise: ordreTests },
    { kind: 'exercise', id: 'aucune-vraie', exercise: aucuneVraie },
    {
      kind: 'explanation',
      id: 'si-multiple',
      title: 'Une valeur, plusieurs cas',
      Component: SiMultiple,
      demo: {
        rows: 4,
        cols: 3,
        cells: {
          A1: 2,
          B1: '=SWITCH(A1,1,"Lundi",2,"Mardi","Autre jour")',
          A2: 5,
          B2: '=SWITCH(A2,1,"Lundi",2,"Mardi")',
        },
      },
    },
    { kind: 'exercise', id: 'statut-commande', exercise: statutCommande },
    { kind: 'exercise', id: 'sans-defaut', exercise: sansDefaut },
    { kind: 'exercise', id: 'frais-zone', exercise: fraisZone },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
