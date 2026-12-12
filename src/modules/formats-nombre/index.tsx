import { defineModule } from '@sdk/module';
import ValeurAffichage from './steps/01-valeur-affichage';
import Pieges from './steps/02-pieges';
import { catalogue } from './data';
import {
  affichageArrondi,
  fiche,
  nombreEnDate,
  prixEnEuros,
  queContient,
  tauxTva,
  telephone,
} from './exercises';

export default defineModule({
  id: 'formats-nombre',
  steps: [
    {
      kind: 'explanation',
      id: 'valeur-affichage',
      title: 'Un format change l’affichage',
      Component: ValeurAffichage,
      demo: {
        rows: 6,
        cols: 3,
        cells: {
          A1: { v: 'Standard', bold: true },
          B1: 0.13,
          A2: { v: 'Pourcentage', bold: true },
          B2: { v: 0.13, format: 'percent' },
          A3: { v: 'Monétaire', bold: true },
          B3: { v: 0.13, format: 'currency' },
          A4: { v: 'Date courte', bold: true },
          B4: { v: '2026-03-15', format: 'date' },
          A5: { v: 'Standard', bold: true },
          B5: 46096,
        },
        columnWidths: { A: 110, B: 110 },
      },
    },
    { kind: 'exercise', id: 'prix-en-euros', exercise: prixEnEuros },
    { kind: 'exercise', id: 'que-contient', exercise: queContient },
    { kind: 'exercise', id: 'nombre-en-date', exercise: nombreEnDate },
    {
      kind: 'explanation',
      id: 'pieges',
      title: 'Pourcentages, arrondis et texte',
      Component: Pieges,
      demo: {
        rows: 4,
        cols: 3,
        cells: {
          A1: { v: '=1/3', format: 'number' },
          B1: '=A1*3',
          A2: { v: 0.2, format: 'percent' },
          A3: { v: '0612345678', format: 'text' },
        },
        columnWidths: { A: 110 },
      },
    },
    { kind: 'exercise', id: 'affichage-arrondi', exercise: affichageArrondi },
    { kind: 'exercise', id: 'taux-tva', exercise: tauxTva },
    { kind: 'exercise', id: 'telephone', exercise: telephone },
    { kind: 'exercise', id: 'fiche-promotions', exercise: fiche },
  ],
  sandbox: { ...catalogue(), rows: 50, cols: 26, locked: [] },
});
