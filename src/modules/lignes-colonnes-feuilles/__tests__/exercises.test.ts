import { describe, expect, test } from 'vitest';
import { testExercise, type SheetStore } from '@sdk/testing';
import {
  colonneMasquee,
  elargir,
  feuilleRenommee,
  ligneSupprimee,
  nouvelArticle,
  ranger,
  sommeMasquee,
} from '../exercises';

const ok = (r: { ok: boolean }) => expect(r.ok).toBe(true);
const typeIn = (s: SheetStore, a: string, raw: string) => {
  s.goTo(a);
  ok(s.commit(raw));
};

describe('lignes, colonnes et feuilles', () => {
  test('nouvel article : insérer puis saisir', () => {
    testExercise(nouvelArticle, {
      accepts: [
        (s) => {
          s.goTo('5:5');
          ok(s.insertRows());
          typeIn(s, 'A5', 'Classeurs');
          typeIn(s, 'B5', '6');
        },
        // A cell of the row selected is enough
        (s) => {
          s.goTo('C5');
          ok(s.insertRows());
          typeIn(s, 'A5', 'Classeurs');
          typeIn(s, 'B5', '6');
        },
      ],
      rejects: [
        {
          // Inserted above the total: the new row is outside SUM(B2:B5)
          input: (s) => {
            s.goTo('6:6');
            ok(s.insertRows());
            typeIn(s, 'A6', 'Classeurs');
            typeIn(s, 'B6', '6');
          },
          message: 'La ligne 5 doit contenir',
        },
        {
          input: (s) => {
            s.goTo('5:5');
            ok(s.insertRows());
            typeIn(s, 'A5', 'Classeurs');
          },
        },
      ],
    });
  });

  test('the original cells cannot be typed over', () => {
    testExercise(nouvelArticle, {
      rejects: [
        {
          input: (s) => {
            s.goTo('A5');
            expect(s.commit('Classeurs').ok).toBe(false);
          },
        },
      ],
    });
  });

  test('ligne supprimée', () => {
    testExercise(ligneSupprimee, { accepts: [['b']], rejects: [{ input: ['a'] }, { input: ['c'] }] });
  });

  test('colonne masquée : masquer, pas supprimer', () => {
    testExercise(colonneMasquee, {
      accepts: [
        (s) => {
          s.goTo('C:C');
          ok(s.hideCols());
        },
        (s) => {
          s.setColumnWidth(2, 0);
        },
      ],
      rejects: [
        {
          input: (s) => {
            s.goTo('B:C');
            ok(s.hideCols());
          },
          message: 'Les colonnes masquées doivent être : C.',
        },
        { input: () => undefined },
      ],
    });
  });

  test('somme masquée', () => {
    testExercise(sommeMasquee, { accepts: [['a']], rejects: [{ input: ['b'] }] });
  });

  test('élargir', () => {
    testExercise(elargir, {
      accepts: [(s) => ok(s.setColumnWidth(0, 180)), (s) => ok(s.setColumnWidth(0, 400))],
      rejects: [{ input: (s) => ok(s.setColumnWidth(0, 150)), message: '180' }],
    });
  });

  test('ranger les onglets', () => {
    testExercise(ranger, {
      accepts: [
        (s) => {
          ok(s.renameSheet('Feuil1', 'Janvier'));
          ok(s.moveSheet('Bilan', 0));
        },
        (s) => {
          ok(s.moveSheet('Feuil1', 1));
          ok(s.renameSheet('Feuil1', 'Janvier'));
        },
      ],
      rejects: [
        { input: (s) => ok(s.renameSheet('Feuil1', 'Janvier')), message: 'Bilan, puis Janvier' },
        { input: (s) => ok(s.renameSheet('Feuil1', 'janvier ')) },
      ],
    });
  });

  test('the summary formula follows the renamed sheet', () => {
    testExercise(ranger, {
      accepts: [
        (s) => {
          ok(s.renameSheet('Feuil1', 'Janvier'));
          ok(s.moveSheet('Bilan', 0));
          expect(s.wb.getFormula('Bilan', 'A2', 'en')).toBe('=Janvier!B6');
          expect(s.wb.getValue('Bilan', 'A2')).toBe(34);
        },
      ],
    });
  });

  test('feuille renommée', () => {
    testExercise(feuilleRenommee, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
  });
});
