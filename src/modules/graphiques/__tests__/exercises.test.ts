import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import {
  axeTronque,
  lireCourbe,
  plageColonnes,
  plageTotal,
  typeEvolution,
  typeLibelles,
  typeParts,
  typeRelation,
} from '../exercises';

describe('graphiques', () => {
  test('choisir le type', () => {
    testExercise(typeEvolution, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
    testExercise(typeParts, { accepts: [['b']], rejects: [{ input: ['a'] }, { input: ['c'] }] });
    testExercise(typeRelation, { accepts: [['c']], rejects: [{ input: ['a'] }, { input: ['b'] }] });
    testExercise(typeLibelles, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
  });

  test('sélectionner les données sans le total', () => {
    testExercise(plageTotal, {
      accepts: [(s) => void s.goTo('A3:B9'), (s) => void s.goTo('B9:A3')],
      rejects: [
        { input: (s) => void s.goTo('A3:B10'), message: 'ni le total' },
        { input: (s) => void s.goTo('A1:B9'), message: 'ni le titre' },
        { input: (s) => void s.goTo('A4:B9') },
        { input: (s) => void s.goTo('B3') },
        // One cell: Excel would take the whole region, total included
        { input: (s) => void s.goTo('A5') },
      ],
    });
  });

  test('sélectionner deux séries sans les commentaires', () => {
    testExercise(plageColonnes, {
      accepts: [(s) => void s.goTo('A1:C7'), (s) => void s.goTo('C7:A1')],
      rejects: [
        { input: (s) => void s.goTo('A1:D7'), message: 'sans les commentaires' },
        { input: (s) => void s.goTo('B1:C7') },
        { input: (s) => void s.goTo('A1:C6') },
      ],
    });
  });

  test('lire un graphique', () => {
    testExercise(axeTronque, { accepts: [['b']], rejects: [{ input: ['a'] }, { input: ['c'] }] });
    testExercise(lireCourbe, {
      accepts: [['a', 'b']],
      rejects: [{ input: ['a'] }, { input: ['a', 'b', 'c'] }, { input: ['a', 'b', 'd'] }, { input: ['d'] }],
    });
  });
});
