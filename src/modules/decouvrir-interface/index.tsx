import { defineModule } from '@sdk/module';
import Ecran from './steps/01-ecran';
import ZoneNomEtBarre from './steps/02-zone-nom';
import { commandes } from './data';
import {
  adresseCellule,
  allerZoneNom,
  barreFormule,
  chasseAuTresor,
  cliquerCellule,
  derniereColonne,
  zoneNom,
} from './exercises';

const liste = commandes();

export default defineModule({
  id: 'decouvrir-interface',
  steps: [
    { kind: 'explanation', id: 'ecran', title: 'L’écran du tableur', Component: Ecran, demo: liste },
    { kind: 'exercise', id: 'cliquer-c4', exercise: cliquerCellule },
    { kind: 'exercise', id: 'adresse-cellule', exercise: adresseCellule },
    {
      kind: 'explanation',
      id: 'zone-nom-barre',
      title: 'La zone Nom et la barre de formule',
      Component: ZoneNomEtBarre,
      demo: {
        rows: 6,
        cols: 4,
        cells: { A1: { v: 'Prix', bold: true }, A2: 10, B1: { v: 'Triple', bold: true }, B2: '=A2*3' },
      },
    },
    { kind: 'exercise', id: 'zone-nom', exercise: zoneNom },
    { kind: 'exercise', id: 'aller-zone-nom', exercise: allerZoneNom },
    { kind: 'exercise', id: 'barre-formule', exercise: barreFormule },
    { kind: 'exercise', id: 'derniere-colonne', exercise: derniereColonne },
    { kind: 'exercise', id: 'chasse-au-tresor', exercise: chasseAuTresor },
  ],
  sandbox: { ...liste, rows: 50, cols: 26 },
});
