import { defineModule } from '@sdk/module';
import PlusieursChamps from './steps/01-plusieurs-champs';
import AfficherTrier from './steps/02-afficher-trier';
import Filtrer from './steps/03-filtrer';
import SourceTableau from './steps/04-source-tableau';
import { PAR_REGION, ventes } from './data';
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
      id: 'plusieurs-champs',
      title: 'Plusieurs champs dans une zone',
      Component: PlusieursChamps,
      demo: ventes([
        { ...PAR_REGION, rows: ['Région', 'Vendeur'], values: [SUM, { field: 'Montant', agg: 'average' }] },
      ]),
    },
    { kind: 'exercise', id: 'deux-niveaux', exercise: deuxNiveaux },
    { kind: 'exercise', id: 'sous-total', exercise: sousTotal },
    { kind: 'exercise', id: 'moyenne-et-max', exercise: moyenneEtMax },
    { kind: 'exercise', id: 'moyenne-totale', exercise: moyenneTotale },
    {
      kind: 'explanation',
      id: 'afficher-trier',
      title: 'Pourcentages et classement',
      Component: AfficherTrier,
      demo: ventes([
        {
          ...PAR_REGION,
          values: [SUM, { ...SUM, show: 'percentOfTotal' }],
          sort: [{ field: 'Région', order: 'desc', by: 0 }],
        },
      ]),
    },
    { kind: 'exercise', id: 'part-du-total', exercise: partDuTotal },
    { kind: 'exercise', id: 'classement', exercise: classement },
    {
      kind: 'explanation',
      id: 'filtrer',
      title: 'Filtrer un tableau croisé dynamique',
      Component: Filtrer,
      demo: ventes([{ ...PAR_REGION, filter: { field: 'Produit', items: ['Stylo'] } }]),
    },
    { kind: 'exercise', id: 'filtre-produit', exercise: filtreProduit },
    { kind: 'exercise', id: 'masquer-est', exercise: masquerEst },
    { kind: 'exercise', id: 'total-filtre', exercise: totalFiltre },
    {
      kind: 'explanation',
      id: 'source-tableau-explication',
      title: 'Partir d’un tableau',
      Component: SourceTableau,
      demo: ventes([{ ...PAR_REGION, source: 'Ventes' }], { table: true }),
    },
    { kind: 'exercise', id: 'source-tableau', exercise: sourceTableau },
  ],
  sandbox: { ...ventes([{ ...PAR_REGION, source: 'Ventes' }], { table: true }), rows: 40, cols: 16 },
});
