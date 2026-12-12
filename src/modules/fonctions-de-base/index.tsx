import { defineModule } from '@sdk/module';
import Anatomie from './steps/01-anatomie';
import Statistiques from './steps/02-statistiques';
import Compter from './steps/03-compter';
import SommeAuto from './steps/04-somme-auto';
import { notesClasse, ventesSemestre } from './data';
import { moyenneNotes, nbEleves, nbNotes, quizMoyenneVide, sommeAuto, totalVentes } from './exercises';

const ventes = ventesSemestre();
const notes = notesClasse();

export default defineModule({
  id: 'fonctions-de-base',
  steps: [
    {
      kind: 'explanation',
      id: 'anatomie',
      title: 'Anatomie d’une fonction',
      Component: Anatomie,
      demo: { ...ventes, cells: { ...ventes.cells, B8: '=SUM(B2:B7)' } },
    },
    { kind: 'exercise', id: 'total-ventes', exercise: totalVentes },
    {
      kind: 'explanation',
      id: 'statistiques',
      title: 'Moyenne, minimum, maximum',
      Component: Statistiques,
      demo: {
        ...notes,
        cells: {
          ...notes.cells,
          A9: { v: 'Moyenne', bold: true },
          B9: '=AVERAGE(B2:B7)',
          A10: { v: 'Min', bold: true },
          B10: '=MIN(B2:B7)',
          A11: { v: 'Max', bold: true },
          B11: '=MAX(B2:B7)',
        },
        rows: 12,
      },
    },
    { kind: 'exercise', id: 'moyenne-notes', exercise: moyenneNotes },
    {
      kind: 'explanation',
      id: 'compter',
      title: 'Compter des cellules',
      Component: Compter,
      demo: {
        ...notes,
        cells: {
          ...notes.cells,
          D2: { v: 'Nombres', bold: true },
          E2: '=COUNT(B2:B7)',
          D3: { v: 'Non vides', bold: true },
          E3: '=COUNTA(B2:B7)',
        },
      },
    },
    { kind: 'exercise', id: 'nb-notes', exercise: nbNotes },
    { kind: 'exercise', id: 'nb-eleves', exercise: nbEleves },
    {
      kind: 'explanation',
      id: 'somme-auto-explication',
      title: 'La somme automatique',
      Component: SommeAuto,
    },
    { kind: 'exercise', id: 'somme-auto', exercise: sommeAuto },
    { kind: 'exercise', id: 'quiz-moyenne-vide', exercise: quizMoyenneVide },
  ],
  sandbox: { ...ventes, rows: 50, cols: 26, locked: [] },
});
