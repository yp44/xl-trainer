import { describe, expect, test } from 'vitest';
import { testExercise, type SheetStore } from '@sdk/testing';
import { createSheetStore } from '@sdk/sheet';
import type { ManipulationExercise } from '@sdk/exercises';
import {
  arobase,
  colonneMontant,
  copieTotal,
  creerTableau,
  nommerVentes,
  nouvelleLigne,
  totalVentes,
} from '../exercises';

const type =
  (...entries: [string, string][]) =>
  (s: SheetStore) => {
    for (const [a, v] of entries) {
      s.goTo(a);
      expect(s.commit(v).ok).toBe(true);
    }
  };

describe('tableaux structurés', () => {
  test('mettre sous forme de tableau', () => {
    testExercise(creerTableau, {
      accepts: [
        (s) => {
          s.goTo('B3');
          expect(s.createTable({ range: s.tableDialogRange(), headers: true }).ok).toBe(true);
        },
        (s) => void s.createTable({ range: '=$A$1:$D$7', headers: true, name: 'Ventes' }),
      ],
      rejects: [
        { input: () => undefined, message: 'tableau' },
        { input: (s) => void s.createTable({ range: 'A1:C7', headers: true }) },
        { input: (s) => void s.createTable({ range: 'A1:D6', headers: true }) },
      ],
    });
  });

  test('renommer le tableau', () => {
    testExercise(nommerVentes, {
      accepts: [
        (s) => {
          s.goTo('C4');
          expect(s.renameTable('Ventes').ok).toBe(true);
        },
        // Table names do not depend on case for references, but the check reads the name as typed
        (s) => {
          s.goTo('A1');
          expect(s.renameTable('ventes').ok).toBe(true);
        },
      ],
      rejects: [
        { input: () => undefined, message: 'Ventes' },
        {
          input: (s) => {
            s.goTo('A2');
            s.renameTable('Ventes2026');
          },
          message: 'Ventes',
        },
      ],
    });
  });

  test('colonne calculée', () => {
    testExercise(colonneMontant, {
      accepts: [
        type(['D2', '=[@Qté]*[@Prix]']),
        type(['D5', '=[@Prix]*[@Qté]']),
        type(['D2', '=Ventes[@Qté]*Ventes[@Prix]']),
        { input: type(['D2', '=[@Qté]*[@Prix]']), language: 'fr' },
      ],
      rejects: [
        { input: type(['D2', '=B2*C2']), message: 'référence structurée' },
        { input: type(['D2', '=[@Qté]*1.5']) },
        { input: type(['D2', '=[@Qté]+[@Prix]']) },
      ],
    });
  });

  test('total de la colonne', () => {
    testExercise(totalVentes, {
      accepts: [
        type(['F2', '=SUM(Ventes[Montant])']),
        type(['F2', '=sum(ventes[montant])']),
        { input: type(['F2', '=SOMME(Ventes[Montant])']), language: 'fr' },
      ],
      rejects: [
        { input: type(['F2', '=SUM(D2:D7)']), message: 'référence structurée' },
        { input: type(['F2', '=SUM(Ventes[Prix])']) },
        { input: type(['F2', '=114.6']) },
      ],
    });
  });

  test('ajouter une ligne', () => {
    testExercise(nouvelleLigne, {
      accepts: [
        type(['A8', 'Agenda'], ['B8', '2'], ['C8', '12']),
        type(['C8', '12'], ['B8', '2'], ['A8', 'Agenda']),
      ],
      rejects: [
        { input: () => undefined, message: 'ligne' },
        { input: type(['A9', 'Agenda'], ['B9', '2'], ['C9', '12']), message: 'ligne' },
        { input: type(['A8', 'Agenda'], ['B8', '2']) },
      ],
    });
  });

  test('a value typed below the calculated column is refused', () => {
    const s = createSheetStore((nouvelleLigne as ManipulationExercise).sheet, {
      language: 'fr',
      features: { tables: true },
    });
    s.goTo('D8');
    expect(s.commit('24').ok).toBe(false);
  });

  test('quiz', () => {
    testExercise(arobase, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
    testExercise(copieTotal, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
  });
});
