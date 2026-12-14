import { defineModule } from '@sdk/module';
import Creer from './steps/01-creer';
import Champs from './steps/02-champs';
import Actualiser from './steps/03-actualiser';
import { PAR_REGION, ventes } from './data';
import {
  actualiser,
  ajouterColonnes,
  commeSommeSiEns,
  creerTcd,
  nombreVentes,
  nouvelleLigne,
  totalGeneral,
} from './exercises';

export default defineModule({
  id: 'tableaux-croises',
  steps: [
    {
      kind: 'explanation',
      id: 'creer',
      title: 'Résumer une liste en quelques clics',
      Component: Creer,
      demo: ventes([PAR_REGION]),
    },
    { kind: 'exercise', id: 'creer-tcd', exercise: creerTcd },
    { kind: 'exercise', id: 'total-general', exercise: totalGeneral },
    {
      kind: 'explanation',
      id: 'champs',
      title: 'Lignes, colonnes et valeurs',
      Component: Champs,
      demo: ventes([{ ...PAR_REGION, cols: 'Produit' }]),
    },
    { kind: 'exercise', id: 'ajouter-colonnes', exercise: ajouterColonnes },
    { kind: 'exercise', id: 'nombre-ventes', exercise: nombreVentes },
    { kind: 'exercise', id: 'comme-somme-si-ens', exercise: commeSommeSiEns },
    {
      kind: 'explanation',
      id: 'actualisation',
      title: 'Actualiser',
      Component: Actualiser,
      demo: ventes([PAR_REGION]),
    },
    { kind: 'exercise', id: 'actualiser', exercise: actualiser },
    { kind: 'exercise', id: 'nouvelle-ligne', exercise: nouvelleLigne },
  ],
  sandbox: { ...ventes([PAR_REGION]), rows: 40, cols: 16, locked: [] },
});
