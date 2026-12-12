import { defineModule } from '@sdk/module';
import Esperluette from './steps/01-esperluette';
import Joindre from './steps/02-joindre';
import { adresseMail, codeArticle, competences, nomComplet, prixFormat, vides } from './exercises';

export default defineModule({
  id: 'fonction-concat',
  steps: [
    {
      kind: 'explanation',
      id: 'esperluette',
      title: 'Coller des textes',
      Component: Esperluette,
      demo: { rows: 4, cols: 3, cells: { A1: 'Martin', B1: 'Léa', C1: '=B1&" "&A1' } },
    },
    { kind: 'exercise', id: 'nom-complet', exercise: nomComplet },
    { kind: 'exercise', id: 'code-article', exercise: codeArticle },
    { kind: 'exercise', id: 'prix-format', exercise: prixFormat },
    {
      kind: 'explanation',
      id: 'joindre',
      title: 'Un séparateur entre chaque valeur',
      Component: Joindre,
      demo: {
        rows: 3,
        cols: 6,
        cells: {
          A1: 'Excel',
          C1: 'Word',
          D1: '',
          F1: '=TEXTJOIN(", ",TRUE,A1:D1)',
          F2: '=TEXTJOIN(", ",FALSE,A1:D1)',
        },
      },
    },
    { kind: 'exercise', id: 'competences', exercise: competences },
    { kind: 'exercise', id: 'vides', exercise: vides },
    { kind: 'exercise', id: 'adresse-mail', exercise: adresseMail },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
