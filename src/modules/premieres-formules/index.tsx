import { defineModule } from '@sdk/module';
import Egal from './steps/01-egal';
import Operateurs from './steps/02-operateurs';
import TexteComparer from './steps/03-texte-comparer';
import {
  comparaison,
  factureSimple,
  moinsPuissance,
  montantCommande,
  moyenneDeuxNotes,
  nomComplet,
  priorite,
} from './exercises';

export default defineModule({
  id: 'premieres-formules',
  steps: [
    {
      kind: 'explanation',
      id: 'egal',
      title: 'Le signe =',
      Component: Egal,
      demo: {
        rows: 6,
        cols: 3,
        cells: {
          A1: { v: 'Quantité', bold: true },
          B1: 2,
          A2: { v: 'Prix unitaire', bold: true },
          B2: { v: 15, format: 'currency' },
          A3: { v: 'Montant', bold: true },
          B3: { v: '=B1*B2', format: 'currency' },
        },
      },
    },
    { kind: 'exercise', id: 'montant-commande', exercise: montantCommande },
    {
      kind: 'explanation',
      id: 'operateurs',
      title: 'Les opérateurs et leur ordre',
      Component: Operateurs,
      demo: {
        rows: 6,
        cols: 3,
        cells: {
          A1: { v: 'Calcul', bold: true },
          B1: { v: 'Résultat', bold: true },
          A2: '2+3*4',
          B2: '=2+3*4',
          A3: '(2+3)*4',
          B3: '=(2+3)*4',
          A4: '-2^2',
          B4: '=-2^2',
        },
      },
    },
    { kind: 'exercise', id: 'priorite', exercise: priorite },
    { kind: 'exercise', id: 'moins-puissance', exercise: moinsPuissance },
    { kind: 'exercise', id: 'moyenne-deux-notes', exercise: moyenneDeuxNotes },
    {
      kind: 'explanation',
      id: 'texte-comparer',
      title: 'Assembler du texte et comparer',
      Component: TexteComparer,
      demo: {
        rows: 6,
        cols: 4,
        cells: {
          A1: { v: 'Objectif', bold: true },
          B1: 10000,
          A2: { v: 'CA', bold: true },
          B2: 12500,
          A3: { v: 'Dépassé ?', bold: true },
          B3: '=B2>B1',
        },
      },
    },
    { kind: 'exercise', id: 'nom-complet', exercise: nomComplet },
    { kind: 'exercise', id: 'comparaison', exercise: comparaison },
    { kind: 'exercise', id: 'facture-simple', exercise: factureSimple },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
