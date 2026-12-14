import { describe, expect, test } from 'vitest';
import { testExercise, type SheetStore } from '@sdk/testing';
import {
  actualiser,
  ajouterColonnes,
  commeSommeSiEns,
  creerTcd,
  nombreVentes,
  nouvelleLigne,
  totalGeneral,
} from '../exercises';

const SUM = { rows: 'Région', value: 'Montant', agg: 'sum' as const };
const create =
  (dest: string, fields: Parameters<SheetStore['createPivot']>[0]['fields']) => (s: SheetStore) => {
    s.goTo('B3');
    expect(s.createPivot({ source: s.tableDialogRange(), dest, fields }).ok).toBe(true);
  };
const change = (fields: Parameters<SheetStore['changePivot']>[0]) => (s: SheetStore) => {
  s.goTo('G3');
  expect(s.changePivot(fields).ok).toBe(true);
};

describe('tableaux croisés dynamiques', () => {
  test('créer le tableau croisé dynamique', () => {
    testExercise(creerTcd, {
      accepts: [create('F1', SUM), create('=$F$1', { ...SUM, rows: 'région' })],
      rejects: [
        { input: () => undefined, message: 'Crée' },
        { input: create('G2', SUM), message: 'F1' },
        { input: create('F1', { ...SUM, rows: 'Vendeur' }), message: 'Région' },
        { input: create('F1', { ...SUM, agg: 'count' }), message: 'somme' },
      ],
    });
  });

  test('ajouter les produits en colonnes', () => {
    testExercise(ajouterColonnes, {
      accepts: [change({ ...SUM, cols: 'Produit' })],
      rejects: [
        { input: () => undefined, message: 'Produit en colonnes' },
        { input: change({ ...SUM, cols: 'Vendeur' }), message: 'Produit' },
        {
          input: change({ rows: 'Produit', cols: 'Région', value: 'Montant', agg: 'sum' }),
          message: 'Région en lignes',
        },
      ],
    });
  });

  test('compter les ventes par vendeur', () => {
    testExercise(nombreVentes, {
      accepts: [change({ rows: 'Vendeur', value: 'Montant', agg: 'count' })],
      rejects: [
        { input: change({ rows: 'Vendeur', value: 'Montant', agg: 'sum' }), message: 'le nombre' },
        { input: change({ ...SUM, agg: 'count' }), message: 'Vendeur' },
        // Count of another field gives the same numbers, but the exercise asks for Montant
        { input: change({ rows: 'Vendeur', value: 'Produit', agg: 'count' }), message: 'Montant' },
      ],
    });
  });

  test('corriger et actualiser', () => {
    const corrige = (s: SheetStore) => {
      s.goTo('D5');
      expect(s.commit('95').ok).toBe(true);
    };
    testExercise(actualiser, {
      accepts: [
        (s) => {
          corrige(s);
          s.goTo('F3');
          expect(s.refreshPivot().ok).toBe(true);
        },
      ],
      rejects: [
        { input: corrige, message: 'actualise' },
        { input: () => undefined, message: 'D5' },
      ],
    });
  });

  test('quiz', () => {
    testExercise(totalGeneral, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
    testExercise(commeSommeSiEns, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
    testExercise(nouvelleLigne, { accepts: [['b']], rejects: [{ input: ['a'] }, { input: ['c'] }] });
  });
});
