/** Conditional formatting: rules, evaluation like Excel, priority, manager, refusals. */
import { describe, expect, test } from 'vitest';
import { parseArea } from '../../engine/address';
import { CF_STYLES } from '../conditional';
import { DISABLED_MESSAGE, type FeatureFlags } from '../features';
import { WorkbookStore } from '../store';

const RED = CF_STYLES.rougeClair;
const make = (features: FeatureFlags = { conditional: true }) =>
  new WorkbookStore({ rows: 12, cols: 6, language: 'fr', features });

const fillOf = (s: WorkbookStore, a: string) => {
  const area = parseArea(a)!;
  return s.conditionalStyle({ row: area.top, col: area.left });
};
const highlighted = (s: WorkbookStore, range: string) => {
  const a = parseArea(range)!;
  const out: string[] = [];
  for (let r = a.top; r <= a.bottom; r++)
    for (let c = a.left; c <= a.right; c++)
      if (s.conditionalStyle({ row: r, col: c }).fill) out.push(`${String.fromCharCode(65 + c)}${r + 1}`);
  return out;
};
const type = (s: WorkbookStore, cells: Record<string, string>) => {
  for (const [a, raw] of Object.entries(cells)) {
    s.goTo(a);
    expect(s.commit(raw).ok).toBe(true);
  }
};

/** B2:B7 = 5, 12, abc, (empty), 10, #DIV/0! */
const values = () => {
  const s = make();
  type(s, { B2: '5', B3: '12', B4: 'abc', B6: '10', B7: '=1/0' });
  s.goTo('B2:B7');
  return s;
};

describe('highlight cell rules, as Excel compares', () => {
  test('@unverified n° 58 greater than: text counts as greater than any number; empty and errors do not', () => {
    const s = values();
    expect(s.addConditionalRule({ kind: 'greaterThan', values: ['10'], style: 'rougeClair' }).ok).toBe(true);
    expect(highlighted(s, 'B2:B7')).toEqual(['B3', 'B4']);
    expect(fillOf(s, 'B3')).toEqual({ fill: RED.fill, color: RED.color });
  });

  test('less than: an empty cell counts as 0', () => {
    const s = values();
    s.addConditionalRule({ kind: 'lessThan', values: ['10'], style: 'rougeClair' });
    expect(highlighted(s, 'B2:B7')).toEqual(['B2', 'B5']);
  });

  test('@unverified n° 60 between includes both bounds; French decimals are read', () => {
    const s = values();
    s.addConditionalRule({ kind: 'between', values: ['9,5', '12'], style: 'vert' });
    expect(highlighted(s, 'B2:B7')).toEqual(['B3', 'B6']);
    expect(s.addConditionalRule({ kind: 'between', values: ['12', '10'], style: 'vert' })).toEqual({
      ok: false,
      message: 'La première valeur doit être inférieure ou égale à la seconde.',
    });
  });

  test('equal to text ignores case', () => {
    const s = values();
    s.addConditionalRule({ kind: 'equal', values: ['ABC'], style: 'jaune' });
    expect(highlighted(s, 'B2:B7')).toEqual(['B4']);
  });

  test('text that contains: SEARCH, so case is ignored and numbers are read as text', () => {
    const s = values();
    s.addConditionalRule({ kind: 'textContains', values: ['B'], style: 'jaune' });
    expect(highlighted(s, 'B2:B7')).toEqual(['B4']);
    s.addConditionalRule({ kind: 'textContains', values: ['1'], style: 'jaune' });
    expect(highlighted(s, 'B2:B7')).toEqual(['B3', 'B4', 'B6']);
  });

  test('a value can be a reference, and the rule follows the data', () => {
    const s = values();
    type(s, { D1: '11' });
    s.goTo('B2:B7');
    s.addConditionalRule({ kind: 'greaterThan', values: ['=$D$1'], style: 'rougeClair' });
    expect(highlighted(s, 'B2:B3')).toEqual(['B3']);
    type(s, { D1: '20' });
    expect(highlighted(s, 'B2:B3')).toEqual([]);
  });
});

describe('values typed in the dialog', () => {
  test('VRAI and FAUX are logical values, as in a cell', () => {
    const s = make();
    type(s, { A1: 'VRAI', A2: '=1=1', A3: 'texte' });
    s.goTo('A1:A3');
    s.addConditionalRule({ kind: 'equal', values: ['vrai'], style: 'vert' });
    expect(highlighted(s, 'A1:A3')).toEqual(['A1', 'A2']);
  });
  test('a sheet name, even of its own sheet, is refused with a clear message', () => {
    const s = make();
    s.goTo('A1:A3');
    expect(s.addConditionalRule({ kind: 'greaterThan', values: ['=Feuil1!$B$1'], style: 'vert' })).toEqual({
      ok: false,
      message: expect.stringMatching(/nom de feuille/),
    });
  });
});

describe('formula rules', () => {
  const tasks = () => {
    const s = make();
    type(s, { C2: 'En retard', C3: 'Fait', C4: 'En retard' });
    return s;
  };

  test('$ on the column: the whole row follows column C', () => {
    const s = tasks();
    s.goTo('A2:C4');
    s.addConditionalRule({ kind: 'formula', values: ['=$C2="En retard"'], style: 'rougeClair' });
    expect(highlighted(s, 'A2:C4')).toEqual(['A2', 'B2', 'C2', 'A4', 'B4', 'C4']);
  });

  test('without $, each column reads the column two to its right: the trap', () => {
    const s = tasks();
    s.goTo('A2:C4');
    s.addConditionalRule({ kind: 'formula', values: ['=C2="En retard"'], style: 'rougeClair' });
    // A2 reads C2, B2 reads D2, C2 reads E2: only column A is highlighted
    expect(highlighted(s, 'A2:C4')).toEqual(['A2', 'A4']);
  });

  test('@unverified n° 59 references are relative to the active cell, not to the top-left cell', () => {
    const s = tasks();
    // Selected from the bottom: the active cell is A4, so =$C2 means "two rows up"
    s.selectArea(parseArea('A2:C4')!, { row: 3, col: 0 });
    s.addConditionalRule({ kind: 'formula', values: ['=$C2="En retard"'], style: 'rougeClair' });
    // Row 4 reads C2 (En retard); rows 2 and 3 point above row 1: #REF!, nothing
    expect(highlighted(s, 'A2:C4')).toEqual(['A4', 'B4', 'C4']);
    // Listed as typed, for the active cell
    expect(s.describeConditionalRules()[0]!.rule).toBe('Formule : =$C2="En retard"');
  });

  test('a number other than 0 is true; text and errors are not', () => {
    const s = make();
    type(s, { A1: '2', A2: '0', A3: 'x', A4: '=1/0' });
    s.goTo('A1:A4');
    s.addConditionalRule({ kind: 'formula', values: ['=A1'], style: 'vert' });
    expect(highlighted(s, 'A1:A4')).toEqual(['A1']);
  });

  test('French function names are accepted and listed in French', () => {
    const s = tasks();
    s.goTo('A2:C4');
    expect(
      s.addConditionalRule({ kind: 'formula', values: ['=ET($C2="En retard";VRAI)'], style: 'rougeClair' })
        .ok,
    ).toBe(true);
    expect(s.describeConditionalRules()).toEqual([
      {
        rule: 'Formule : =ET($C2="En retard";VRAI)',
        format: 'Remplissage rouge clair avec texte rouge foncé',
        appliesTo: '=$A$2:$C$4',
      },
    ]);
  });

  test('invalid formulas and other sheets are refused', () => {
    const s = tasks();
    s.goTo('A2:C4');
    expect(s.addConditionalRule({ kind: 'formula', values: ['$C2="x"'], style: 'vert' }).ok).toBe(false);
    expect(s.addConditionalRule({ kind: 'formula', values: ['=$C2="x'], style: 'vert' }).ok).toBe(false);
    expect(s.addConditionalRule({ kind: 'formula', values: ['=Feuil2!A1>1'], style: 'vert' })).toEqual({
      ok: false,
      message: expect.stringMatching(/nom de feuille/),
    });
    expect(s.addConditionalRule({ kind: 'greaterThan', values: [' '], style: 'vert' }).ok).toBe(false);
    expect(s.conditionalRules()).toEqual([]);
  });
});

describe('priority and the rules manager', () => {
  test('a new rule takes the highest priority; formats that do not conflict add up', () => {
    const s = values();
    s.addConditionalRule({ kind: 'greaterThan', values: ['10'], style: 'vert' });
    s.addConditionalRule({ kind: 'greaterThan', values: ['11'], style: 'rougeClair' });
    expect(fillOf(s, 'B3')).toEqual({ fill: RED.fill, color: RED.color });
    expect(s.moveConditionalRule(0, 1).ok).toBe(true);
    expect(fillOf(s, 'B3')).toEqual({ fill: CF_STYLES.vert.fill, color: CF_STYLES.vert.color });
    // Fill from one rule, font colour from another
    const t = values();
    t.addConditionalRule({ kind: 'greaterThan', values: ['10'], style: 'remplissageRouge' });
    t.addConditionalRule({ kind: 'greaterThan', values: ['10'], style: 'texteRouge' });
    expect(fillOf(t, 'B3')).toEqual({
      fill: CF_STYLES.remplissageRouge.fill,
      color: CF_STYLES.texteRouge.color,
    });
  });

  test('delete, clear, undo and redo', () => {
    const s = values();
    s.addConditionalRule({ kind: 'greaterThan', values: ['10'], style: 'vert' });
    s.addConditionalRule({ kind: 'lessThan', values: ['10'], style: 'jaune' });
    expect(s.describeConditionalRules().map((r) => r.rule)).toEqual([
      'Valeur de la cellule < 10',
      'Valeur de la cellule > 10',
    ]);
    expect(s.deleteConditionalRule(0).ok).toBe(true);
    expect(s.describeConditionalRules().map((r) => r.rule)).toEqual(['Valeur de la cellule > 10']);
    expect(s.undo()).toBe(true);
    expect(s.conditionalRules()).toHaveLength(2);
    expect(s.clearConditionalRules().ok).toBe(true);
    expect(s.conditionalRules()).toEqual([]);
    expect(s.undo()).toBe(true);
    expect(s.conditionalRules()).toHaveLength(2);
    expect(s.deleteConditionalRule(5).ok).toBe(false);
    expect(s.moveConditionalRule(0, -1).ok).toBe(false);
  });

  test('move and delete are undone and redone', () => {
    const s = values();
    s.addConditionalRule({ kind: 'greaterThan', values: ['10'], style: 'vert' });
    s.addConditionalRule({ kind: 'lessThan', values: ['10'], style: 'jaune' });
    const order = () => s.describeConditionalRules().map((r) => r.rule);
    const start = order();
    s.moveConditionalRule(0, 1);
    const moved = order();
    expect(moved).toEqual([...start].reverse());
    expect(s.undo()).toBe(true);
    expect(order()).toEqual(start);
    expect(s.redo()).toBe(true);
    expect(order()).toEqual(moved);
  });

  test('rules follow a renamed sheet', () => {
    const s = new WorkbookStore({
      rows: 6,
      cols: 4,
      language: 'fr',
      features: { conditional: true, sheets: true },
      sheets: ['Feuil1'],
    });
    type(s, { A1: '20' });
    s.goTo('A1');
    s.addConditionalRule({ kind: 'greaterThan', values: ['10'], style: 'vert' });
    expect(s.renameSheet('Feuil1', 'Notes').ok).toBe(true);
    expect(fillOf(s, 'A1').fill).toBe(CF_STYLES.vert.fill);
  });

  test('rules belong to their sheet', () => {
    const s = new WorkbookStore({
      rows: 6,
      cols: 4,
      language: 'fr',
      features: { conditional: true },
      sheets: ['Feuil1', 'Feuil2'],
    });
    type(s, { A1: '20' });
    s.goTo('A1');
    s.addConditionalRule({ kind: 'greaterThan', values: ['10'], style: 'vert' });
    s.setSheet('Feuil2');
    type(s, { A1: '20' });
    expect(fillOf(s, 'A1')).toEqual({});
    s.setSheet('Feuil1');
    expect(fillOf(s, 'A1').fill).toBe(CF_STYLES.vert.fill);
  });

  test('disabled unless the exercise enables it', () => {
    const s = make({});
    expect(s.addConditionalRule({ kind: 'greaterThan', values: ['10'], style: 'vert' })).toEqual({
      ok: false,
      message: DISABLED_MESSAGE,
    });
  });
});

describe('actions that would move the rules are refused', () => {
  const ruled = () => {
    const s = make({ conditional: true, insertDelete: true, sort: true });
    type(s, { B2: '5', B3: '12', D2: '1' });
    s.goTo('B2:B3');
    s.addConditionalRule({ kind: 'greaterThan', values: ['10'], style: 'vert' });
    return s;
  };
  test('copy from, paste into, fill and sort ranges with rules', () => {
    const s = ruled();
    s.goTo('B2');
    expect(s.copy().ok).toBe(false);
    s.goTo('D2');
    expect(s.copy().ok).toBe(true);
    s.goTo('B3');
    expect(s.paste()).toEqual({ ok: false, message: expect.stringMatching(/mise en forme conditionnelle/) });
    s.goTo('B2:B4');
    expect(s.fillDown().ok).toBe(false);
    s.goTo('B2:B3');
    expect(s.sort([{ col: 1, order: 'asc' }], { header: false }).ok).toBe(false);
  });
  test('cut and paste is refused on a sheet with rules: Excel would update their references', () => {
    const s = ruled();
    s.goTo('D2');
    expect(s.cut()).toEqual({ ok: false, message: expect.stringMatching(/Couper et coller/) });
    expect(s.copy().ok).toBe(true);
    s.goTo('E5');
    expect(s.paste().ok).toBe(true);
  });
  test('typing and clearing keep the rules, as in Excel', () => {
    const s = ruled();
    type(s, { B2: '50' });
    expect(fillOf(s, 'B2').fill).toBe(CF_STYLES.vert.fill);
    s.goTo('B2');
    expect(s.clearSelection().ok).toBe(true);
    expect(fillOf(s, 'B2')).toEqual({});
  });
  test('inserting or deleting rows and columns asks to remove the rules first', () => {
    const s = ruled();
    s.goTo('5:5');
    expect(s.insertRows()).toEqual({
      ok: false,
      message: expect.stringMatching(/Supprime d’abord les règles/),
    });
    s.clearConditionalRules();
    expect(s.insertRows().ok).toBe(true);
  });
});
