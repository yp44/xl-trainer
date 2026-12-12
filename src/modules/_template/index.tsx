// Définition du module : la suite des étapes, chargée seulement quand l'élève ouvre le module.
// Une étape est soit une explication (composant + feuille de démonstration facultative),
// soit un exercice. Référence : docs/MODULE_SDK.md §3.
import { defineModule } from '@sdk/module';
import Introduction from './steps/01-introduction';
import Total from './steps/02-total';
import { listeDeCourses } from './data';
import { premierMontant, quizReference, recopierMontants, totalCourses } from './exercises';

const courses = listeDeCourses();

export default defineModule({
  // Même identifiant que dans manifest.ts.
  id: 'mon-module',
  steps: [
    {
      kind: 'explanation',
      id: 'introduction',
      title: 'Calculer un montant',
      Component: Introduction,
      // Feuille interactive affichée à côté de l'explication.
      demo: { ...courses, cells: { ...courses.cells, D2: '=B2*C2' }, locked: [] },
    },
    { kind: 'exercise', id: 'premier-montant', exercise: premierMontant },
    { kind: 'exercise', id: 'quiz-reference', exercise: quizReference },
    { kind: 'explanation', id: 'total', title: 'Recopier et additionner', Component: Total },
    { kind: 'exercise', id: 'recopier-montants', exercise: recopierMontants },
    { kind: 'exercise', id: 'total-courses', exercise: totalCourses },
  ],
  // Feuille libre proposée dans le bac à sable du module.
  sandbox: { ...courses, rows: 50, cols: 26, locked: [] },
});
