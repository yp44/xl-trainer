import { describe, test } from 'vitest';
import { dateText } from '@sdk/hooks';
import { testExercise, type SheetStore } from '@sdk/testing';
import {
  alignement,
  codePostal,
  corrigerFaute,
  dateOuTexte,
  saisirValeurs,
  valeurAffichee,
} from '../exercises';

const type = (cells: Record<string, string>) => (s: SheetStore) => {
  for (const [a, text] of Object.entries(cells)) {
    s.goTo(a);
    s.commit(text);
  }
};

describe('saisir et modifier des données', () => {
  test('saisir quatre valeurs', () => {
    testExercise(saisirValeurs, {
      accepts: [
        type({ B2: 'Clavier', B3: '25', B4: '12.5', B5: dateText('2026-03-12', 'en') }),
        {
          input: type({ B2: 'Clavier', B3: '25', B4: '12,5', B5: dateText('2026-03-12', 'fr') }),
          language: 'fr',
        },
      ],
      rejects: [
        // The price typed with the wrong decimal separator is text, not a number.
        { input: type({ B2: 'Clavier', B3: '25', B4: '12,5', B5: '3/12/2026' }), message: 'B4' },
        { input: type({ B2: 'Clavier', B3: "'25", B4: '12.5', B5: '3/12/2026' }), message: 'B3' },
        { input: type({ B2: 'Clavier', B3: '25', B4: '12.5', B5: '12 mars 2026' }), message: 'B5' },
      ],
    });
  });
  test('QCM date ou texte', () => {
    testExercise(dateOuTexte, {
      accepts: [['b']],
      rejects: [{ input: ['a'], message: 'droite' }, { input: ['c'] }],
    });
  });
  test('corriger une faute', () => {
    testExercise(corrigerFaute, {
      accepts: [type({ A3: 'Pommes' })],
      rejects: [{ input: type({ A3: 'Pomes' }) }, { input: type({ A3: 'Pommes', A4: '' }) }],
    });
  });
  test('code postal', () => {
    testExercise(codePostal, {
      accepts: [type({ B2: "'06000" })],
      rejects: [{ input: type({ B2: '06000' }), message: 'apostrophe' }, { input: type({ B2: "'6000" }) }],
    });
  });
  test('valeur affichée', () => {
    testExercise(valeurAffichee, {
      accepts: [['c']],
      rejects: [{ input: ['a'], message: 'affich' }, { input: ['b'] }],
    });
  });
  test('alignement', () => {
    testExercise(alignement, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
  });
});
