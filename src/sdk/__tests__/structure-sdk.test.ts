/** SDK support for rows, columns and sheets: checks, solution actions, drafts. */
import { describe, expect, test } from 'vitest';
import type { ManipulationExercise } from '../exercises/types';
import { validateManipulation } from '../exercises';
import { applySolution } from '../exercises/solution';
import { createSheetStore, restoreStore, serializeStore, type SheetSpec } from '../sheet';
import { testExercise } from '../testing';
import { validateModuleDefinition } from '../validateModule';

const SHEET: SheetSpec = {
  name: 'Feuil1',
  rows: 10,
  cols: 5,
  cells: { A1: { v: 'Produit', bold: true }, A2: 'Stylo', A3: 'Cahier', B2: 2, B3: 3, B4: '=SUM(B2:B3)' },
  extraSheets: [{ name: 'Feuil2', rows: 10, cols: 5, cells: { A1: '=Feuil1!B4' } }],
  locked: ['A1:B3'],
};
const features = { insertDelete: true, sheets: true };

const hideC: ManipulationExercise = {
  type: 'manipulation',
  id: 'masquer-c',
  title: 'Masquer',
  instructions: 'Masque la colonne C.',
  sheet: SHEET,
  features,
  checks: [
    { kind: 'hidden', cols: ['C'] },
    { kind: 'usedAction', action: 'hide' },
  ],
  hints: ['Clic droit sur l’en-tête C.'],
  solution: { explanation: 'Masquer.', apply: [{ structure: 'hideCols', range: 'C:C' }] },
};

const rename: ManipulationExercise = {
  type: 'manipulation',
  id: 'renommer',
  title: 'Renommer',
  instructions: 'Renomme Feuil1 en Janvier et place-la après Feuil2.',
  sheet: SHEET,
  features,
  checks: [{ kind: 'sheets', names: ['Feuil2', 'Janvier'] }],
  hints: ['Double-clique sur l’onglet.'],
  solution: {
    explanation: 'Renommer puis déplacer.',
    apply: [
      { renameSheet: 'Feuil1', to: 'Janvier' },
      { moveSheet: 'Janvier', index: 1 },
    ],
  },
};

describe('checks', () => {
  test('hidden: exactly the columns asked for', () => {
    testExercise(hideC, {
      accepts: [
        (s) => {
          s.goTo('C:C');
          s.hideCols();
        },
      ],
      rejects: [
        {
          input: (s) => {
            s.goTo('B:C');
            s.hideCols();
          },
          message: 'Les colonnes masquées doivent être : C.',
        },
      ],
    });
  });

  test('sheets: names in tab order', () => {
    testExercise(rename, {
      rejects: [{ input: (s) => void s.renameSheet('Feuil1', 'Janvier'), message: /Feuil2, Janvier/ }],
    });
  });

  test('the official solution passes and a formula of the other sheet follows the rename', () => {
    const store = createSheetStore(SHEET, { language: 'en', features });
    applySolution(store, rename.solution.apply);
    expect(validateManipulation(rename, store).ok).toBe(true);
    expect(store.wb.getFormula('Feuil2', 'A1', 'en')).toBe('=Janvier!B4');
  });

  test('solution actions need the feature', () => {
    const errors = validateModuleDefinition(
      { steps: [{ kind: 'exercise', id: 'masquer-c', exercise: { ...hideC, features: {} } }] },
      'x',
    );
    expect(errors.join('\n')).toMatch(/insertDelete/);
  });
});

describe('drafts keep the layout and the sheet names', () => {
  test('round trip', () => {
    const a = createSheetStore(SHEET, { language: 'fr', features });
    a.goTo('3:3');
    a.insertRows();
    a.goTo('D:D');
    a.hideCols();
    a.setColumnWidth(0, 180);
    a.renameSheet('Feuil1', 'Janvier');
    a.moveSheet('Janvier', 1);
    const json = JSON.parse(JSON.stringify(serializeStore(a)));

    const b = createSheetStore(SHEET, { language: 'fr', features });
    expect(restoreStore(b, json)).toBe(true);
    expect(b.wb.sheetNames()).toEqual(['Feuil2', 'Janvier']);
    b.setSheet('Janvier');
    expect(b.wb.getFormula('Janvier', 'B5', 'en')).toBe('=SUM(B2:B4)');
    expect(b.hiddenCols()).toEqual([3]);
    expect(b.columnWidth(0)).toBe(180);
    // The protection followed the insertion: row 3 is free, row 4 (Cahier) protected
    b.goTo('A3');
    expect(b.commit('Règle').ok).toBe(true);
    b.goTo('A4');
    expect(b.commit('x').ok).toBe(false);
    expect(b.wb.getFormula('Feuil2', 'A1', 'en')).toBe('=Janvier!B5');
  });

  test('old drafts without layout still restore', () => {
    const a = createSheetStore(SHEET, { language: 'fr', features });
    const json = { version: 1, sheets: { Feuil1: { C1: { v: 5 } }, Feuil2: {} } };
    expect(restoreStore(a, json)).toBe(true);
    expect(a.wb.getValue('Feuil1', 'C1')).toBe(5);
  });

  test('invalid data changes nothing', () => {
    const a = createSheetStore(SHEET, { language: 'fr', features });
    expect(restoreStore(a, { version: 1, sheets: { Janvier: { A1: { f: '=SUM(' } } } })).toBe(false);
    expect(a.wb.sheetNames()).toEqual(['Feuil1', 'Feuil2']);
  });
});
