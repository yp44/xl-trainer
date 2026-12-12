import { describe, expect, test } from 'vitest';
import { area, testExercise, type SheetStore } from '@sdk/testing';
import {
  affichageArrondi,
  fiche,
  nombreEnDate,
  prixEnEuros,
  queContient,
  tauxTva,
  telephone,
} from '../exercises';

const format = (range: string, f: string) => (s: SheetStore) => {
  s.selectArea(area(range));
  expect(s.setFormat(f).ok).toBe(true);
};
const type = (cell: string, text: string) => (s: SheetStore) => {
  s.goTo(cell);
  s.commit(text);
};
const all =
  (...steps: ((s: SheetStore) => void)[]) =>
  (s: SheetStore) =>
    steps.forEach((f) => f(s));

describe('formats de nombre', () => {
  test('prix en euros', () => {
    testExercise(prixEnEuros, {
      accepts: [format('B2:B7', 'currency')],
      rejects: [
        { input: format('B2:B6', 'currency'), message: 'B7' },
        { input: format('B2:B7', 'number2') },
        { input: all(format('B2:B7', 'currency'), type('B3', '13')), message: 'changer' },
      ],
    });
  });
  test('QCM 13 %', () => {
    testExercise(queContient, { accepts: [['b']], rejects: [{ input: ['a'], message: '1300' }] });
  });
  test('nombre en date', () => {
    testExercise(nombreEnDate, {
      accepts: [format('B2', 'shortDate')],
      rejects: [{ input: format('B2', 'longDate') }, { input: format('B2', 'general') }],
    });
  });
  test('QCM affichage arrondi', () => {
    testExercise(affichageArrondi, { accepts: [['b']], rejects: [{ input: ['a'], message: 'complète' }] });
  });
  test('le piège du pourcentage', () => {
    testExercise(tauxTva, {
      accepts: [
        all(format('B1', 'percent0'), type('B1', '20')),
        all(type('B1', '20%'), format('B1', 'percent0')),
        { input: all(format('B1', 'percent0'), type('B1', '20')), language: 'fr' },
      ],
      rejects: [
        { input: format('B1', 'percent0'), message: '2000' },
        { input: type('B1', '0,2'), message: 'Pourcentage' },
      ],
    });
  });
  test('garder le zéro', () => {
    const numeros = all(type('B2', '0612345678'), type('B3', '0698765432'), type('B4', '0145678901'));
    testExercise(telephone, {
      accepts: [all(format('B2:B4', 'text'), numeros)],
      rejects: [
        { input: all(numeros, format('B2:B4', 'text')), message: 'zéro' },
        { input: numeros, message: 'Texte' },
      ],
    });
  });
  test('défi : fiche des promotions', () => {
    testExercise(fiche, {
      task: 0,
      accepts: [format('B2:B5', 'currency')],
      rejects: [{ input: format('B2:B5', 'percent0') }],
    });
    testExercise(fiche, {
      task: 1,
      accepts: [format('C2:C5', 'longDate')],
      rejects: [{ input: format('C2:C4', 'longDate') }],
    });
    testExercise(fiche, {
      task: 2,
      accepts: [format('D2:D5', 'percent0')],
      rejects: [{ input: all(format('D2:D5', 'percent0'), type('D2', '15')), message: '10 %' }],
    });
  });
});
