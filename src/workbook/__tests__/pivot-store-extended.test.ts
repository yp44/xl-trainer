/** Extended PivotTables in the store: table source, formats, filter area, display roles. */
import { describe, expect, test } from 'vitest';
import { WorkbookStore } from '../store';
import { parseAddress } from '../../engine/address';
import { isEmpty } from '../../engine/values';

const make = () => {
  const s = new WorkbookStore({
    rows: 30,
    cols: 12,
    language: 'fr',
    features: { pivot: true, tables: true },
  });
  [
    ['Région', 'Produit', 'Montant'],
    ['Sud', 'Stylo', '10'],
    ['Nord', 'Cahier', '20'],
    ['Sud', 'Cahier', '5'],
    ['Nord', 'Stylo', '3'],
  ].forEach((row, r) =>
    row.forEach((v, c) => {
      s.goTo(`${'ABC'[c]}${r + 1}`);
      s.commit(v);
    }),
  );
  return s;
};
const val = (s: WorkbookStore, a: string) => s.wb.getValue(s.sheet, a);
const type = (s: WorkbookStore, a: string, raw: string) => {
  s.goTo(a);
  return s.commit(raw);
};
const msg = (r: { ok: boolean; message?: string }) => (r.ok ? '' : (r.message ?? ''));
const SUM = { field: 'Montant', agg: 'sum' as const };
const at = (a: string) => parseAddress(a)!;

describe('extended PivotTables in the store', () => {
  test('a table as source: the dialog proposes it, a refresh reads its new rows', () => {
    const s = make();
    expect(s.createTable({ range: 'A1:C5', headers: true }).ok).toBe(true);
    s.goTo('B3');
    expect(s.pivotDialogSource()).toBe('Tableau1');
    expect(s.pivotSourceFields('Tableau1')).toEqual(['Région', 'Produit', 'Montant']);
    expect(
      s.createPivot({ source: 'tableau1', dest: 'F1', fields: { rows: ['Région'], cols: [], values: [SUM] } })
        .ok,
    ).toBe(true);
    expect(s.wb.pivots()[0]!.source.table).toBe('Tableau1');
    expect(val(s, 'G4')).toBe(38);
    // A row typed under the table joins it; the PivotTable reads it at the next refresh
    type(s, 'A6', 'Est');
    type(s, 'B6', 'Stylo');
    type(s, 'C6', '7');
    expect(s.wb.getTable('Tableau1')!.area.bottom).toBe(5);
    expect(s.pivotStale(s.wb.pivots()[0]!)).toBe(true);
    s.goTo('F2');
    expect(s.refreshPivot().ok).toBe(true);
    expect(val(s, 'F2')).toBe('Est');
    expect(val(s, 'G5')).toBe(45);
    expect(s.pivotStale(s.wb.pivots()[0]!)).toBe(false);
    // Renaming the table: the PivotTable follows
    s.goTo('A2');
    expect(s.renameTable('Ventes').ok).toBe(true);
    expect(s.wb.pivots()[0]!.source.table).toBe('Ventes');
    s.goTo('F2');
    expect(s.refreshPivot().ok).toBe(true);
  });

  test('a range that only touches a table is still refused', () => {
    const s = make();
    s.createTable({ range: 'A1:C5', headers: true });
    expect(
      msg(
        s.createPivot({ source: 'A1:C3', dest: 'F1', fields: { rows: ['Région'], cols: [], values: [SUM] } }),
      ),
    ).toMatch(/touche un tableau/);
  });

  test('% of the grand total writes percent cells; going back writes General', () => {
    const s = make();
    s.createPivot({
      source: 'A1:C5',
      dest: 'F1',
      fields: { rows: ['Région'], cols: [], values: [{ ...SUM, show: 'percentOfTotal' }] },
    });
    expect(s.wb.getCellAt(s.sheet, 1, 6)!.format).toBe('percent2');
    expect(s.wb.getCellAt(s.sheet, 1, 5)!.format).toBe('general');
    s.goTo('F2');
    s.changePivot({ rows: ['Région'], cols: [], values: [SUM] });
    expect(s.wb.getCellAt(s.sheet, 1, 6)!.format).toBe('general');
  });

  test('report filter: the table starts two rows lower; removing it moves it back', () => {
    const s = make();
    s.createPivot({ source: 'A1:C5', dest: 'F1', fields: { rows: ['Région'], cols: [], values: [SUM] } });
    s.goTo('F2');
    expect(
      s.changePivot({
        rows: ['Région'],
        cols: [],
        values: [SUM],
        filter: { field: 'Produit', items: ['Stylo'] },
      }).ok,
    ).toBe(true);
    expect(val(s, 'F1')).toBe('Produit');
    expect(val(s, 'G1')).toBe('Stylo');
    expect(isEmpty(val(s, 'F2'))).toBe(true);
    expect(val(s, 'F3')).toBe('Étiquettes de lignes');
    expect(val(s, 'G6')).toBe(13);
    expect(s.pivotCellRole(at('F1'))).toBe('filter');
    expect(s.pivotCellRole(at('F3'))).toBe('header');
    // Pointing the filter cell or a header gives a reference; a value gives GETPIVOTDATA
    const point = (a: string) =>
      s.pivotPointIssue({ top: at(a).row, left: at(a).col, bottom: at(a).row, right: at(a).col });
    expect(point('G1')).toBeNull();
    expect(point('G3')).toBeNull();
    expect(point('G4')).toMatch(/LIREDONNEESTABCROISDYNAMIQUE/);
    s.goTo('F3');
    s.changePivot({ rows: ['Région'], cols: [], values: [SUM] });
    expect(val(s, 'F1')).toBe('Étiquettes de lignes');
    expect(isEmpty(val(s, 'F6'))).toBe(true);
  });

  test('two row fields: outer items bold, inner items indented', () => {
    const s = make();
    s.createPivot({
      source: 'A1:C5',
      dest: 'F1',
      fields: { rows: ['Région', 'Produit'], cols: [], values: [SUM] },
    });
    expect(val(s, 'F2')).toBe('Nord');
    expect(val(s, 'G2')).toBe(23);
    expect(val(s, 'F3')).toBe('Cahier');
    expect(s.pivotCellRole(at('F2'))).toBe('outer');
    expect(s.pivotCellRole(at('F3'))).toBe('inner');
    expect(s.pivotCellRole(at('F8'))).toBe('total');
    expect(s.pivotItemsOf(s.wb.pivots()[0]!, 'produit')).toEqual(['Cahier', 'Stylo']);
  });

  test('undo restores the fields, the filter rows and the cells', () => {
    const s = make();
    s.createPivot({ source: 'A1:C5', dest: 'F1', fields: { rows: ['Région'], cols: [], values: [SUM] } });
    s.goTo('F2');
    s.changePivot({ rows: ['Région'], cols: [], values: [SUM], filter: { field: 'Produit' } });
    expect(val(s, 'G1')).toBe('(Tous)');
    s.undo();
    expect(val(s, 'F1')).toBe('Étiquettes de lignes');
    expect(s.wb.pivots()[0]!.fields.filter).toBeUndefined();
    expect(s.wb.pivots()[0]!.kinds[0]).toBe('header');
  });
});
