import { defineModule } from '@sdk/module';
import TestLogique from './steps/01-test';
import Si from './steps/02-si';
import EtOu from './steps/03-et-ou';
import Imbriques from './steps/04-imbriques';
import Erreurs from './steps/05-erreurs';
import { admis, commissions, mention, prime, quizCasse, sierreur } from './exercises';

const notes = {
  A1: { v: 'Élève', bold: true },
  B1: { v: 'Moyenne', bold: true },
  A2: 'Alice',
  B2: 14.5,
  A3: 'Bilal',
  B3: 9.5,
  A4: 'Chloé',
  B4: 10,
};

export default defineModule({
  id: 'fonctions-logiques',
  steps: [
    {
      kind: 'explanation',
      id: 'test-logique',
      title: 'Un test logique',
      Component: TestLogique,
      demo: {
        rows: 6,
        cols: 3,
        cells: {
          ...notes,
          C1: { v: 'Au moins 10 ?', bold: true },
          C2: '=B2>=10',
          C3: '=B3>=10',
          C4: '=B4>=10',
        },
      },
    },
    {
      kind: 'explanation',
      id: 'si',
      title: 'Choisir avec SI',
      Component: Si,
      demo: {
        rows: 6,
        cols: 3,
        cells: {
          ...notes,
          C1: { v: 'Résultat', bold: true },
          C2: '=IF(B2>=10,"Admis","Refusé")',
          C3: '=IF(B3>=10,"Admis","Refusé")',
          C4: '=IF(B4>=10,"Admis","Refusé")',
        },
      },
    },
    { kind: 'exercise', id: 'admis', exercise: admis },
    { kind: 'explanation', id: 'et-ou', title: 'Plusieurs conditions : ET, OU', Component: EtOu },
    { kind: 'exercise', id: 'prime', exercise: prime },
    { kind: 'explanation', id: 'imbriques', title: 'Plus de deux résultats', Component: Imbriques },
    { kind: 'exercise', id: 'mention', exercise: mention },
    {
      kind: 'explanation',
      id: 'erreurs',
      title: 'Remplacer une erreur',
      Component: Erreurs,
      demo: {
        rows: 5,
        cols: 4,
        cells: {
          A1: { v: 'CA', bold: true },
          B1: { v: 'Quantité', bold: true },
          C1: { v: 'Sans SIERREUR', bold: true },
          D1: { v: 'Avec SIERREUR', bold: true },
          A2: 240,
          B2: 48,
          C2: '=A2/B2',
          D2: '=IFERROR(A2/B2,"Pas de vente")',
          A3: 0,
          B3: 0,
          C3: '=A3/B3',
          D3: '=IFERROR(A3/B3,"Pas de vente")',
        },
      },
    },
    { kind: 'exercise', id: 'sierreur', exercise: sierreur },
    { kind: 'exercise', id: 'quiz-casse', exercise: quizCasse },
    { kind: 'exercise', id: 'commissions', exercise: commissions },
  ],
  sandbox: {
    rows: 50,
    cols: 26,
    cells: { ...notes, A5: 'David', B5: 7, A6: 'Emma', B6: 12 },
  },
});
