/** Data validation: rules, refused entries, lists, messages, refusals of other actions. */
import { describe, expect, test } from 'vitest';
import { parseArea } from '../../engine/address';
import { DISABLED_MESSAGE, type FeatureFlags } from '../features';
import { WorkbookStore } from '../store';
import { DV_DEFAULT_ERROR } from '../validation';

const make = (features: FeatureFlags = { validation: true }, language: 'fr' | 'en' = 'fr') =>
  new WorkbookStore({ rows: 12, cols: 6, language, features });
const at = (_s: WorkbookStore, a: string) => {
  const p = parseArea(a)!;
  return { row: p.top, col: p.left };
};
const typeIn = (s: WorkbookStore, a: string, raw: string) => {
  s.goTo(a);
  return s.commit(raw);
};
const notes = (extra: object = {}) => {
  const s = make();
  s.goTo('B2:B9');
  expect(s.setValidation({ kind: 'decimal', operator: 'between', values: ['0', '20'], ...extra }).ok).toBe(
    true,
  );
  return s;
};

describe('numbers and dates', () => {
  test('decimal between 0 and 20: bounds included, text and other numbers refused', () => {
    const s = notes();
    for (const ok of ['0', '20', '12,5', '=10+5']) expect(typeIn(s, 'B3', ok).ok, ok).toBe(true);
    for (const bad of ['21', '-1', '20,01', 'abc', 'VRAI', '=30'])
      expect(typeIn(s, 'B3', bad), bad).toEqual({ ok: false, message: DV_DEFAULT_ERROR });
  });

  test('a refused entry leaves no trace: value, undo history', () => {
    const s = notes();
    typeIn(s, 'B3', '12');
    expect(typeIn(s, 'B3', '25').ok).toBe(false);
    expect(s.wb.getValue(s.sheet, 'B3')).toBe(12);
    expect(s.undo()).toBe(true);
    expect(s.wb.getValue(s.sheet, 'B3')).toEqual(s.wb.getValue(s.sheet, 'Z99'));
  });

  test('whole numbers refuse decimals', () => {
    const s = make();
    s.goTo('C2:C5');
    s.setValidation({ kind: 'whole', operator: 'greaterOrEqual', values: ['1'] });
    expect(typeIn(s, 'C2', '3').ok).toBe(true);
    expect(typeIn(s, 'C2', '3,5').ok).toBe(false);
    expect(typeIn(s, 'C2', '0').ok).toBe(false);
    s.goTo('D2');
    expect(s.setValidation({ kind: 'whole', operator: 'between', values: ['1,5', '4'] })).toEqual({
      ok: false,
      message: expect.stringMatching(/nombres entiers/),
    });
  });

  test('dates are numbers: a date typed in the student’s conventions', () => {
    const s = make();
    s.goTo('A2:A5');
    s.setValidation({ kind: 'date', operator: 'between', values: ['01/01/2026', '31/12/2026'] });
    expect(typeIn(s, 'A2', '15/03/2026').ok).toBe(true);
    expect(typeIn(s, 'A2', '15/03/2027').ok).toBe(false);
    expect(typeIn(s, 'A2', 'demain').ok).toBe(false);
  });

  test('a bound can be a reference, relative to the active cell', () => {
    const s = make();
    typeIn(s, 'E1', '10');
    s.goTo('B2:B4');
    s.setValidation({ kind: 'decimal', operator: 'lessOrEqual', values: ['=$E$1'] });
    expect(typeIn(s, 'B3', '10').ok).toBe(true);
    typeIn(s, 'E1', '5');
    expect(typeIn(s, 'B4', '10').ok).toBe(false);
    // Relative: each row reads its own maximum in column C
    typeIn(s, 'C2', '1');
    typeIn(s, 'C3', '100');
    s.goTo('D2:D3');
    s.setValidation({ kind: 'decimal', operator: 'lessOrEqual', values: ['=C2'] });
    expect(typeIn(s, 'D2', '50').ok).toBe(false);
    expect(typeIn(s, 'D3', '50').ok).toBe(true);
  });

  test('min greater than max, empty bounds and sheet names are refused', () => {
    const s = make();
    s.goTo('B2');
    expect(s.setValidation({ kind: 'decimal', operator: 'between', values: ['20', '0'] }).ok).toBe(false);
    expect(s.setValidation({ kind: 'decimal', operator: 'between', values: ['0', ''] }).ok).toBe(false);
    expect(s.setValidation({ kind: 'decimal', operator: 'lessThan', values: ['=Feuil1!$A$1'] })).toEqual({
      ok: false,
      message: expect.stringMatching(/nom de feuille/),
    });
  });

  test('values already there are not checked; clearing a cell is always allowed', () => {
    const s = make();
    typeIn(s, 'B3', '25');
    s.goTo('B2:B9');
    s.setValidation({ kind: 'decimal', operator: 'between', values: ['0', '20'] });
    expect(s.wb.getValue(s.sheet, 'B3')).toBe(25);
    s.goTo('B3');
    expect(s.clearSelection().ok).toBe(true);
    expect(typeIn(s, 'B4', '').ok).toBe(true);
  });

  test('a custom error message and title', () => {
    const s = notes({ error: { title: 'Note invalide', text: 'Tape une note entre 0 et 20.' } });
    expect(typeIn(s, 'B2', '30')).toEqual({
      ok: false,
      message: 'Note invalide : Tape une note entre 0 et 20.',
    });
  });
});

describe('lists', () => {
  test('items typed with « ; » in French; matching ignores case; numbers match', () => {
    const s = make();
    s.goTo('C2:C9');
    s.setValidation({ kind: 'list', source: 'Oui ; Non' });
    expect(s.listChoices(at(s, 'C3'))).toEqual(['Oui', 'Non']);
    expect(typeIn(s, 'C3', 'non').ok).toBe(true);
    expect(typeIn(s, 'C3', 'Peut-être').ok).toBe(false);
    s.goTo('D2');
    s.setValidation({ kind: 'list', source: '1;2;3' });
    expect(typeIn(s, 'D2', '2').ok).toBe(true);
    expect(typeIn(s, 'D2', '4').ok).toBe(false);
  });

  test('English uses « , »', () => {
    const s = make({ validation: true }, 'en');
    s.goTo('C2');
    s.setValidation({ kind: 'list', source: 'Yes,No' });
    expect(s.listChoices()).toEqual(['Yes', 'No']);
  });

  test('a range source follows its cells; empty cells are not items', () => {
    const s = make();
    for (const [a, v] of [
      ['E2', 'Papeterie'],
      ['E3', 'Mobilier'],
      ['E4', 'Jeux'],
      ['E5', 'Informatique'],
    ])
      typeIn(s, a!, v!);
    s.goTo('B2:B6');
    expect(s.setValidation({ kind: 'list', source: '=$E$2:$E$5' }).ok).toBe(true);
    expect(s.listChoices(at(s, 'B2'))).toEqual(['Papeterie', 'Mobilier', 'Jeux', 'Informatique']);
    expect(typeIn(s, 'B2', 'Mobilier').ok).toBe(true);
    typeIn(s, 'E3', 'Meubles');
    expect(typeIn(s, 'B3', 'Mobilier').ok).toBe(false);
    expect(typeIn(s, 'B3', 'Meubles').ok).toBe(true);
    expect(s.validationFields()).toMatchObject({ kind: 'list', source: '=$E$2:$E$5' });
  });

  test('the dropdown shows the source cells as displayed, blank ones included', () => {
    const s = make();
    typeIn(s, 'E2', '01/09/2026');
    typeIn(s, 'E4', '12 %');
    s.goTo('B2');
    s.setValidation({ kind: 'list', source: '=$E$2:$E$4' });
    expect(s.listChoices()).toEqual(['01/09/2026', '', '12%']);
    expect(typeIn(s, 'B2', '01/09/2026').ok).toBe(true);
    expect(s.wb.getValue(s.sheet, 'B2')).toBe(46266);
  });

  /** @unverified Microsoft: « if any referenced cell is blank », Ignorer si vide lets any value in (n° 64). */
  test('a blank cell in the source or in a bound lets any entry in', () => {
    const s = make();
    typeIn(s, 'E2', 'A');
    s.goTo('B2');
    s.setValidation({ kind: 'list', source: '=$E$2:$E$3' });
    expect(typeIn(s, 'B2', 'Z').ok).toBe(true);
    typeIn(s, 'E3', 'B');
    expect(typeIn(s, 'B2', 'Y').ok).toBe(false);
    s.goTo('C2');
    s.setValidation({ kind: 'whole', operator: 'lessOrEqual', values: ['=$F$1'] });
    expect(typeIn(s, 'C2', '1000').ok).toBe(true);
    typeIn(s, 'F1', '10');
    expect(typeIn(s, 'C2', '1000').ok).toBe(false);
  });

  test('a list source is a cell or a range of one row or one column', () => {
    const s = make();
    s.goTo('B2');
    for (const bad of ['=$E$2:$F$5', '=$E$2+1', '=Statuts', '=SOMME($E$2:$E$3)'])
      expect(s.setValidation({ kind: 'list', source: bad }).ok, bad).toBe(false);
    expect(s.setValidation({ kind: 'list', source: '=$E$2:$H$2' }).ok).toBe(true);
    expect(s.setValidation({ kind: 'list', source: '=$E$2' }).ok).toBe(true);
  });

  test('typed numeric items are read in the conventions they were typed in', () => {
    const s = make();
    s.goTo('B2');
    s.setValidation({ kind: 'list', source: '1.5,2' }, { canonical: true });
    expect(typeIn(s, 'B2', '1,5').ok).toBe(true);
    expect(typeIn(s, 'B2', '3').ok).toBe(false);
  });

  test('a refused entry keeps the redo history and records no action', () => {
    const s = notes();
    typeIn(s, 'B3', '12');
    s.undo();
    const actions = s.usedActions().length;
    expect(typeIn(s, 'B3', '25').ok).toBe(false);
    expect(s.canRedo()).toBe(true);
    expect(s.usedActions().length).toBe(actions);
  });

  test('Ctrl+Enter: one refused cell cancels the whole entry', () => {
    const s = notes();
    s.goTo('B2:B4');
    expect(s.commit('25', { all: true }).ok).toBe(false);
    for (const a of ['B2', 'B3', 'B4']) expect(s.wb.getValue(s.sheet, a)).not.toBe(25);
    expect(s.commit('15', { all: true }).ok).toBe(true);
    expect(s.wb.getValue(s.sheet, 'B4')).toBe(15);
  });

  test('without the dropdown option there is no dropdown, the rule still applies', () => {
    const s = make();
    s.goTo('C2');
    s.setValidation({ kind: 'list', source: 'A;B', dropdown: false });
    expect(s.listChoices()).toBeUndefined();
    expect(typeIn(s, 'C2', 'C').ok).toBe(false);
  });
});

describe('messages, clearing, undo', () => {
  test('input message of the selected cell', () => {
    const s = notes({ input: { title: 'Note', text: 'Entre 0 et 20' } });
    s.goTo('B4');
    expect(s.inputMessage()).toEqual({ title: 'Note', text: 'Entre 0 et 20' });
    s.goTo('A4');
    expect(s.inputMessage()).toBeUndefined();
  });

  test('« Effacer tout » on part of a range; a new rule replaces the old one; undo', () => {
    const s = notes();
    s.goTo('B5:B6');
    expect(s.clearValidation().ok).toBe(true);
    expect(typeIn(s, 'B5', '99').ok).toBe(true);
    expect(typeIn(s, 'B7', '99').ok).toBe(false);
    s.goTo('B2:B9');
    s.setValidation({ kind: 'whole', operator: 'lessThan', values: ['100'] });
    expect(s.validationEntries()).toHaveLength(1);
    expect(typeIn(s, 'B7', '99').ok).toBe(true);
    s.undo(); // the entry
    s.undo(); // the new rule
    expect(typeIn(s, 'B7', '99').ok).toBe(false);
  });

  test('the dialog reads the active cell’s rule in the student’s conventions', () => {
    const s = notes();
    s.goTo('B3');
    expect(s.validationFields()).toMatchObject({ kind: 'decimal', operator: 'between', values: ['0', '20'] });
    s.goTo('A3');
    expect(s.validationFields()).toBeUndefined();
  });

  test('disabled unless the exercise enables it', () => {
    const s = make({});
    expect(s.setValidation({ kind: 'list', source: 'A' })).toEqual({ ok: false, message: DISABLED_MESSAGE });
  });
});

describe('actions that would replace or move the validation are refused', () => {
  test('copy, paste, paste text, fill, sort, cut, insert', () => {
    const s = make({ validation: true, insertDelete: true, sort: true });
    typeIn(s, 'D2', '5');
    s.goTo('B2:B9');
    s.setValidation({ kind: 'decimal', operator: 'between', values: ['0', '20'] });
    s.goTo('D2');
    expect(s.copy().ok).toBe(true);
    s.goTo('B3');
    expect(s.paste()).toEqual({ ok: false, message: expect.stringMatching(/validation des données/) });
    expect(s.pasteText('7').ok).toBe(false);
    s.goTo('B2');
    expect(s.copy().ok).toBe(false);
    s.goTo('B2:B4');
    expect(s.fillDown().ok).toBe(false);
    s.goTo('D2');
    expect(s.cut().ok).toBe(false);
    s.goTo('11:11');
    expect(s.insertRows().ok).toBe(false);
  });
});
