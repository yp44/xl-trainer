import { describe, test } from 'vitest';
import { testExercise, type SheetStore } from '@sdk/testing';
import {
  adresseCellule,
  allerZoneNom,
  barreFormule,
  chasseAuTresor,
  cliquerCellule,
  derniereColonne,
  zoneNom,
} from '../exercises';

const goTo = (address: string) => (s: SheetStore) => {
  s.goTo(address);
};

describe('découvrir l’interface', () => {
  test('QCM zone Nom', () => {
    testExercise(zoneNom, { accepts: [['b']], rejects: [{ input: ['a'] }, { input: ['c'] }] });
  });
  test('cliquer sur C4', () => {
    testExercise(cliquerCellule, {
      accepts: [goTo('C4')],
      rejects: [{ input: goTo('D3'), message: 'C4' }, { input: goTo('C4:C5') }, { input: () => {} }],
    });
  });
  test('aller en E25 avec la zone Nom', () => {
    testExercise(allerZoneNom, {
      accepts: [goTo('E25'), goTo('e25')],
      rejects: [{ input: goTo('E24') }, { input: goTo('Y5') }],
    });
  });
  test('adresse d’une cellule', () => {
    testExercise(adresseCellule, {
      accepts: [['a']],
      rejects: [{ input: ['b'], message: 'colonne' }, { input: ['c'] }, { input: ['d'] }],
    });
  });
  test('barre de formule', () => {
    testExercise(barreFormule, { accepts: [['b']], rejects: [{ input: ['a'], message: 'résultat' }] });
  });
  test('dernière colonne', () => {
    testExercise(derniereColonne, { accepts: [['c']], rejects: [{ input: ['b'], message: '2003' }] });
  });
  test('défi : chasse au trésor', () => {
    testExercise(chasseAuTresor, { task: 0, accepts: ['Martin', 'martin'], rejects: [{ input: 'Durand' }] });
    testExercise(chasseAuTresor, {
      task: 1,
      accepts: [goTo('C6')],
      rejects: [{ input: goTo('B6') }, { input: goTo('C5') }],
    });
    testExercise(chasseAuTresor, { task: 2, accepts: ['C6', 'c6'], rejects: [{ input: 'B6' }] });
  });
});
