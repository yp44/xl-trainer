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

describe('drafts: sheets matched by their origin', () => {
  const two: SheetSpec = {
    name: 'Feuil1',
    rows: 6,
    cols: 4,
    cells: { A1: { v: 'Titre', bold: true }, B1: 5 },
    extraSheets: [{ name: 'Feuil2', rows: 6, cols: 4, cells: { A1: '=Feuil1!B1' } }],
    locked: ['A1:B1'],
    names: { Taux: 'Feuil1!$B$1' },
  };
  const fresh = (language: 'fr' | 'en' = 'fr', spec = two) => createSheetStore(spec, { language, features });

  test('swapped renames and a moved sheet keep protection, bold and names on the right sheet', () => {
    const a = fresh();
    a.renameSheet('Feuil1', 'Alpha');
    a.renameSheet('Feuil2', 'Beta');
    a.moveSheet('Beta', 0);
    const b = fresh();
    expect(restoreStore(b, JSON.parse(JSON.stringify(serializeStore(a))))).toBe(true);
    expect(b.wb.sheetNames()).toEqual(['Beta', 'Alpha']);
    expect(b.wb.getName('Taux')!.sheet).toBe('Alpha');
    expect(b.wb.getFormula('Beta', 'A1', 'en')).toBe('=Alpha!B1');
    b.setSheet('Alpha');
    expect(b.decoration({ row: 0, col: 0 })).toEqual({ bold: true });
    b.goTo('B1');
    expect(b.commit('7').ok).toBe(false);
    b.setSheet('Beta');
    b.goTo('B1');
    expect(b.commit('7').ok).toBe(true);
  });

  test('names moved by an insertion are kept', () => {
    const a = fresh();
    a.goTo('1:1');
    a.insertRows();
    expect(a.wb.getName('Taux')!.area.top).toBe(1);
    const b = fresh();
    restoreStore(b, JSON.parse(JSON.stringify(serializeStore(a))));
    expect(b.wb.getName('Taux')!.area.top).toBe(1);
  });

  test('numeric sheet names keep their tab order', () => {
    const a = fresh();
    a.renameSheet('Feuil1', '2024');
    a.renameSheet('Feuil2', '2023');
    const b = fresh();
    restoreStore(b, JSON.parse(JSON.stringify(serializeStore(a))));
    expect(b.wb.sheetNames()).toEqual(['2024', '2023']);
  });

  test('a French draft restored with English functions keeps its layout', () => {
    const spec = { ...two, name: undefined, extraSheets: [] } as SheetSpec;
    const a = createSheetStore(spec, { language: 'fr', features });
    a.goTo('C:C');
    a.hideCols();
    const b = createSheetStore(spec, { language: 'en', features });
    restoreStore(b, JSON.parse(JSON.stringify(serializeStore(a))));
    expect(b.wb.sheetNames()).toEqual(['Sheet1']);
    expect(b.hiddenCols()).toEqual([2]);
  });

  test('a sheet the student added and moved first is restored by name', () => {
    const a = fresh();
    a.addSheet();
    a.moveSheet('Feuil3', 0);
    a.renameSheet('Feuil1', 'Janvier');
    const b = fresh();
    restoreStore(b, JSON.parse(JSON.stringify(serializeStore(a))));
    expect(b.wb.sheetNames()).toEqual(['Feuil3', 'Janvier', 'Feuil2']);
  });

  test('hiding and widths notify the draft listeners', () => {
    const a = fresh();
    let n = 0;
    a.subscribeContent(() => n++);
    a.goTo('C:C');
    a.hideCols();
    a.setColumnWidth(0, 150);
    expect(n).toBeGreaterThanOrEqual(2);
  });
});

describe('solution actions', () => {
  test('an invalid range in a structure action is an error, not a silent command', () => {
    const store = createSheetStore(SHEET, { language: 'fr', features });
    expect(() => applySolution(store, [{ structure: 'insertRows', range: '99:99' }])).toThrow();
  });
});

describe('module validation of the new actions and checks', () => {
  const errorsOf = (ex: ManipulationExercise) =>
    validateModuleDefinition({ steps: [{ kind: 'exercise', id: ex.id, exercise: ex }] }, 'x').join('\n');

  test('ranges, letters and the sheet name are checked', () => {
    expect(
      errorsOf({ ...hideC, solution: { explanation: '.', apply: [{ structure: 'hideCols', range: 'C3' }] } }),
    ).toMatch(/plage de lignes ou de colonnes invalide/);
    expect(errorsOf({ ...hideC, checks: [{ kind: 'hidden', cols: ['c'] }] })).toMatch(/colonne invalide/);
    expect(errorsOf({ ...rename, sheet: { ...SHEET, name: undefined } as SheetSpec })).toMatch(/sheet\.name/);
    expect(errorsOf(hideC)).not.toMatch(/invalide|sheet\.name|features/);
    expect(errorsOf(rename)).not.toMatch(/invalide|sheet\.name|features/);
  });
});

describe('columnWidths of the spec', () => {
  test('give the starting widths, on every sheet', () => {
    const s = createSheetStore(
      {
        ...SHEET,
        columnWidths: { A: 180 },
        extraSheets: [{ name: 'Feuil2', rows: 4, cols: 4, cells: {}, columnWidths: { B: 90 } }],
      },
      { language: 'fr' },
    );
    expect(s.columnWidth(0)).toBe(180);
    expect(s.columnWidth(1)).toBe(110);
    expect(s.columnWidth(1, 'Feuil2')).toBe(90);
    expect(s.canUndo()).toBe(false);
  });
});
