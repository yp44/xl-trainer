/**
 * WorkbookStore: the spreadsheet state behind the simulator (selection, editing, clipboard,
 * fill handle, undo/redo, sort, filter, formats, feature flags). Pure TypeScript, no DOM.
 */
import { beforeEach, describe, expect, test } from 'vitest';
import { WorkbookStore, type StoreEvent } from '../store';
import { formatAddress, formatArea, parseAddress, parseArea, type Area } from '../../engine/address';
import { ExcelError } from '../../engine/values';

const TODAY = 46096; // 15/03/2026
const p = (a: string) => parseAddress(a)!;
const area = (a: string): Area => parseArea(a)!;

function make(opts: Partial<ConstructorParameters<typeof WorkbookStore>[0]> = {}): WorkbookStore {
  return new WorkbookStore({ rows: 20, cols: 8, language: 'en', today: TODAY, ...opts });
}

/** Types raw text into a cell, like a student. */
function type(s: WorkbookStore, a: string, raw: string): void {
  s.selectCell(p(a));
  const r = s.commit(raw);
  if (!r.ok) throw new Error(r.message);
}

const v = (s: WorkbookStore, a: string) => s.wb.getValue(s.sheet, a);
const f = (s: WorkbookStore, a: string) => s.wb.getFormula(s.sheet, a, 'en');
const range = (s: WorkbookStore) => formatArea(s.area());
const active = (s: WorkbookStore) => formatAddress(s.selection.active);

describe('selection', () => {
  let s: WorkbookStore;
  beforeEach(() => {
    s = make();
  });
  test('starts on A1', () => {
    expect(range(s)).toBe('A1');
    expect(s.rangeText()).toBe('A1');
  });
  test('arrows move the active cell and stop at the edges', () => {
    s.move(1, 0);
    s.move(0, 1);
    expect(range(s)).toBe('B2');
    s.move(-5, -5);
    expect(range(s)).toBe('A1');
    s.selectCell(p('H20'));
    s.move(1, 1);
    expect(range(s)).toBe('H20');
  });
  test('Shift extends from the anchor', () => {
    s.selectCell(p('B2'));
    s.move(1, 0, { extend: true });
    s.move(0, 1, { extend: true });
    expect(range(s)).toBe('B2:C3');
    expect(s.rangeText()).toBe('B2:C3');
    s.move(-2, 0, { extend: true });
    expect(range(s)).toBe('B1:C2');
  });
  test('click with Shift extends', () => {
    s.selectCell(p('B2'));
    s.selectCell(p('D5'), true);
    expect(range(s)).toBe('B2:D5');
    expect(active(s)).toBe('B2');
  });
  test('Ctrl+arrow jumps to the edge of the data', () => {
    for (const a of ['A1', 'A2', 'A3', 'A6', 'A7']) type(s, a, '1');
    s.selectCell(p('A1'));
    s.move(1, 0, { jump: true });
    expect(range(s)).toBe('A3'); // end of the block
    s.move(1, 0, { jump: true });
    expect(range(s)).toBe('A6'); // next block
    s.move(1, 0, { jump: true });
    expect(range(s)).toBe('A7');
    s.move(1, 0, { jump: true });
    expect(range(s)).toBe('A20'); // no more data: edge of the sheet
    s.move(-1, 0, { jump: true, extend: true });
    expect(range(s)).toBe('A7:A20');
  });
  test('Home, Ctrl+Home, Ctrl+End', () => {
    type(s, 'C4', 'x');
    type(s, 'E2', 'y');
    s.selectCell(p('D3'));
    s.home();
    expect(range(s)).toBe('A3');
    s.ctrlEnd();
    expect(range(s)).toBe('E4');
    s.ctrlHome();
    expect(range(s)).toBe('A1');
  });
  test('Page down and up', () => {
    s.page(1, 10);
    expect(range(s)).toBe('A11');
    s.page(1, 10);
    expect(range(s)).toBe('A20');
    s.page(-1, 10);
    expect(range(s)).toBe('A10');
  });
  test('whole row and column', () => {
    s.selectCell(p('C3'));
    s.selectEntireColumn();
    expect(range(s)).toBe('C1:C20');
    s.selectCell(p('C3'));
    s.selectEntireRow();
    expect(range(s)).toBe('A3:H3');
  });
  test('Ctrl+A selects the current region, then the whole sheet', () => {
    type(s, 'B2', '1');
    type(s, 'C2', '2');
    type(s, 'B3', '3');
    s.selectCell(p('B2'));
    s.selectAll();
    expect(range(s)).toBe('B2:C3');
    s.selectAll();
    expect(range(s)).toBe('A1:H20');
    s.selectCell(p('F10'));
    s.selectAll();
    expect(range(s)).toBe('A1:H20');
  });
  test('Enter and Tab move inside a selection without losing it', () => {
    s.selectArea(area('B2:C3'));
    s.moveWithin(1, 0);
    expect(active(s)).toBe('B3');
    s.moveWithin(1, 0);
    expect(active(s)).toBe('C2'); // wraps to the next column
    expect(range(s)).toBe('B2:C3');
    s.moveWithin(0, 1);
    expect(active(s)).toBe('B3'); // Tab goes along rows
    s.moveWithin(0, 1);
    expect(active(s)).toBe('C3');
    s.moveWithin(0, 1);
    expect(active(s)).toBe('B2'); // wraps to the start
  });
  test('Enter on a single cell moves down', () => {
    s.selectCell(p('B2'));
    s.moveWithin(1, 0);
    expect(range(s)).toBe('B3');
    s.moveWithin(0, -1);
    expect(range(s)).toBe('A3');
  });
  test('selection events', () => {
    const events: StoreEvent[] = [];
    s.onEvent((e) => events.push(e));
    s.selectCell(p('B2'));
    expect(events).toContainEqual({ type: 'selection', range: 'B2', active: 'B2' });
  });
});

describe('name box', () => {
  test('goes to a cell, a range or a defined name', () => {
    const s = make();
    expect(s.goTo('c5').ok).toBe(true);
    expect(s.rangeText()).toBe('C5');
    expect(s.goTo('B2:D4').ok).toBe(true);
    expect(s.rangeText()).toBe('B2:D4');
    s.wb.defineName('Taux', s.sheet, 'E1');
    expect(s.goTo('taux').ok).toBe(true);
    expect(s.rangeText()).toBe('E1');
  });
  test('refuses what it cannot do', () => {
    const s = make();
    const r = s.goTo('Total');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(/nom/i);
    expect(s.goTo('Z99').ok).toBe(false); // outside the simulator grid
  });
});

describe('typing in cells', () => {
  test('constants and formulas', () => {
    const s = make();
    type(s, 'A1', '2');
    type(s, 'A2', '=A1*3');
    expect(v(s, 'A2')).toBe(6);
  });
  test('the formula bar text', () => {
    const s = make();
    type(s, 'A1', '=SUM(1,2)');
    s.selectCell(p('A1'));
    expect(s.editText()).toBe('=SUM(1,2)');
    s.setLanguage('fr');
    expect(s.editText()).toBe('=SOMME(1;2)');
  });
  test('an invalid formula is refused and the cell is unchanged', () => {
    const s = make();
    type(s, 'A1', '5');
    s.selectCell(p('A1'));
    const r = s.commit('=SUM(1,');
    expect(r.ok).toBe(false);
    expect(v(s, 'A1')).toBe(5);
  });
  test('a formula written in the other language gets a fix', () => {
    const s = make({ language: 'fr' });
    s.selectCell(p('A1'));
    const r = s.commit('=SUM(1,2)');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.fix).toBe('=SOMME(1;2)');
  });
  test('Ctrl+Enter fills the whole selection, shifting relative references', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'A2', '2');
    s.selectArea(area('B1:B2'));
    expect(s.commit('=A1*10', { all: true }).ok).toBe(true);
    expect(f(s, 'B2')).toBe('=A2*10');
    expect(v(s, 'B2')).toBe(20);
    expect(range(s)).toBe('B1:B2');
  });
  test('Delete clears the selection but keeps formats', () => {
    const s = make();
    type(s, 'A1', '15%');
    type(s, 'A2', 'x');
    s.selectArea(area('A1:A2'));
    s.clearSelection();
    expect(v(s, 'A1')).toEqual({ kind: 'empty' });
    expect(s.wb.getFormat(s.sheet, 'A1')).toBe('percent0');
  });
  test('the edit text of a spilled cell is empty', () => {
    const s = make();
    type(s, 'A1', '=SEQUENCE(3)');
    s.selectCell(p('A2'));
    expect(s.editText()).toBe('');
    expect(s.cellInfo(p('A2')).spillAnchor).toBe('A1');
  });
  test('formulas can be disabled', () => {
    const s = make({ features: { formulas: false } });
    s.selectCell(p('A1'));
    const r = s.commit('=1+1');
    expect(r.ok).toBe(false);
    expect(s.commit('12').ok).toBe(true);
  });
  test('editing can be disabled', () => {
    const s = make({ features: { edit: false } });
    s.selectCell(p('A1'));
    expect(s.commit('1').ok).toBe(false);
    s.clearSelection();
    expect(s.canUndo()).toBe(false);
  });
});

describe('cell info for display', () => {
  test('alignment follows the value type', () => {
    const s = make();
    type(s, 'A1', '12');
    type(s, 'A2', 'abc');
    type(s, 'A3', 'TRUE');
    type(s, 'A4', '=1/0');
    expect(s.cellInfo(p('A1')).align).toBe('right');
    expect(s.cellInfo(p('A2')).align).toBe('left');
    expect(s.cellInfo(p('A3')).align).toBe('center');
    expect(s.cellInfo(p('A4')).align).toBe('center');
    expect(s.cellInfo(p('A4')).error).toBe('DIV0');
    expect(s.cellInfo(p('A4')).display).toBe('#DIV/0!');
  });
  test('display uses the function language', () => {
    const s = make({ language: 'fr' });
    type(s, 'A1', '1,5');
    expect(s.cellInfo(p('A1')).display).toBe('1,5');
  });
});

describe('copy and paste', () => {
  test('paste shifts relative references and keeps absolute ones', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'A2', '2');
    type(s, 'B1', '=A1*$A$1');
    s.selectCell(p('B1'));
    expect(s.copy().ok).toBe(true);
    s.selectCell(p('B2'));
    expect(s.paste().ok).toBe(true);
    expect(f(s, 'B2')).toBe('=A2*$A$1');
    expect(s.usedActions()).toContain('copyPaste');
  });
  test('the clipboard stays after a copy until Escape or typing', () => {
    const s = make();
    type(s, 'A1', 'x');
    s.selectCell(p('A1'));
    s.copy();
    s.selectCell(p('B1'));
    s.paste();
    s.selectCell(p('C1'));
    s.paste();
    expect(v(s, 'C1')).toBe('x');
    expect(s.clipboard).not.toBeNull();
    s.cancelClipboard();
    expect(s.clipboard).toBeNull();
    s.copy();
    type(s, 'D1', 'y');
    expect(s.clipboard).toBeNull();
  });
  test('a block is pasted from the top-left cell', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'B1', '2');
    type(s, 'A2', '=A1+B1');
    s.selectArea(area('A1:B2'));
    s.copy();
    s.selectCell(p('D5'));
    s.paste();
    expect(v(s, 'E5')).toBe(2);
    expect(f(s, 'D6')).toBe('=D5+E5');
    expect(range(s)).toBe('D5:E6');
  });
  test('a multiple of the copied size is filled', () => {
    const s = make();
    type(s, 'A1', '7');
    s.selectCell(p('A1'));
    s.copy();
    s.selectArea(area('C1:C3'));
    expect(s.paste().ok).toBe(true);
    expect(v(s, 'C3')).toBe(7);
  });
  test('a paste area of another size is refused', () => {
    const s = make();
    type(s, 'A1', '1');
    s.selectArea(area('A1:A2'));
    s.copy();
    s.selectArea(area('C1:C3'));
    const r = s.paste();
    expect(r.ok).toBe(false);
  });
  test('a paste going out of the grid is refused', () => {
    const s = make();
    s.selectArea(area('A1:A3'));
    s.copy();
    s.selectCell(p('B19'));
    expect(s.paste().ok).toBe(false);
  });
  test('formats are pasted too', () => {
    const s = make();
    type(s, 'A1', '15%');
    s.selectCell(p('A1'));
    s.copy();
    s.selectCell(p('B1'));
    s.paste();
    expect(s.wb.getFormat(s.sheet, 'B1')).toBe('percent0');
  });
  test('a reference pushed off the sheet becomes #REF!', () => {
    const s = make();
    type(s, 'B2', '=A1');
    s.selectCell(p('B2'));
    s.copy();
    s.selectCell(p('A1'));
    s.paste();
    expect(f(s, 'A1')).toBe('=#REF!');
  });
  test('copying part of a spill range is refused', () => {
    const s = make();
    type(s, 'A1', '=SEQUENCE(3)');
    s.selectArea(area('A2:A3'));
    expect(s.copy().ok).toBe(false);
  });
  test('the clipboard text is the displayed values, tab separated', () => {
    const s = make();
    type(s, 'A1', '1.5');
    type(s, 'B1', 'x');
    type(s, 'A2', '=A1*2');
    s.selectArea(area('A1:B2'));
    s.copy();
    expect(s.clipboardText()).toBe('1.5\tx\n3\t');
  });
  test('text from outside is entered like typing', () => {
    const s = make();
    s.selectCell(p('B2'));
    expect(s.pasteText('1\t=B2*2\nabc\t15%').ok).toBe(true);
    expect(v(s, 'C2')).toBe(2);
    expect(v(s, 'B3')).toBe('abc');
    expect(v(s, 'C3')).toBe(0.15);
  });
  test('copy and paste can be disabled', () => {
    const s = make({ features: { copyPaste: false } });
    expect(s.copy().ok).toBe(false);
    expect(s.paste().ok).toBe(false);
  });
});

describe('cut and paste', () => {
  test('the moved formula keeps its references', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'B1', '=A1*2');
    s.selectCell(p('B1'));
    s.cut();
    s.selectCell(p('D4'));
    expect(s.paste().ok).toBe(true);
    expect(f(s, 'D4')).toBe('=A1*2');
    expect(v(s, 'B1')).toEqual({ kind: 'empty' });
    expect(s.clipboard).toBeNull();
  });
  test('formulas pointing to the moved cells follow them', () => {
    const s = make();
    type(s, 'A1', '5');
    type(s, 'A2', '6');
    type(s, 'C1', '=A1+$A$1');
    type(s, 'C2', '=SUM(A1:A2)');
    s.selectArea(area('A1:A2'));
    s.cut();
    s.selectCell(p('E5'));
    s.paste();
    expect(f(s, 'C1')).toBe('=E5+$E$5');
    expect(f(s, 'C2')).toBe('=SUM(E5:E6)');
    expect(v(s, 'C2')).toBe(11);
  });
  test('references to overwritten cells become #REF!', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'B1', '2');
    type(s, 'C1', '=B1');
    s.selectCell(p('A1'));
    s.cut();
    s.selectCell(p('B1'));
    s.paste();
    expect(f(s, 'C1')).toBe('=#REF!');
  });
  test('a move that would cut a referenced range in two is refused', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'A2', '2');
    type(s, 'C1', '=SUM(A1:A2)');
    s.selectCell(p('A2'));
    s.cut();
    s.selectCell(p('E1'));
    expect(s.paste().ok).toBe(false);
    expect(f(s, 'C1')).toBe('=SUM(A1:A2)');
  });
  test('an interior cell of a referenced range can move; the range does not change', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'A2', '2');
    type(s, 'A3', '3');
    type(s, 'C1', '=SUM(A1:A3)');
    s.selectCell(p('A2'));
    s.cut();
    s.selectCell(p('E1'));
    expect(s.paste().ok).toBe(true);
    expect(f(s, 'C1')).toBe('=SUM(A1:A3)');
    expect(v(s, 'C1')).toBe(4);
  });
});

describe('fill handle', () => {
  test('a number series down', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'A2', '2');
    s.selectArea(area('A1:A2'));
    expect(s.fill(area('A1:A5')).ok).toBe(true);
    expect(v(s, 'A5')).toBe(5);
    expect(range(s)).toBe('A1:A5');
    expect(s.usedActions()).toContain('fillHandle');
  });
  test('formulas are copied with shifted references', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'A2', '2');
    type(s, 'A3', '3');
    type(s, 'B1', '=A1*$A$1');
    s.selectCell(p('B1'));
    s.fill(area('B1:B3'));
    expect(f(s, 'B3')).toBe('=A3*$A$1');
    expect(v(s, 'B3')).toBe(3);
  });
  test('each column is its own series', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'A2', '3');
    type(s, 'B1', 'x');
    type(s, 'B2', 'y');
    s.selectArea(area('A1:B2'));
    s.fill(area('A1:B4'));
    expect(v(s, 'A4')).toBe(7);
    expect(v(s, 'B4')).toBe('y');
  });
  test('one refused column refuses the whole fill', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'A2', '3');
    type(s, 'B1', '1');
    type(s, 'B2', 'x');
    s.selectArea(area('A1:B2'));
    expect(s.fill(area('A1:B4')).ok).toBe(false);
    expect(v(s, 'A4')).toEqual({ kind: 'empty' });
  });
  test('filling up extends backwards', () => {
    const s = make();
    type(s, 'A5', '10');
    type(s, 'A6', '20');
    s.selectArea(area('A5:A6'));
    s.fill(area('A3:A6'));
    expect(v(s, 'A3')).toBe(-10);
    expect(range(s)).toBe('A3:A6');
  });
  test('filling right with Ctrl', () => {
    const s = make();
    type(s, 'A1', '1');
    s.selectCell(p('A1'));
    s.fill(area('A1:C1'), { ctrl: true });
    expect(v(s, 'C1')).toBe(3);
  });
  test('a refused series changes nothing', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'A2', '2');
    type(s, 'A3', '4');
    s.selectArea(area('A1:A3'));
    const r = s.fill(area('A1:A5'));
    expect(r.ok).toBe(false);
    expect(v(s, 'A4')).toEqual({ kind: 'empty' });
  });
  test('double-click fills down along the column on the left', () => {
    const s = make();
    for (const [a, x] of [
      ['A1', '1'],
      ['A2', '2'],
      ['A3', '3'],
      ['A4', '4'],
    ])
      type(s, a!, x!);
    type(s, 'B1', '=A1*2');
    s.selectCell(p('B1'));
    expect(s.fillDoubleClick().ok).toBe(true);
    expect(f(s, 'B4')).toBe('=A4*2');
    expect(v(s, 'B5')).toEqual({ kind: 'empty' });
  });
  test('Ctrl+D copies the top row down, Ctrl+R copies the left column', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'B1', '=A1+1');
    s.selectArea(area('B1:B3'));
    s.fillDown();
    expect(f(s, 'B3')).toBe('=A3+1');
    expect(s.usedActions()).toContain('fillDown');
    s.selectArea(area('A1:C1'));
    s.fillRight();
    expect(v(s, 'C1')).toBe(1);
  });
  test('Ctrl+D on a single cell copies the cell above', () => {
    const s = make();
    type(s, 'A1', 'x');
    s.selectCell(p('A2'));
    s.fillDown();
    expect(v(s, 'A2')).toBe('x');
  });
  test('the fill handle can be disabled', () => {
    const s = make({ features: { fillHandle: false } });
    type(s, 'A1', '1');
    s.selectCell(p('A1'));
    expect(s.fill(area('A1:A3')).ok).toBe(false);
  });
});

describe('autosum', () => {
  test('proposes the numbers above', () => {
    const s = make();
    type(s, 'B1', 'Ventes');
    type(s, 'B2', '10');
    type(s, 'B3', '20');
    s.selectCell(p('B4'));
    expect(s.autosumText()).toBe('=SUM(B2:B3)');
    s.setLanguage('fr');
    expect(s.autosumText()).toBe('=SOMME(B2:B3)');
  });
  test('otherwise the numbers on the left', () => {
    const s = make();
    type(s, 'A2', '1');
    type(s, 'B2', '2');
    s.selectCell(p('C2'));
    expect(s.autosumText()).toBe('=SUM(A2:B2)');
  });
  test('nothing to add', () => {
    const s = make();
    s.selectCell(p('C3'));
    expect(s.autosumText()).toBe('=SUM()');
  });
  test('the action is recorded when the formula is entered', () => {
    const s = make();
    type(s, 'A1', '1');
    s.selectCell(p('A2'));
    s.commit(s.autosumText(), { action: 'autosum' });
    expect(v(s, 'A2')).toBe(1);
    expect(s.usedActions()).toContain('autosum');
  });
  test('can be disabled', () => {
    const s = make({ features: { autosum: false } });
    expect(s.features.autosum).toBe(false);
  });
});

describe('undo and redo', () => {
  test('every change can be undone and redone', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'A1', '2');
    expect(s.undo()).toBe(true);
    expect(v(s, 'A1')).toBe(1);
    expect(s.undo()).toBe(true);
    expect(v(s, 'A1')).toEqual({ kind: 'empty' });
    expect(s.undo()).toBe(false);
    expect(s.redo()).toBe(true);
    expect(s.redo()).toBe(true);
    expect(v(s, 'A1')).toBe(2);
    expect(s.redo()).toBe(false);
  });
  test('a new change clears the redo stack', () => {
    const s = make();
    type(s, 'A1', '1');
    s.undo();
    type(s, 'B1', '1');
    expect(s.canRedo()).toBe(false);
  });
  test('undo restores the selection of the change', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'A2', '2');
    s.selectArea(area('A1:A2'));
    s.fill(area('A1:A6'));
    s.selectCell(p('D4'));
    s.undo();
    expect(range(s)).toBe('A1:A2');
    expect(v(s, 'A6')).toEqual({ kind: 'empty' });
  });
  test('cut and paste is undone in one step', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'B1', '=A1');
    s.selectCell(p('A1'));
    s.cut();
    s.selectCell(p('A5'));
    s.paste();
    s.undo();
    expect(f(s, 'B1')).toBe('=A1');
    expect(v(s, 'A1')).toBe(1);
  });
  test('formats are undone', () => {
    const s = make({ features: { formats: true } });
    type(s, 'A1', '0.5');
    s.selectCell(p('A1'));
    s.setFormat('percent0');
    expect(s.cellInfo(p('A1')).display).toBe('50%');
    s.undo();
    expect(s.cellInfo(p('A1')).display).toBe('0.5');
  });
  test('a refused command does not create a step', () => {
    const s = make();
    s.selectCell(p('A1'));
    s.commit('=SUM(');
    expect(s.canUndo()).toBe(false);
  });
});

describe('formats', () => {
  test('applies to the whole selection', () => {
    const s = make({ features: { formats: true } });
    type(s, 'A1', '1234.5');
    type(s, 'A2', '2');
    s.selectArea(area('A1:A2'));
    expect(s.setFormat('currency').ok).toBe(true);
    expect(s.cellInfo(p('A1')).display).toBe('$1,234.50');
    expect(s.usedActions()).toContain('format');
  });
  test('the Text format makes the next input text', () => {
    const s = make({ features: { formats: true } });
    s.selectCell(p('A1'));
    s.setFormat('text');
    s.commit('00123');
    expect(v(s, 'A1')).toBe('00123');
  });
  test('disabled by default', () => {
    const s = make();
    expect(s.setFormat('percent0').ok).toBe(false);
  });
});

function table(s: WorkbookStore): void {
  type(s, 'A1', 'Nom');
  type(s, 'B1', 'Ventes');
  type(s, 'A2', 'Chloé');
  type(s, 'B2', '30');
  type(s, 'A3', 'alice');
  type(s, 'B3', '10');
  type(s, 'A4', 'Bruno');
  type(s, 'B4', '');
  type(s, 'A5', 'David');
  type(s, 'B5', '20');
}
const col = (s: WorkbookStore, c: string, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => v(s, `${c}${from + i}`));

describe('sort', () => {
  test('ascending text, case-insensitive, with a header row', () => {
    const s = make({ features: { sort: true } });
    table(s);
    const r = s.sort([{ col: 0, order: 'asc' }], { area: area('A1:B5'), header: true });
    expect(r.ok).toBe(true);
    expect(col(s, 'A', 1, 5)).toEqual(['Nom', 'alice', 'Bruno', 'Chloé', 'David']);
    expect(col(s, 'B', 2, 5)).toEqual([10, { kind: 'empty' }, 30, 20]);
    expect(s.usedActions()).toContain('sort');
  });
  test('blank cells stay last, even in descending order', () => {
    const s = make({ features: { sort: true } });
    table(s);
    s.sort([{ col: 1, order: 'desc' }], { area: area('A1:B5'), header: true });
    expect(col(s, 'A', 2, 5)).toEqual(['Chloé', 'David', 'alice', 'Bruno']);
  });
  test('order of types: numbers, text, FALSE, TRUE, errors, blanks', () => {
    const s = make({ features: { sort: true } });
    for (const [a, x] of [
      ['A1', 'TRUE'],
      ['A2', '#N/A'],
      ['A3', 'b'],
      ['A4', ''],
      ['A5', 'FALSE'],
      ['A6', '2'],
      ['A7', 'a'],
      ['A8', '1'],
    ])
      type(s, a!, x!);
    s.sort([{ col: 0, order: 'asc' }], { area: area('A1:A8'), header: false });
    const got = col(s, 'A', 1, 8).map((x) => (x instanceof ExcelError ? x.code : x));
    expect(got).toEqual([1, 2, 'a', 'b', false, true, 'NA', { kind: 'empty' }]);
  });
  test('a range with formulas is refused', () => {
    const s = make({ features: { sort: true } });
    type(s, 'A1', '2');
    type(s, 'A2', '=A1*2');
    expect(s.sort([{ col: 0, order: 'asc' }], { area: area('A1:A2'), header: false }).ok).toBe(false);
  });
  test('header guess', () => {
    const s = make();
    table(s);
    expect(s.guessHeader(area('A1:B5'))).toBe(true);
    expect(s.guessHeader(area('A2:B5'))).toBe(false);
  });
  test('current region', () => {
    const s = make();
    table(s);
    expect(formatArea(s.currentRegion(p('A3')))).toBe('A1:B5');
  });
  test('disabled by default', () => {
    const s = make();
    table(s);
    expect(s.sort([{ col: 0, order: 'asc' }], { area: area('A1:B5'), header: true }).ok).toBe(false);
  });
});

describe('filter', () => {
  test('hides the rows whose value is not checked', () => {
    const s = make({ features: { filter: true } });
    table(s);
    s.selectCell(p('A2'));
    expect(s.toggleFilter().ok).toBe(true);
    expect(formatArea(s.filter!.area)).toBe('A1:B5');
    expect(s.filterValues(1).map((x) => x.label)).toEqual(['10', '20', '30', '(Vides)']);
    expect(s.setColumnFilter(1, ['10', '30']).ok).toBe(true);
    expect([2, 3, 4, 5].map((r) => s.isRowHidden(r - 1))).toEqual([false, false, true, true]);
    expect(
      s
        .filterValues(1)
        .filter((x) => x.checked)
        .map((x) => x.label),
    ).toEqual(['10', '30']);
    expect(s.usedActions()).toContain('filter');
  });
  test('arrows skip hidden rows', () => {
    const s = make({ features: { filter: true } });
    table(s);
    s.selectCell(p('A1'));
    s.toggleFilter();
    s.setColumnFilter(0, ['alice', 'David']);
    s.selectCell(p('A1'));
    s.move(1, 0);
    expect(range(s)).toBe('A3');
    s.move(1, 0);
    expect(range(s)).toBe('A5');
  });
  test('copy takes only visible rows; Delete clears only visible cells', () => {
    const s = make({ features: { filter: true } });
    table(s);
    s.selectCell(p('A1'));
    s.toggleFilter();
    s.setColumnFilter(0, ['Chloé', 'David']);
    s.selectArea(area('A2:A5'));
    s.copy();
    expect(s.clipboardText()).toBe('Chloé\nDavid');
    s.clearSelection();
    expect(v(s, 'A3')).toBe('alice');
    expect(v(s, 'A2')).toEqual({ kind: 'empty' });
  });
  test('pasting or filling over hidden rows is refused', () => {
    const s = make({ features: { filter: true } });
    table(s);
    s.selectCell(p('A1'));
    s.toggleFilter();
    s.setColumnFilter(0, ['Chloé', 'David']);
    type(s, 'D1', 'x');
    s.selectCell(p('D1'));
    s.copy();
    s.selectArea(area('A2:A5'));
    expect(s.paste().ok).toBe(false);
    s.selectCell(p('B2'));
    expect(s.fill(area('B2:B5')).ok).toBe(false);
  });
  test('removing the filter shows every row', () => {
    const s = make({ features: { filter: true } });
    table(s);
    s.selectCell(p('A1'));
    s.toggleFilter();
    s.setColumnFilter(0, ['alice']);
    s.toggleFilter();
    expect(s.filter).toBeNull();
    expect(s.isRowHidden(1)).toBe(false);
  });
  test('filters are undone', () => {
    const s = make({ features: { filter: true } });
    table(s);
    s.selectCell(p('A1'));
    s.toggleFilter();
    s.setColumnFilter(0, ['alice']);
    s.undo();
    expect(s.isRowHidden(1)).toBe(false);
    expect(s.filter).not.toBeNull();
  });
  test('disabled by default', () => {
    const s = make();
    expect(s.toggleFilter().ok).toBe(false);
  });
});

describe('sheets', () => {
  test('adding and switching sheets', () => {
    const s = make({ features: { sheets: true }, language: 'fr', sheets: ['Feuil1'] });
    expect(s.addSheet().ok).toBe(true);
    expect(s.wb.sheetNames()).toEqual(['Feuil1', 'Feuil2']);
    expect(s.sheet).toBe('Feuil2');
    type(s, 'A1', '=Feuil1!A1+1');
    expect(v(s, 'A1')).toBe(1);
    s.setSheet('Feuil1');
    expect(s.sheet).toBe('Feuil1');
  });
  test('disabled by default', () => {
    const s = make();
    expect(s.addSheet().ok).toBe(false);
  });
});

describe('actions log and events', () => {
  test('records actions in order and emits events', () => {
    const s = make();
    const events: StoreEvent[] = [];
    s.onEvent((e) => events.push(e));
    type(s, 'A1', '1');
    s.recordAction('f4');
    expect(s.usedActions()).toEqual(['edit', 'f4']);
    expect(events.filter((e) => e.type === 'action')).toEqual([
      { type: 'action', action: 'edit' },
      { type: 'action', action: 'f4' },
    ]);
  });
  test('the version changes on every update', () => {
    const s = make();
    const before = s.getVersion();
    let calls = 0;
    const off = s.subscribe(() => calls++);
    s.selectCell(p('B2'));
    expect(s.getVersion()).toBeGreaterThan(before);
    expect(calls).toBeGreaterThan(0);
    off();
  });
});
