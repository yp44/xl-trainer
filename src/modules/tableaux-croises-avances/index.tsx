import { defineModule } from '@sdk/module';
import Rappel from './steps/01-rappel';
import DeuxChamps from './steps/02-deux-champs';
import PlusieursCalculs from './steps/03-plusieurs-calculs';
import Pourcentage from './steps/04-pourcentage';
import Classer from './steps/05-classer';
import FiltreRapport from './steps/06-filtre-rapport';
import Decocher from './steps/07-decocher';
import SourceTableau from './steps/08-source-tableau';
import { PAR_REGION, PAR_VENDEUR, ventes } from './data';
import {
  classement,
  deuxNiveaux,
  filtreProduit,
  masquerEst,
  moyenneEtMax,
  moyenneTotale,
  partDuTotal,
  sourceTableau,
  sousTotal,
  totalFiltre,
} from './exercises';

const SUM = { field: 'Montant', agg: 'sum' as const };

export default defineModule({
  id: 'tableaux-croises-avances',
  steps: [
    {
      kind: 'explanation',
      id: 'rappel',
      title: 'Ce que tu vas apprendre',
      Component: Rappel,
      demo: ventes([PAR_REGION]),
    },
    {
      kind: 'explanation',
      id: 'deux-champs',
      title: 'Détailler les régions par vendeur',
      Component: DeuxChamps,
      demo: ventes([{ ...PAR_REGION, rows: ['Région', 'Vendeur'] }]),
    },
    { kind: 'exercise', id: 'deux-niveaux', exercise: deuxNiveaux },
    { kind: 'exercise', id: 'sous-total', exercise: sousTotal },
    {
      kind: 'explanation',
      id: 'plusieurs-calculs',
      title: 'Plusieurs calculs côte à côte',
      Component: PlusieursCalculs,
      demo: ventes([
        {
          ...PAR_REGION,
          values: [SUM, { field: 'Montant', agg: 'average' }],
        },
      ]),
    },
    { kind: 'exercise', id: 'moyenne-et-max', exercise: moyenneEtMax },
    { kind: 'exercise', id: 'moyenne-totale', exercise: moyenneTotale },
    {
      kind: 'explanation',
      id: 'pourcentage',
      title: 'La part de chaque région',
      Component: Pourcentage,
      demo: ventes([{ ...PAR_REGION, values: [SUM, { ...SUM, show: 'percentOfTotal' }] }]),
    },
    { kind: 'exercise', id: 'part-du-total', exercise: partDuTotal },
    {
      kind: 'explanation',
      id: 'classer',
      title: 'Classer du plus grand au plus petit',
      Component: Classer,
      demo: ventes([{ ...PAR_VENDEUR, sort: [{ field: 'Vendeur', order: 'desc', by: 0 }] }]),
    },
    { kind: 'exercise', id: 'classement', exercise: classement },
    {
      kind: 'explanation',
      id: 'filtre-rapport',
      title: 'Ne garder qu’un produit',
      Component: FiltreRapport,
      demo: ventes([{ ...PAR_REGION, filter: { field: 'Produit', items: ['Stylo'] } }]),
    },
    { kind: 'exercise', id: 'filtre-produit', exercise: filtreProduit },
    {
      kind: 'explanation',
      id: 'decocher',
      title: 'Retirer une région du tableau',
      Component: Decocher,
      demo: ventes([{ ...PAR_REGION, hidden: [{ field: 'Région', items: ['Est'] }] }]),
    },
    { kind: 'exercise', id: 'masquer-est', exercise: masquerEst },
    { kind: 'exercise', id: 'total-filtre', exercise: totalFiltre },
    {
      kind: 'explanation',
      id: 'source-tableau-explication',
      title: 'Partir d’un tableau pour ne rien oublier',
      Component: SourceTableau,
      demo: ventes([{ ...PAR_REGION, source: 'Ventes' }], { table: true }),
    },
    { kind: 'exercise', id: 'source-tableau', exercise: sourceTableau },
  ],
  sandbox: { ...ventes([{ ...PAR_REGION, source: 'Ventes' }], { table: true }), rows: 40, cols: 16 },
});
