import { describe, expect, test } from 'vitest';
import { testExercise, type SheetStore } from '@sdk/testing';
import { apostrophes, bilanTrimestre, nommerTaux, nomSupprime, prixTTC, recopieNom } from '../exercises';

const ok = (r: { ok: boolean }) => expect(r.ok).toBe(true);
const typeIn = (s: SheetStore, a: string, raw: string) => {
  s.goTo(a);
  ok(s.commit(raw));
};
const fill = (s: SheetStore, cells: Record<string, string>) => {
  for (const [a, raw] of Object.entries(cells)) typeIn(s, a, raw);
};

describe('feuilles et noms', () => {
  test('bilan du trimestre : lire chaque feuille', () => {
    testExercise(bilanTrimestre, {
      task: 0,
      accepts: [
        (s) => fill(s, { B2: '=Janvier!B5', B3: '=Février!B5', B4: '=Mars!B5' }),
        // A month sheet renamed afterwards: the formulas follow it and stay right
        (s) => {
          fill(s, { B2: '=Janvier!B5', B3: '=Février!B5', B4: '=Mars!B5' });
          ok(s.renameSheet('Janvier', 'Jan'));
          ok(s.renameSheet('Bilan', 'Synthèse'));
        },
        // Equivalent formulas: the month's own sum, quotes that are not needed
        (s) => fill(s, { B2: '=SUM(Janvier!B2:B4)', B3: "='Février'!B5", B4: '=mars!b5' }),
      ],
      rejects: [
        { input: (s) => fill(s, { B2: '245', B3: '255', B4: '250' }) },
        // The same month three times
        { input: (s) => fill(s, { B2: '=Janvier!B5', B3: '=Janvier!B5', B4: '=Janvier!B5' }) },
        // Right by chance (45 + 60 + 50 + 95 = 250): caught when a February sale changes
        {
          input: (s) =>
            fill(s, {
              B2: '=Janvier!B5',
              B3: '=Février!B5',
              B4: '=Janvier!B4+Février!B4+Mars!B4+Février!B3',
            }),
          message: 'février',
        },
        // A wrong cell of the month sheet
        { input: (s) => fill(s, { B2: '=Janvier!B5', B3: '=Février!B5', B4: '=Mars!B4' }) },
      ],
    });
  });

  test('bilan du trimestre : le total et la réponse', () => {
    testExercise(bilanTrimestre, {
      task: 1,
      accepts: ['=SUM(B2:B4)', '=B2+B3+B4', '=Janvier!B5+Février!B5+Mars!B5'],
      rejects: [{ input: '750' }, { input: '=SUM(B2:B3)' }],
    });
    testExercise(bilanTrimestre, { task: 2, accepts: ['750'], rejects: [{ input: '245' }] });
  });

  test('apostrophes', () => {
    testExercise(apostrophes, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
  });

  test('nommer le taux par la zone Nom', () => {
    testExercise(nommerTaux, {
      accepts: [
        (s) => {
          s.goTo('B1');
          ok(s.nameBoxEnter('TauxTVA'));
        },
        (s) => ok(s.defineName('TauxTVA', '=Prix!$B$1')),
      ],
      rejects: [
        {
          input: (s) => {
            s.goTo('B4');
            ok(s.nameBoxEnter('TauxTVA'));
          },
          message: 'Le nom TauxTVA doit désigner',
        },
        {
          input: (s) => {
            s.goTo('B1');
            ok(s.nameBoxEnter('Taux'));
          },
        },
      ],
    });
  });

  test('prix TTC avec le nom', () => {
    const copy = (raw: string) => (s: SheetStore) => {
      typeIn(s, 'C4', raw);
      s.goTo('C4:C7');
      ok(s.fillDown());
    };
    testExercise(prixTTC, {
      accepts: [copy('=B4*(1+TauxTVA)'), copy('=B4+B4*TauxTVA'), copy('=B4*(1+tauxtva)')],
      rejects: [
        { input: copy('=B4*(1+$B$1)'), message: 'TauxTVA' },
        { input: copy('=B4*1.2') },
        { input: copy('=B4*(1+B1)') },
      ],
    });
  });

  test('nom supprimé', () => {
    testExercise(nomSupprime, {
      accepts: [['a']],
      rejects: [{ input: ['b'] }, { input: ['c'] }, { input: ['d'] }],
    });
  });

  test('recopie d’un nom', () => {
    testExercise(recopieNom, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
  });
});
