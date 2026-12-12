import { describe, expect, test } from 'vitest';
import { area, testExercise, type SheetStore } from '@sdk/testing';
import { celluleVide, ligneEnRetard, notesRouges, priorite, quelleReference, rupture } from '../exercises';

type Kind = 'greaterThan' | 'lessThan' | 'between' | 'equal' | 'textContains' | 'formula';
type Style = 'rougeClair' | 'jaune' | 'vert' | 'remplissageRouge' | 'texteRouge';
const rule =
  (range: string, kind: Kind, values: string[], style: Style = 'rougeClair', active?: string) =>
  (s: SheetStore) => {
    if (active) s.selectArea(area(range), { row: area(active).top, col: area(active).left });
    else s.goTo(range);
    expect(s.addConditionalRule({ kind, values, style }).ok).toBe(true);
  };

describe('mise en forme conditionnelle', () => {
  test('notes sous la moyenne', () => {
    testExercise(notesRouges, {
      accepts: [
        rule('B2:B9', 'lessThan', ['10']),
        rule('B2:B9', 'formula', ['=B2<10']),
        // Written for the active cell B9 (range selected from the bottom)
        rule('B2:B9', 'formula', ['=B9<10'], 'rougeClair', 'B9'),
      ],
      rejects: [
        { input: () => undefined },
        // 10 is not under 10
        { input: rule('B2:B9', 'formula', ['=B2<=10']), message: 'B4' },
        // Right today (no mark between 9 and 10), wrong when one is 9,5
        { input: rule('B2:B9', 'lessThan', ['9.1']), message: 'quand les notes changent' },
        // A range down to the empty rows: B10:B11 count as 0 and turn red
        { input: rule('B2:B11', 'lessThan', ['10']), message: 'déborde' },
        // Only the marks that are under 10 today, by hand
        { input: rule('B3', 'lessThan', ['10']) },
        { input: rule('B2:B9', 'lessThan', ['10'], 'texteRouge'), message: 'mise en forme demandée' },
        // Written for B2 while the active cell was B9: the rule reads 7 rows up
        { input: rule('B2:B9', 'formula', ['=B2<10'], 'rougeClair', 'B9') },
      ],
    });
  });

  test('cellule vide', () => {
    testExercise(celluleVide, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
  });

  test('rupture : texte qui contient, sans tenir compte des majuscules', () => {
    testExercise(rupture, {
      accepts: [
        rule('B2:B7', 'textContains', ['rupture'], 'jaune'),
        rule('B2:B7', 'textContains', ['RUPT'], 'jaune'),
        rule('B2:B7', 'formula', ['=COUNTIF(B2,"*rupture*")>0'], 'jaune'),
      ],
      rejects: [
        { input: rule('B2:B7', 'equal', ['Rupture'], 'jaune') },
        { input: rule('B2:B7', 'textContains', ['partielle'], 'jaune') },
        // The two cells that say « rupture » today, one by one
        {
          input: (s) => {
            rule('B3', 'textContains', ['r'], 'jaune')(s);
            rule('B5', 'textContains', ['r'], 'jaune')(s);
          },
          message: 'quand les états changent',
        },
      ],
    });
  });

  test('toute la ligne : le $ devant la colonne', () => {
    testExercise(ligneEnRetard, {
      accepts: [
        rule('A2:C8', 'formula', ['=$C2="En retard"']),
        rule('A2:C8', 'formula', ['=$C2="en retard"']),
        rule('A2:C8', 'formula', ['=AND($C2="En retard",TRUE)']),
        // Active cell C8: the formula is written for row 8
        rule('A2:C8', 'formula', ['=$C8="En retard"'], 'rougeClair', 'C8'),
      ],
      rejects: [
        { input: rule('A2:C8', 'formula', ['=C2="En retard"']) },
        { input: rule('A2:C8', 'formula', ['=$C$2="En retard"']) },
        { input: rule('C2:C8', 'equal', ['En retard']) },
        { input: rule('A2:C8', 'formula', ['=$C2="En retard"'], 'rougeClair', 'C8') },
      ],
    });
  });

  test('quelle référence', () => {
    testExercise(quelleReference, {
      accepts: [['a']],
      rejects: [{ input: ['b'] }, { input: ['c'] }, { input: ['d'] }],
    });
  });

  test('priorité : monter la règle « > 15 »', () => {
    testExercise(priorite, {
      accepts: [
        (s) => expect(s.moveConditionalRule(1, -1).ok).toBe(true),
        (s) => expect(s.moveConditionalRule(0, 1).ok).toBe(true),
      ],
      rejects: [
        { input: () => undefined, message: 'vertes' },
        // Deleting the yellow rule loses the 10–15 marks
        { input: (s) => expect(s.deleteConditionalRule(0).ok).toBe(true) },
        // Adding a third rule on top: the right colours, but not what was asked
        { input: rule('B2:B9', 'greaterThan', ['15'], 'vert'), message: 'Garde les deux règles' },
        // Deleting the « > 15 » rule and making it again: it lands on top, but it is not a reorder
        {
          input: (s) => {
            expect(s.deleteConditionalRule(1).ok).toBe(true);
            rule('B2:B9', 'greaterThan', ['15'], 'vert')(s);
          },
          message: 'Garde les deux règles',
        },
      ],
    });
  });
});
