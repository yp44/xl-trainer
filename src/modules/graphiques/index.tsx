import { defineModule } from '@sdk/module';
import Types from './steps/01-types';
import Donnees from './steps/02-donnees';
import Lire from './steps/03-lire';
import { AXE_COMPLET, AXE_TRONQUE, BARRES, COURBE, deuxRegions, HISTOGRAMME, NUAGE, SECTEURS } from './data';
import {
  axeTronque,
  lireCourbe,
  plageColonnes,
  plageTotal,
  typeEvolution,
  typeLibelles,
  typeParts,
  typeRelation,
} from './exercises';

export default defineModule({
  id: 'graphiques',
  steps: [
    {
      kind: 'explanation',
      id: 'types',
      title: 'Choisir le bon type',
      Component: Types,
      charts: [HISTOGRAMME, COURBE, SECTEURS, BARRES, NUAGE],
    },
    { kind: 'exercise', id: 'type-evolution', exercise: typeEvolution },
    { kind: 'exercise', id: 'type-parts', exercise: typeParts },
    { kind: 'exercise', id: 'type-relation', exercise: typeRelation },
    { kind: 'exercise', id: 'type-libelles', exercise: typeLibelles },
    {
      kind: 'explanation',
      id: 'donnees',
      title: 'Sélectionner les bonnes données',
      Component: Donnees,
      demo: deuxRegions(),
    },
    { kind: 'exercise', id: 'plage-total', exercise: plageTotal },
    { kind: 'exercise', id: 'plage-colonnes', exercise: plageColonnes },
    {
      kind: 'explanation',
      id: 'lire',
      title: 'Lire un graphique d’un œil critique',
      Component: Lire,
      charts: [AXE_TRONQUE, AXE_COMPLET],
    },
    { kind: 'exercise', id: 'axe-tronque', exercise: axeTronque },
    { kind: 'exercise', id: 'lire-courbe', exercise: lireCourbe },
  ],
  sandbox: { ...deuxRegions(), rows: 40, cols: 12, locked: [] },
});
