import { defineModule } from '@sdk/module';
import Projet from './steps/01-projet';
import { budget } from './data';
import { budgetTrimestre, pourquoiAbsolue } from './exercises';

export default defineModule({
  id: 'projet-debutant',
  steps: [
    { kind: 'explanation', id: 'projet', title: 'Le projet', Component: Projet, demo: budget() },
    { kind: 'exercise', id: 'pourquoi-absolue', exercise: pourquoiAbsolue },
    { kind: 'exercise', id: 'budget-trimestre', exercise: budgetTrimestre },
  ],
  sandbox: { ...budget(), rows: 50, cols: 26, locked: [] },
});
