import { defineModule } from '@sdk/module';
import Liste from './steps/01-liste';
import NombresDates from './steps/02-nombres-dates';
import Messages from './steps/03-messages';
import { classe } from './data';
import { collerRemplace, dateRendu, notesSur20, ouiNon, statutListe, valeurExistante } from './exercises';

export default defineModule({
  id: 'validation-donnees',
  steps: [
    {
      kind: 'explanation',
      id: 'liste',
      title: 'Une liste de choix',
      Component: Liste,
      demo: {
        ...classe(),
        validation: [
          { range: 'C2:C9', kind: 'list', source: 'Oui,Non' },
          { range: 'D2:D9', kind: 'list', source: '=$G$2:$G$5' },
        ],
      },
    },
    { kind: 'exercise', id: 'oui-non', exercise: ouiNon },
    { kind: 'exercise', id: 'statut-liste', exercise: statutListe },
    {
      kind: 'explanation',
      id: 'nombres-dates',
      title: 'Limiter les nombres et les dates',
      Component: NombresDates,
      demo: {
        ...classe(),
        validation: [{ range: 'B2:B9', kind: 'decimal', operator: 'between', values: ['0', '20'] }],
      },
    },
    { kind: 'exercise', id: 'notes-sur-20', exercise: notesSur20 },
    { kind: 'exercise', id: 'valeur-existante', exercise: valeurExistante },
    {
      kind: 'explanation',
      id: 'messages',
      title: 'Messages de saisie et d’erreur',
      Component: Messages,
      demo: {
        ...classe(),
        validation: [
          {
            range: 'E2:E9',
            kind: 'date',
            operator: 'between',
            values: ['=DATE(2026,9,1)', '=DATE(2026,12,18)'],
            input: { title: 'Date de rendu', text: 'Entre le 01/09/2026 et le 18/12/2026.' },
          },
        ],
      },
    },
    { kind: 'exercise', id: 'date-rendu', exercise: dateRendu },
    { kind: 'exercise', id: 'coller-remplace', exercise: collerRemplace },
  ],
  sandbox: { ...classe(), rows: 40, cols: 12, locked: [] },
});
