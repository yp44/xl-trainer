import { defineModule } from '@sdk/module';
import Extraire from './steps/01-extraire';
import Nettoyer from './steps/02-nettoyer';
import Assembler from './steps/03-assembler';
import { codePostal, domaine, identifiant, longueur, nettoyerNoms, separer } from './exercises';

export default defineModule({
  id: 'travailler-texte',
  steps: [
    {
      kind: 'explanation',
      id: 'extraire',
      title: 'Extraire et mesurer',
      Component: Extraire,
      demo: {
        rows: 5,
        cols: 3,
        cells: { A1: '44000 Nantes', B1: '=LEFT(A1,5)', B2: '=MID(A1,7,6)', B3: '=LEN(A1)' },
        columnWidths: { A: 140 },
      },
    },
    { kind: 'exercise', id: 'code-postal', exercise: codePostal },
    { kind: 'exercise', id: 'longueur', exercise: longueur },
    {
      kind: 'explanation',
      id: 'nettoyer',
      title: 'Nettoyer et chercher',
      Component: Nettoyer,
      demo: {
        rows: 5,
        cols: 3,
        cells: { A1: '  jean   DUPONT ', B1: '=PROPER(TRIM(A1))', A2: 'lea@exemple.fr', B2: '=FIND("@",A2)' },
        columnWidths: { A: 160, B: 140 },
      },
    },
    { kind: 'exercise', id: 'nettoyer-noms', exercise: nettoyerNoms },
    { kind: 'exercise', id: 'domaine', exercise: domaine },
    {
      kind: 'explanation',
      id: 'assembler',
      title: 'Assembler des textes',
      Component: Assembler,
      demo: {
        rows: 5,
        cols: 4,
        cells: {
          A1: 'Léa',
          B1: 'Garnier',
          C1: '=A1&" "&B1',
          A2: { v: 12.5, format: 'currency' },
          C2: '="Prix : "&A2',
        },
        columnWidths: { C: 140 },
      },
    },
    { kind: 'exercise', id: 'identifiant', exercise: identifiant },
    { kind: 'exercise', id: 'separer-prenom-nom', exercise: separer },
  ],
  sandbox: { rows: 50, cols: 26, cells: {} },
});
