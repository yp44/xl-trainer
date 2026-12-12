import { defineModule } from '@sdk/module';
import Types from './steps/01-types';
import Modifier from './steps/02-modifier';
import StockeAffiche from './steps/03-stocke-affiche';
import {
  alignement,
  codePostal,
  corrigerFaute,
  dateOuTexte,
  saisirValeurs,
  valeurAffichee,
} from './exercises';

export default defineModule({
  id: 'saisir-donnees',
  steps: [
    {
      kind: 'explanation',
      id: 'types',
      title: 'Texte, nombres et dates',
      Component: Types,
      demo: {
        rows: 8,
        cols: 3,
        cells: {
          A1: { v: 'Texte', bold: true },
          B1: 'Clavier',
          A2: { v: 'Nombre', bold: true },
          B2: 12.5,
          A3: { v: 'Pourcentage', bold: true },
          B3: { v: 0.15, format: 'percent' },
          A4: { v: 'Date', bold: true },
          B4: { v: '2026-03-12', format: 'date' },
        },
      },
    },
    { kind: 'exercise', id: 'saisir-valeurs', exercise: saisirValeurs },
    { kind: 'exercise', id: 'date-ou-texte', exercise: dateOuTexte },
    { kind: 'exercise', id: 'alignement', exercise: alignement },
    { kind: 'explanation', id: 'modifier', title: 'Modifier, annuler, effacer', Component: Modifier },
    { kind: 'exercise', id: 'corriger-faute', exercise: corrigerFaute },
    {
      kind: 'explanation',
      id: 'stocke-affiche',
      title: 'Ce qui est stocké, ce qui est affiché',
      Component: StockeAffiche,
      demo: {
        rows: 6,
        cols: 3,
        cells: {
          A1: { v: 'Nombre', bold: true },
          A2: { v: 3.14159, format: 'number' },
          B1: { v: 'Code postal', bold: true },
          B2: '06000',
        },
      },
    },
    { kind: 'exercise', id: 'valeur-affichee', exercise: valeurAffichee },
    { kind: 'exercise', id: 'code-postal', exercise: codePostal },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
