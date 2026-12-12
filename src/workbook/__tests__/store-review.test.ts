/** Store fixes from the phase 2 code review. */
import { describe, expect, test } from 'vitest';
import { WorkbookStore } from '../store';
import { formatArea, parseAddress, parseArea } from '../../engine/address';
import { planFill } from '../autofill';

const p = (a: string) => parseAddress(a)!;
const area = (a: string) => parseArea(a)!;
const make = (features = {}) =>
  new WorkbookStore({ rows: 20, cols: 8, language: 'en', today: 46096, features });
function type(s: WorkbookStore, a: string, raw: string) {
  s.selectCell(p(a));
  const r = s.commit(raw);
  if (!r.ok) throw new Error(r.message);
}

describe('other changes cancel the clipboard, like Excel', () => {
  test.each(['clear', 'fill', 'sort', 'format'] as const)('%s', (kind) => {
    const s = make({ sort: true, formats: true });
    type(s, 'A1', '3');
    type(s, 'A2', '1');
    s.selectCell(p('A1'));
    s.cut();
    if (kind === 'clear') {
      s.selectCell(p('F6'));
      s.clearSelection();
    } else if (kind === 'fill') {
      s.selectCell(p('A2'));
      s.fill(area('A2:A3'));
    } else if (kind === 'sort') {
      s.sort([{ col: 0, order: 'asc' }], { area: area('A1:A2'), header: false });
    } else {
      s.selectCell(p('C1'));
      s.setFormat('percent0');
    }
    expect(s.clipboard).toBeNull();
  });
  test('a copy survives its own pastes', () => {
    const s = make();
    type(s, 'A1', '1');
    s.selectCell(p('A1'));
    s.copy();
    s.selectCell(p('B1'));
    s.paste();
    expect(s.clipboard).not.toBeNull();
  });
  test('a refused paste keeps the marquee and sends no selection event', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'A2', '2');
    type(s, 'C1', '=SUM(A1:A2)');
    s.selectCell(p('A2'));
    s.cut();
    s.selectCell(p('E1'));
    const events: unknown[] = [];
    s.onEvent((e) => events.push(e));
    expect(s.paste().ok).toBe(false);
    expect(s.clipboard).not.toBeNull();
    expect(events).toEqual([]);
  });
});

describe('jumpFrom (Ctrl+arrow in pointing mode)', () => {
  test('goes to the end of the data block', () => {
    const s = make();
    for (const a of ['A2', 'A3', 'A4', 'A5', 'A6']) type(s, a, '1');
    expect(s.jumpFrom(p('A2'), 1, 0)).toEqual(p('A6'));
  });
});

describe('autosum with several cells selected', () => {
  test('is refused rather than guessed', () => {
    const s = make();
    type(s, 'A1', '1');
    type(s, 'A2', '2');
    s.selectArea(area('A1:A2'));
    const r = s.autosumCheck();
    expect(r.ok).toBe(false);
  });
});

describe('filter values', () => {
  test('only rows visible under the other columns are listed', () => {
    const s = make({ filter: true });
    for (const [a, v] of [
      ['A1', 'H'],
      ['B1', 'X'],
      ['A2', 'a'],
      ['B2', '1'],
      ['A3', 'a'],
      ['B3', '2'],
      ['A4', 'b'],
      ['B4', '3'],
    ])
      type(s, a!, v!);
    s.selectCell(p('A1'));
    s.toggleFilter();
    s.setColumnFilter(0, ['a']);
    expect(s.filterValues(1).map((x) => x.label)).toEqual(['1', '2']);
    expect(s.filterValues(0).map((x) => x.label)).toEqual(['a', 'b']);
  });
});

describe('Enter inside a filtered selection skips hidden rows', () => {
  test('moveWithin', () => {
    const s = make({ filter: true });
    for (const [a, v] of [
      ['A1', 'H'],
      ['A2', 'a'],
      ['A3', 'b'],
      ['A4', 'a'],
    ])
      type(s, a!, v!);
    s.selectCell(p('A1'));
    s.toggleFilter();
    s.setColumnFilter(0, ['a']);
    s.selectArea(area('A2:B4'));
    s.moveWithin(1, 0);
    expect(
      formatArea({
        top: s.selection.active.row,
        left: s.selection.active.col,
        bottom: s.selection.active.row,
        right: s.selection.active.col,
      }),
    ).toBe('A4');
  });
});

describe('adding a sheet', () => {
  test('cannot be undone and clears the undo history (Excel)', () => {
    const s = new WorkbookStore({ language: 'fr', features: { sheets: true }, sheets: ['Feuil1'] });
    s.selectCell(p('A1'));
    s.commit('1');
    s.addSheet();
    expect(s.canUndo()).toBe(false);
  });
});

describe('quarter series are refused (Excel wraps them at 4)', () => {
  test.each(['Q4', 'Qtr1', 'Quarter 2', 'T1', 'Trim 3', 'Trimestre 4'])('%s', (v) => {
    const r = planFill([{ input: { kind: 'constant', value: v }, format: 'general' }], 2, {
      backward: false,
      ctrl: false,
      locale: 'fr',
    });
    expect(r.ok).toBe(false);
  });
  test('other numbered text still works', () => {
    const r = planFill([{ input: { kind: 'constant', value: 'Lot 4' }, format: 'general' }], 1, {
      backward: false,
      ctrl: false,
      locale: 'fr',
    });
    expect(r.ok).toBe(true);
  });
});
