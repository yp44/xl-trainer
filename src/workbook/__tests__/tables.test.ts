/** Tables in the store: creation, rename, calculated columns, expansion, refusals, undo. */
import { describe, expect, test } from 'vitest';
import { WorkbookStore } from '../store';
import { parseAddress } from '../../engine/address';

const make = (language: 'fr' | 'en' = 'fr') => {
  const s = new WorkbookStore({
    rows: 15,
    cols: 8,
    language,
    features: { tables: true, sort: true, filter: true },
  });
  const data = [
    ['Article', 'Qté', 'Prix', 'Montant'],
    ['Stylo', '3', '1,5'],
    ['Cahier', '2', '4'],
    ['Sac', '1', '30'],
  ];
  data.forEach((row, r) =>
    row.forEach((v, c) => {
      s.goTo(`${'ABCD'[c]}${r + 1}`);
      s.commit(language === 'en' ? v.replace(',', '.') : v);
    }),
  );
  return s;
};
const type = (s: WorkbookStore, a: string, raw: string) => {
  s.goTo(a);
  return s.commit(raw);
};
const val = (s: WorkbookStore, a: string) => s.wb.getValue(s.sheet, a);
const table = (s: WorkbookStore) => s.wb.tables()[0]!;

describe('creating a table', () => {
  test('from the current region, named Tableau1 (Table1 in English)', () => {
    const s = make();
    s.goTo('B2');
    expect(s.tableDialogRange()).toBe('=$A$1:$D$4');
    expect(s.createTable({ range: '=$A$1:$D$4', headers: true }).ok).toBe(true);
    expect(table(s)).toMatchObject({ name: 'Tableau1', area: { top: 0, left: 0, bottom: 3, right: 3 } });
    const e = make('en');
    expect(e.createTable({ range: 'A1:D4', headers: true }).ok).toBe(true);
    expect(table(e).name).toBe('Table1');
    // Undoable
    expect(s.undo()).toBe(true);
    expect(s.wb.tables()).toEqual([]);
  });

  test('refusals: no headers, header problems, formulas, overlap, one row', () => {
    const s = make();
    expect(s.createTable({ range: 'A1:D4', headers: false }).ok).toBe(false);
    expect(s.createTable({ range: 'A1:D1', headers: true }).ok).toBe(false);
    expect(s.createTable({ range: 'A2:D4', headers: true }).ok).toBe(false); // numbers as headers
    expect(s.createTable({ range: 'A1:E4', headers: true }).ok).toBe(false); // empty header
    type(s, 'D2', '=B2*C2');
    expect(s.createTable({ range: 'A1:D4', headers: true }).ok).toBe(false);
    s.undo();
    type(s, 'C1', 'qté');
    expect(s.createTable({ range: 'A1:D4', headers: true })).toMatchObject({
      ok: false,
      message: /différent/,
    });
    type(s, 'C1', 'Prix (€)');
    expect(s.createTable({ range: 'A1:D4', headers: true })).toMatchObject({ ok: false, message: /lettres/ });
    type(s, 'C1', 'Prix HT');
    expect(s.createTable({ range: 'A1:D4', headers: true }).ok).toBe(true);
    expect(s.createTable({ range: 'D1:F4', headers: true }).ok).toBe(false);
  });

  test('renaming the table: rules of names, formulas follow', () => {
    const s = make();
    s.createTable({ range: 'A1:D4', headers: true });
    type(s, 'F1', '=SOMME(Tableau1[Qté])');
    s.goTo('B2');
    expect(s.renameTable('Ventes 2026').ok).toBe(false);
    expect(s.renameTable('A1').ok).toBe(false);
    expect(s.renameTable('Ventes').ok).toBe(true);
    expect(s.wb.getFormula(s.sheet, 'F1', 'fr')).toBe('=SOMME(Ventes[Qté])');
    expect(val(s, 'F1')).toBe(6);
    s.goTo('F1');
    expect(s.renameTable('Autre').ok).toBe(false);
  });
});

describe('formulas in a table', () => {
  const ready = () => {
    const s = make();
    s.createTable({ range: 'A1:D4', headers: true });
    return s;
  };

  test('a formula in an empty column fills the column (calculated column), undone in two steps', () => {
    const s = ready();
    expect(type(s, 'D2', '=[@Qté]*[@Prix]').ok).toBe(true);
    expect([val(s, 'D2'), val(s, 'D3'), val(s, 'D4')]).toEqual([4.5, 8, 30]);
    expect(s.wb.getFormula(s.sheet, 'D4', 'fr')).toBe('=[@Qté]*[@Prix]');
    s.undo();
    expect(val(s, 'D3')).not.toBe(8);
    expect(val(s, 'D2')).toBe(4.5);
    s.undo();
    expect(s.wb.getCellAt(s.sheet, 1, 3)).toBeUndefined();
  });

  test('A1 references are shifted like a fill', () => {
    const s = ready();
    type(s, 'D3', '=B3*C3');
    expect(s.wb.getFormula(s.sheet, 'D2', 'fr')).toBe('=B2*C2');
    expect(val(s, 'D4')).toBe(30);
  });

  test('a formula in a column that has data stays in its cell', () => {
    const s = ready();
    type(s, 'C2', '=2*0,75');
    expect(val(s, 'C2')).toBe(1.5);
    expect(val(s, 'C3')).toBe(4);
  });

  test('editing the formula of a calculated column changes the whole column; a value is refused', () => {
    const s = ready();
    type(s, 'D2', '=[@Qté]*[@Prix]');
    expect(type(s, 'D3', '=[@Qté]*[@Prix]*2').ok).toBe(true);
    expect([val(s, 'D2'), val(s, 'D4')]).toEqual([9, 60]);
    expect(type(s, 'D3', '12').ok).toBe(false);
    s.goTo('D3');
    expect(s.clearSelection().ok).toBe(false);
  });

  test('structured references must exist', () => {
    const s = ready();
    expect(type(s, 'F1', '=SOMME(Tableau2[Qté])')).toMatchObject({ ok: false, message: /tableau n’existe/ });
    expect(type(s, 'F1', '=SOMME(Tableau1[Poids])')).toMatchObject({ ok: false, message: /colonne/ });
    expect(type(s, 'F1', '=SOMME([Qté])')).toMatchObject({ ok: false, message: /Tableau1\[Montant\]/ });
    expect(type(s, 'F3', '=Tableau1[@Prix]').ok).toBe(true);
    expect(val(s, 'F3')).toBe(4);
  });

  test('renaming a header renames the column in the formulas', () => {
    const s = ready();
    type(s, 'D2', '=[@Qté]*[@Prix]');
    type(s, 'F1', '=SOMME(Tableau1[Montant])');
    expect(type(s, 'B1', 'Quantité').ok).toBe(true);
    expect(s.wb.getFormula(s.sheet, 'D3', 'fr')).toBe('=[@Quantité]*[@Prix]');
    expect(type(s, 'B1', 'prix').ok).toBe(false);
    expect(type(s, 'B1', '').ok).toBe(false);
    expect(type(s, 'B1', '2026').ok).toBe(false);
    expect(val(s, 'F1')).toBe(42.5);
  });
});

describe('automatic expansion', () => {
  const ready = () => {
    const s = make();
    s.createTable({ range: 'A1:D4', headers: true });
    type(s, 'D2', '=[@Qté]*[@Prix]');
    type(s, 'F1', '=SOMME(Tableau1[Montant])');
    return s;
  };

  test('a value typed below adds a row; calculated columns are filled; two undo steps', () => {
    const s = ready();
    expect(type(s, 'A5', 'Gomme').ok).toBe(true);
    expect(table(s).area.bottom).toBe(4);
    expect(s.wb.getFormula(s.sheet, 'D5', 'fr')).toBe('=[@Qté]*[@Prix]');
    type(s, 'B5', '4');
    type(s, 'C5', '0,5');
    expect(val(s, 'D5')).toBe(2);
    expect(val(s, 'F1')).toBe(44.5);
    s.undo();
    s.undo();
    s.undo();
    expect(table(s).area.bottom).toBe(3);
    expect(val(s, 'A5')).toBe('Gomme');
  });

  test('typing in the calculated column below the table is refused', () => {
    const s = ready();
    expect(type(s, 'D5', '5').ok).toBe(false);
  });

  test('a header typed on the right adds a column', () => {
    const s = ready();
    expect(type(s, 'E1', 'Remise').ok).toBe(true);
    expect(table(s).area.right).toBe(4);
    expect(type(s, 'E2', '=[@Montant]*0,1').ok).toBe(true);
    expect(val(s, 'E4')).toBe(3);
  });

  test('a value typed right of the data adds a column named Colonne1', () => {
    const s = ready();
    type(s, 'E3', 'x');
    expect(table(s).area.right).toBe(4);
    expect(val(s, 'E1')).toBe('Colonne1');
  });
});

describe('refused around tables', () => {
  test('sort, filter, copy, paste, fill, structure, cut, conditional formatting, validation', () => {
    const s = make();
    s.createTable({ range: 'A1:D4', headers: true });
    s.goTo('A2:D4');
    expect(s.copy().ok).toBe(false);
    s.goTo('B2');
    expect(s.toggleFilter().ok).toBe(false);
    expect(s.sort([{ col: 1, order: 'asc' }], { header: true }).ok).toBe(false);
    s.goTo('F1');
    type(s, 'F1', '=SOMME(Tableau1[Qté])');
    s.goTo('F1');
    expect(s.fill({ top: 0, left: 5, bottom: 0, right: 6 }).ok).toBe(false);
  });

  test('the Name Box selects the data of a table', () => {
    const s = make();
    s.createTable({ range: 'A1:D4', headers: true });
    s.goTo('H10');
    expect(s.goTo('Tableau1').ok).toBe(true);
    expect(s.rangeText()).toBe('A2:D4');
  });

  test('clicking while typing a formula inserts a structured reference', () => {
    const s = make();
    s.createTable({ range: 'A1:D4', headers: true });
    expect(s.pointText({ row: 2, col: 3 }, { top: 2, left: 1, bottom: 2, right: 1 })).toBe('[@Qté]');
    expect(s.pointText({ row: 0, col: 6 }, { top: 1, left: 2, bottom: 3, right: 2 })).toBe('Tableau1[Prix]');
    expect(s.pointText({ row: 2, col: 6 }, { top: 2, left: 2, bottom: 2, right: 2 })).toBe('Tableau1[@Prix]');
    expect(s.pointText({ row: 2, col: 3 }, { top: 1, left: 2, bottom: 2, right: 2 })).toBeNull();
  });
});

describe('after the code review', () => {
  const withCalc = () => {
    const s = make();
    s.createTable({ range: 'A1:D4', headers: true, name: 'Ventes' });
    type(s, 'D2', '=[@Qté]*[@Prix]');
    return s;
  };

  test('renaming a table renames its bare name and the calculated column formulas', () => {
    const s = withCalc();
    type(s, 'F1', '=LIGNES(Ventes)');
    s.goTo('A2');
    expect(s.renameTable('Stock').ok).toBe(true);
    expect(s.editText(parseAddress('F1')!)).toBe('=LIGNES(Stock)');
    expect(val(s, 'F1')).toBe(3);
  });

  test('renaming a column updates the calculated column used when the table grows', () => {
    const s = withCalc();
    expect(type(s, 'B1', 'Quantité').ok).toBe(true);
    expect(s.editText(parseAddress('D2')!)).toBe('=[@Quantité]*[@Prix]');
    type(s, 'A5', 'Gomme');
    type(s, 'B5', '4');
    type(s, 'C5', '2');
    expect(s.editText(parseAddress('D5')!)).toBe('=[@Quantité]*[@Prix]');
    expect(val(s, 'D5')).toBe(8);
    // Undo and redo of the column rename
    const t = withCalc();
    type(t, 'B1', 'Quantité');
    t.undo();
    expect(t.editText(parseAddress('D2')!)).toBe('=[@Qté]*[@Prix]');
    t.redo();
    expect(t.editText(parseAddress('D2')!)).toBe('=[@Quantité]*[@Prix]');
  });

  test('structured references are refused when the workbook has no table', () => {
    const s = make();
    expect(type(s, 'F1', '=SOMME(Ventes[Montant])').ok).toBe(false);
    expect(type(s, 'F1', '=[@Prix]').ok).toBe(false);
  });

  test('a dynamic array cannot spill in a table', () => {
    const s = withCalc();
    expect(type(s, 'F1', '=SEQUENCE(3)').ok).toBe(true);
    expect(val(s, 'F2')).toBe(2);
    const t = make();
    t.createTable({ range: 'A1:D4', headers: true });
    expect(type(t, 'D3', '=SEQUENCE(2)').ok).toBe(true);
    expect(t.cellInfo(parseAddress('D3')!).display).toBe('#PROPAGATION!');
    expect(t.cellInfo(parseAddress('D4')!).display).toBe('#PROPAGATION!');
  });

  test('pastes and Ctrl+Entrée just below or right of a table are refused', () => {
    const s = withCalc();
    s.goTo('G1');
    s.copy();
    s.goTo('A5');
    expect(s.paste().ok).toBe(false);
    s.goTo('E2');
    expect(s.paste().ok).toBe(false);
    s.goTo('G5');
    expect(s.paste().ok).toBe(true);
    s.selectArea({ top: 4, left: 0, bottom: 5, right: 0 });
    expect(s.commit('x', { all: true }).ok).toBe(false);
  });

  test('a formula typed just right of a table becomes a calculated column', () => {
    const s = withCalc();
    expect(type(s, 'E3', '=[@Prix]*2').ok).toBe(true);
    expect(table(s).area.right).toBe(4);
    expect(s.editText(parseAddress('E1')!)).toBe('Colonne1');
    expect(val(s, 'E2')).toBe(3);
    expect(val(s, 'E4')).toBe(60);
  });

  test('a table name is refused in a rule of another sheet', () => {
    const s = new WorkbookStore({
      rows: 10,
      cols: 5,
      language: 'fr',
      features: { tables: true, conditional: true, validation: true, sheets: true },
    });
    type(s, 'A1', 'X');
    type(s, 'A2', '1');
    s.createTable({ range: 'A1:A2', headers: true, name: 'T' });
    s.addSheet();
    s.goTo('B2');
    expect(s.addConditionalRule({ kind: 'formula', values: ['=LIGNES(T)>0'], style: 'rougeClair' }).ok).toBe(
      false,
    );
    expect(s.setValidation({ kind: 'whole', operator: 'lessThan', values: ['=LIGNES(T)'] }).ok).toBe(false);
  });
});
