import { describe, expect, test } from 'vitest';
import { testExercise, type SheetStore } from '@sdk/testing';
import {
  classement,
  deuxNiveaux,
  filtreProduit,
  masquerEst,
  moyenneEtMax,
  moyenneTotale,
  partDuTotal,
  sourceTableau,
  sousTotal,
  totalFiltre,
} from '../exercises';

type Fields = Parameters<SheetStore['changePivot']>[0];
const SUM = { field: 'Montant', agg: 'sum' as const };
const base = (rows: string[] = ['Région']) => ({ rows, cols: [], values: [SUM] });
const change = (fields: Fields) => (s: SheetStore) => {
  s.goTo('G2');
  expect(s.changePivot(fields).ok).toBe(true);
};
const v = (s: SheetStore, a: string) => s.wb.getValue(s.sheet, a);

describe('tableaux croisés dynamiques avancés', () => {
  test('deux champs en lignes', () => {
    testExercise(deuxNiveaux, {
      accepts: [
        (s) => {
          change(base(['Région', 'vendeur']))(s);
          expect(v(s, 'F2')).toBe('Est');
          expect(v(s, 'F3')).toBe('Chloé');
          expect(v(s, 'G4')).toBe(550);
        },
      ],
      rejects: [
        { input: () => undefined, message: 'Région puis Vendeur' },
        { input: change(base(['Vendeur', 'Région'])), message: 'dans cet ordre' },
        {
          input: change({ ...base(['Région', 'Vendeur']), values: [{ field: 'Montant', agg: 'count' }] }),
          message: 'par Somme',
        },
      ],
    });
  });

  test('plusieurs valeurs', () => {
    const three = {
      ...base(),
      values: [SUM, { field: 'Montant', agg: 'average' as const }, { field: 'Montant', agg: 'max' as const }],
    };
    testExercise(moyenneEtMax, {
      accepts: [
        (s) => {
          change(three)(s);
          expect(v(s, 'H3')).toBe(110);
          expect(v(s, 'I3')).toBe(200);
          expect(v(s, 'H5')).toBe(100);
        },
      ],
      rejects: [
        { input: () => undefined, message: '3 champs en valeurs' },
        {
          input: change({ ...three, values: [three.values[0]!, three.values[2]!, three.values[1]!] }),
          message: 'par Moyenne',
        },
      ],
    });
  });

  test('% du total général', () => {
    testExercise(partDuTotal, {
      accepts: [
        (s) => {
          change({ ...base(), values: [{ ...SUM, show: 'percentOfTotal' }] })(s);
          expect(v(s, 'G3')).toBeCloseTo(550 / 1200, 12);
          expect(s.wb.getCellAt(s.sheet, 2, 6)!.format).toBe('percent2');
        },
      ],
      rejects: [{ input: () => undefined, message: '% du total général' }],
    });
  });

  test('classement par valeurs', () => {
    testExercise(classement, {
      accepts: [
        (s) => {
          change({ ...base(['Vendeur']), sort: [{ field: 'Vendeur', order: 'desc', by: 0 }] })(s);
          expect([2, 3, 4, 5, 6].map((r) => v(s, `F${r}`))).toEqual([
            'Alice',
            'David',
            'Chloé',
            'Bruno',
            'Emma',
          ]);
        },
      ],
      rejects: [
        { input: () => undefined, message: 'décroissant de Somme de Montant' },
        {
          input: change({ ...base(['Vendeur']), sort: [{ field: 'Vendeur', order: 'desc' }] }),
          message: 'décroissant',
        },
      ],
    });
  });

  test('filtre du rapport', () => {
    testExercise(filtreProduit, {
      accepts: [
        (s) => {
          change({ ...base(), filter: { field: 'Produit', items: ['Stylo'] } })(s);
          expect(v(s, 'G1')).toBe('Stylo');
          expect(v(s, 'G7')).toBe(430);
        },
      ],
      rejects: [
        { input: () => undefined, message: 'Produit en filtre' },
        { input: change({ ...base(), filter: { field: 'Produit' } }), message: 'exactement : Stylo' },
        {
          input: change({ ...base(), filter: { field: 'Produit', items: ['Stylo', 'Cahier'] } }),
          message: 'exactement',
        },
      ],
    });
  });

  test('éléments décochés', () => {
    testExercise(masquerEst, {
      accepts: [
        (s) => {
          change({ ...base(), hidden: [{ field: 'Région', items: ['est'] }] })(s);
          expect(v(s, 'G4')).toBe(940);
        },
      ],
      rejects: [
        { input: () => undefined, message: 'seuls ces éléments' },
        {
          input: change({ ...base(), hidden: [{ field: 'Région', items: ['Est', 'Sud'] }] }),
          message: 'seuls ces éléments',
        },
      ],
    });
  });

  test('source dans un tableau', () => {
    const create = (source: string) => (s: SheetStore) => {
      expect(s.createPivot({ source, dest: 'F1', fields: base() }).ok).toBe(true);
    };
    const add = (s: SheetStore) => {
      (
        [
          ['A14', 'Est'],
          ['B14', 'Chloé'],
          ['C14', 'Stylo'],
          ['D14', '60'],
        ] as const
      ).forEach(([a, x]) => {
        s.goTo(a);
        expect(s.commit(x).ok).toBe(true);
      });
    };
    testExercise(sourceTableau, {
      accepts: [
        (s) => {
          s.goTo('B3');
          create(s.pivotDialogSource())(s);
          add(s);
          s.goTo('G2');
          expect(s.refreshPivot().ok).toBe(true);
          expect(v(s, 'G2')).toBe(320);
        },
      ],
      rejects: [
        { input: () => undefined, message: 'A14' },
        { input: (s) => (create('Ventes')(s), add(s)), message: 'actualise' },
      ],
    });
  });

  test('QCM', () => {
    testExercise(sousTotal, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
    testExercise(moyenneTotale, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
    testExercise(totalFiltre, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
  });
});
