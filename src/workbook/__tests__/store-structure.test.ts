/**
 * WorkbookStore: rows and columns (insert, delete, hide, width) and sheet tabs (rename, move).
 */
import { describe, expect, test } from 'vitest';
import { WorkbookStore } from '../store';
import { formatAddress, formatArea, parseAddress, parseArea } from '../../engine/address';
import { DISABLED_MESSAGE } from '../features';

const p = (a: string) => parseAddress(a)!;

function make(opts: Partial<ConstructorParameters<typeof WorkbookStore>[0]> = {}): WorkbookStore {
  const s = new WorkbookStore({
    rows: 12,
    cols: 6,
    language: 'fr',
    features: { insertDelete: true, sheets: true, filter: true, formats: true },
    ...opts,
  });
  // Written in the workbook directly: the protected cells of some tests are filled too
  ['Produit', 'Stylo', 'Cahier', 'Règle', 'Gomme'].forEach((x, i) => s.wb.setValue(s.sheet, `A${i + 1}`, x));
  [10, 20, 30, 40].forEach((x, i) => s.wb.setValue(s.sheet, `B${i + 2}`, x));
  type(s, 'B6', '=SOMME(B2:B5)');
  s.selectCell(p('A1'));
  return s;
}

function type(s: WorkbookStore, a: string, raw: string): void {
  s.selectCell(p(a));
  const r = s.commit(raw);
  if (!r.ok) throw new Error(r.message);
}

const v = (s: WorkbookStore, a: string) => s.wb.getValue(s.sheet, a);
const f = (s: WorkbookStore, a: string) => s.wb.getFormula(s.sheet, a, 'fr');

describe('insert and delete rows and columns', () => {
  test('inserts as many rows as selected, above the selection', () => {
    const s = make();
    s.selectArea(parseArea('C4:D5')!);
    expect(s.insertRows()).toEqual({ ok: true });
    expect(v(s, 'A6')).toBe('Règle');
    expect(f(s, 'B8')).toBe('=SOMME(B2:B7)');
    expect(s.usedActions()).toContain('insertDelete');
  });

  test('the whole operation is one undo step', () => {
    const s = make();
    s.goTo('3:3');
    s.insertRows();
    expect(s.undo()).toBe(true);
    expect(v(s, 'A3')).toBe('Cahier');
    expect(f(s, 'B6')).toBe('=SOMME(B2:B5)');
    expect(s.redo()).toBe(true);
    expect(v(s, 'A4')).toBe('Cahier');
  });

  test('deletes the selected rows; a reference to them becomes #REF!', () => {
    const s = make();
    type(s, 'D1', '=B5');
    s.goTo('5:5');
    expect(s.deleteRows()).toEqual({ ok: true });
    expect(f(s, 'D1')).toBe('=#REF!');
    expect(f(s, 'B5')).toBe('=SOMME(B2:B4)');
  });

  test('inserts and deletes columns', () => {
    const s = make();
    s.goTo('B:B');
    s.insertCols();
    expect(v(s, 'C2')).toBe(10);
    expect(f(s, 'C6')).toBe('=SOMME(C2:C5)');
    s.goTo('A:A');
    s.deleteCols();
    expect(v(s, 'A1')).toEqual({ kind: 'empty' });
    expect(f(s, 'B6')).toBe('=SOMME(B2:B5)');
  });

  test('disabled unless the exercise enables it', () => {
    const s = make({ features: {} });
    expect(s.insertRows()).toEqual({ ok: false, message: DISABLED_MESSAGE });
    expect(s.hideCols()).toEqual({ ok: false, message: DISABLED_MESSAGE });
    expect(s.setColumnWidth(0, 200)).toEqual({ ok: false, message: DISABLED_MESSAGE });
  });

  test('refused while a filter is on', () => {
    const s = make();
    s.selectCell(p('A1'));
    s.toggleFilter();
    const r = s.insertRows();
    expect(r.ok).toBe(false);
  });

  test('refused when a filled cell would leave the grid of the exercise', () => {
    const s = make();
    type(s, 'A12', 'fin');
    s.goTo('2:2');
    const r = s.insertRows();
    expect(r.ok).toBe(false);
    expect(v(s, 'A2')).toBe('Stylo');
  });

  test('protected cells follow; inserted rows are not protected; deleting them is refused', () => {
    const s = make({ locked: [parseArea('A1:B5')!] });
    s.goTo('3:3');
    expect(s.insertRows()).toEqual({ ok: true });
    s.selectCell(p('A3'));
    expect(s.commit('Clé USB')).toEqual({ ok: true });
    s.selectCell(p('A4'));
    expect(s.commit('x').ok).toBe(false);
    s.selectCell(p('A6'));
    expect(s.commit('x').ok).toBe(false);
    s.goTo('2:2');
    expect(s.deleteRows().ok).toBe(false);
  });

  test('bold text follows its cell and is copied to an inserted row', () => {
    const decorations = new Map([['0,0', { bold: true, note: 'en-tête' }]]);
    const s = make({ decorations });
    s.goTo('1:1');
    s.insertRows();
    expect(s.decoration(p('A2'))).toEqual({ bold: true, note: 'en-tête' });
    // Inserted above row 1: the formats come from the row below (the note does not)
    expect(s.decoration(p('A1'))).toEqual({ bold: true });
    s.goTo('3:3');
    s.insertRows();
    expect(s.decoration(p('A3'))).toEqual({ bold: true });
  });
});

describe('hide and unhide', () => {
  test('hides and shows columns; navigation skips them', () => {
    const s = make();
    s.goTo('C:C');
    expect(s.hideCols()).toEqual({ ok: true });
    expect(s.hiddenCols()).toEqual([2]);
    s.selectCell(p('B2'));
    s.move(0, 1);
    expect(formatAddress(s.selection.active)).toBe('D2');
    s.move(0, -1);
    expect(formatAddress(s.selection.active)).toBe('B2');
    s.goTo('B:D');
    expect(s.unhideCols()).toEqual({ ok: true });
    expect(s.hiddenCols()).toEqual([]);
  });

  test('hides rows by hand; arrows skip them; SUM still counts them', () => {
    const s = make();
    s.goTo('3:4');
    s.hideRows();
    expect(s.hiddenRows()).toEqual([2, 3]);
    expect(s.isRowVisible(3)).toBe(false);
    s.selectCell(p('B2'));
    s.move(1, 0);
    expect(formatAddress(s.selection.active)).toBe('B5');
    expect(v(s, 'B6')).toBe(100);
  });

  test('showing what is not hidden does nothing and adds no undo step', () => {
    const s = make();
    s.goTo('2:3');
    expect(s.unhideRows()).toEqual({ ok: true });
    s.undo(); // undoes the last real change: the SUM typed in B6
    expect(f(s, 'B6')).toBeUndefined();
  });

  test('hiding every column is refused', () => {
    const s = make();
    s.goTo('A:F');
    expect(s.hideCols().ok).toBe(false);
  });

  test('operations on several cells with hidden ones are refused', () => {
    const s = make();
    s.goTo('3:3');
    s.hideRows();
    s.selectArea(parseArea('B2:B4')!);
    expect(s.clearSelection().ok).toBe(false);
    expect(s.copy().ok).toBe(false);
    expect(s.setFormat('percent0').ok).toBe(false);
    expect(v(s, 'B2')).toBe(10);
  });

  test('undo shows the column again', () => {
    const s = make();
    s.goTo('B:B');
    s.hideCols();
    s.undo();
    expect(s.isColHidden(1)).toBe(false);
  });
});

describe('column width', () => {
  test('dragging a border sets the width of that column', () => {
    const s = make();
    expect(s.columnWidth(0)).toBe(110);
    expect(s.setColumnWidth(0, 180)).toEqual({ ok: true });
    expect(s.columnWidth(0)).toBe(180);
    expect(s.usedActions()).toContain('columnWidth');
    s.undo();
    expect(s.columnWidth(0)).toBe(110);
  });

  test('every selected whole column takes the width', () => {
    const s = make();
    s.goTo('A:C');
    s.setColumnWidth(1, 150);
    expect([0, 1, 2, 3].map((c) => s.columnWidth(c))).toEqual([150, 150, 150, 110]);
  });

  test('a width of 0 hides the column', () => {
    const s = make();
    s.setColumnWidth(2, 0);
    expect(s.isColHidden(2)).toBe(true);
  });

  test('an inserted column takes the width of the column on its left', () => {
    const s = make();
    s.setColumnWidth(0, 160);
    s.goTo('B:B');
    s.insertCols();
    expect(s.columnWidth(1)).toBe(160);
  });
});

describe('sheet tabs', () => {
  test('renames a sheet; formulas follow', () => {
    const s = make({ sheets: ['Feuil1', 'Feuil2'] });
    s.setSheet('Feuil2');
    type(s, 'A1', '=Feuil1!B6');
    expect(s.renameSheet('Feuil1', 'Janvier')).toEqual({ ok: true });
    expect(s.wb.sheetNames()).toEqual(['Janvier', 'Feuil2']);
    expect(f(s, 'A1')).toBe('=Janvier!B6');
    expect(s.usedActions()).toContain('sheet');
  });

  test("Excel's rules for sheet names", () => {
    const s = make({ sheets: ['Feuil1', 'Feuil2'] });
    const bad = [
      '',
      'a'.repeat(32),
      'Jan/Fév',
      'a:b',
      'x?',
      'y*',
      '[z]',
      'a\\b',
      "'Jan",
      "Jan'",
      'feuil2',
      'Historique',
    ];
    for (const n of bad) expect(s.renameSheet('Feuil1', n).ok, n).toBe(false);
    expect(s.renameSheet('Feuil1', 'FEUIL1')).toEqual({ ok: true });
    expect(s.renameSheet('FEUIL1', 'Mon budget 2026')).toEqual({ ok: true });
  });

  test('renaming keeps what belongs to the sheet: protection, selection', () => {
    const s = make({ locked: [parseArea('A1:A5')!] });
    s.selectCell(p('B3'));
    s.renameSheet('Feuil1', 'Janvier');
    expect(s.sheet).toBe('Janvier');
    expect(formatArea(s.area())).toBe('B3');
    s.selectCell(p('A2'));
    expect(s.commit('x').ok).toBe(false);
  });

  test('sheet operations clear the undo history', () => {
    const s = make({ sheets: ['Feuil1', 'Feuil2'] });
    expect(s.canUndo()).toBe(true);
    s.moveSheet('Feuil2', 0);
    expect(s.wb.sheetNames()).toEqual(['Feuil2', 'Feuil1']);
    expect(s.canUndo()).toBe(false);
  });

  test('disabled unless the exercise enables sheets', () => {
    const s = make({ features: {} });
    expect(s.renameSheet('Feuil1', 'Janvier')).toEqual({ ok: false, message: DISABLED_MESSAGE });
  });
});

describe('name box', () => {
  test('selects whole rows and columns of the grid', () => {
    const s = make();
    expect(s.goTo('3:4')).toEqual({ ok: true });
    expect(formatArea(s.area())).toBe('A3:F4');
    expect(s.goTo('B:C')).toEqual({ ok: true });
    expect(formatArea(s.area())).toBe('B1:C12');
    expect(s.goTo('13:13').ok).toBe(false);
  });
});

describe('automatic extension of ranges (not simulated)', () => {
  test('a number typed just below a range of 3+ cells gets a note; the formula is unchanged', () => {
    const s = make();
    type(s, 'D1', '=SOMME(B2:B4)');
    s.selectCell(p('B5'));
    s.clearSelection();
    s.selectCell(p('B5'));
    const r = s.commit('50');
    expect(r.ok && r.note).toMatch(/D1.*B2:B4.*B5/);
    expect(f(s, 'D1')).toBe('=SOMME(B2:B4)');
  });

  test('no note for text, for a filled cell, or away from the end', () => {
    const s = make();
    type(s, 'D1', '=SOMME(B2:B4)');
    s.selectCell(p('B5'));
    expect(s.commit('60')).toEqual({ ok: true }); // B5 was not empty
    s.selectCell(p('B7'));
    expect(s.commit('5')).toEqual({ ok: true });
    s.selectCell(p('C5'));
    expect(s.commit('5')).toEqual({ ok: true });
  });
});

describe('filters and rows hidden by hand', () => {
  test('hiding rows of a filtered table is refused', () => {
    const s = make();
    s.selectCell(p('A1'));
    s.toggleFilter();
    s.goTo('3:3');
    expect(s.hideRows().ok).toBe(false);
    expect(s.unhideRows().ok).toBe(false);
  });

  test('filtering a table with rows hidden by hand is refused', () => {
    const s = make();
    s.goTo('3:3');
    s.hideRows();
    s.selectCell(p('A1'));
    expect(s.toggleFilter().ok).toBe(false);
  });

  test('renaming an unknown sheet says so', () => {
    const s = make();
    expect(s.renameSheet('Nope', 'X')).toEqual({ ok: false, message: 'Cette feuille n’existe pas.' });
  });
});
