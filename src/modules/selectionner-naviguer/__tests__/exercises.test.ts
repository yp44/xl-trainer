import { describe, test } from 'vitest';
import { testExercise, type SheetStore } from '@sdk/testing';
import {
  compterCellules,
  ctrlFlecheTrou,
  derniereLigne,
  selectionnerColonne,
  selectionnerPlage,
  tableauVentes,
} from '../exercises';

const goTo = (address: string) => (s: SheetStore) => {
  s.goTo(address);
};

describe('sélectionner et se déplacer', () => {
  test('sélectionner une plage', () => {
    testExercise(selectionnerPlage, {
      accepts: [
        goTo('B2:D6'),
        goTo('D6:B2'),
        (s) => {
          s.goTo('B2');
          for (let i = 0; i < 4; i++) s.move(1, 0, { extend: true });
          for (let i = 0; i < 2; i++) s.move(0, 1, { extend: true });
        },
      ],
      rejects: [{ input: goTo('B2:D5'), message: 'B2:D6' }, { input: goTo('B2') }],
    });
  });
  test('compter les cellules', () => {
    testExercise(compterCellules, {
      accepts: [['c']],
      rejects: [{ input: ['a'], message: 'lignes' }, { input: ['b'] }],
    });
  });
  test('dernière ligne remplie', () => {
    testExercise(derniereLigne, {
      accepts: [
        (s) => {
          s.goTo('A1');
          s.move(1, 0, { jump: true });
        },
        goTo('A40'),
      ],
      rejects: [{ input: goTo('A41') }, { input: goTo('A39') }],
    });
  });
  test('sélectionner une colonne entière', () => {
    testExercise(selectionnerColonne, {
      accepts: [
        (s) => {
          s.goTo('C4');
          s.selectEntireColumn();
        },
      ],
      rejects: [{ input: goTo('C2:C12') }, { input: goTo('C4') }],
    });
  });
  test('Ctrl+flèche et cellule vide', () => {
    testExercise(ctrlFlecheTrou, {
      accepts: [['b']],
      rejects: [{ input: ['c'], message: 'vide' }, { input: ['a'] }],
    });
  });
  test('défi : le tableau des ventes', () => {
    testExercise(tableauVentes, {
      task: 0,
      accepts: [
        goTo('A1:D13'),
        (s) => {
          s.goTo('B5');
          s.selectAll();
        },
      ],
      rejects: [{ input: goTo('A2:D13') }],
    });
    testExercise(tableauVentes, { task: 1, accepts: ['52'], rejects: [{ input: '48' }, { input: '13' }] });
    testExercise(tableauVentes, { task: 2, accepts: ['Martin', 'MARTIN'], rejects: [{ input: 'Bernard' }] });
  });
});
