import { defineModule } from '@sdk/module';
import Poignee from './steps/01-poignee';
import Series from './steps/02-series';
import { commande } from './data';
import { formuleEnD5, jours, mois, nombreSeul, planning, recopierFormule, seriePas } from './exercises';

const lignes = commande();

export default defineModule({
  id: 'recopie-series',
  steps: [
    {
      kind: 'explanation',
      id: 'poignee',
      title: 'La poignée de recopie',
      Component: Poignee,
      demo: { ...lignes, cells: { ...lignes.cells, D2: '=B2*C2' }, locked: [] },
    },
    { kind: 'exercise', id: 'recopier-formule', exercise: recopierFormule },
    { kind: 'exercise', id: 'formule-en-d5', exercise: formuleEnD5 },
    {
      kind: 'explanation',
      id: 'series',
      title: 'Créer des séries',
      Component: Series,
      demo: {
        rows: 10,
        cols: 6,
        cells: {
          A1: 5,
          A2: 10,
          B1: { v: '2026-03-12', format: 'date' },
          C1: { v: 'lundi', en: 'Monday' },
          D1: { v: 'janvier', en: 'January' },
          E1: 'Semaine 1',
        },
        columnWidths: { B: 110, E: 110 },
      },
    },
    { kind: 'exercise', id: 'serie-pas', exercise: seriePas },
    { kind: 'exercise', id: 'nombre-seul', exercise: nombreSeul },
    { kind: 'exercise', id: 'mois', exercise: mois },
    { kind: 'exercise', id: 'jours', exercise: jours },
    { kind: 'exercise', id: 'planning', exercise: planning },
  ],
  sandbox: { ...lignes, rows: 50, cols: 26, locked: [] },
});
