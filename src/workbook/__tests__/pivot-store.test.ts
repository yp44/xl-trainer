/** PivotTables in the store: create, change, refresh, refusals, undo (docs/FONCTIONS.md §7.13). */
import { describe, expect, test } from 'vitest';
import { WorkbookStore } from '../store';
import { parseAddress } from '../../engine/address';
import { isEmpty } from '../../engine/values';

const make = (language: 'fr' | 'en' = 'fr') => {
  const s = new WorkbookStore({ rows: 20, cols: 10, language, features: { pivot: true, sort: true } });
  const data = [
    ['Région', 'Produit', 'Montant'],
    ['Sud', 'Stylo', '10'],
    ['Nord', 'Cahier', '20'],
    ['Sud', 'Cahier', '5'],
    ['Nord', 'Stylo', '3'],
  ];
  data.forEach((row, r) =>
    row.forEach((v, c) => {
      s.goTo(`${'ABC'[c]}${r + 1}`);
      s.commit(v);
    }),
  );
  return s;
};
const msg = (r: { ok: boolean; message?: string }) => (r.ok ? '' : (r.message ?? ''));
const val = (s: WorkbookStore, a: string) => s.wb.getValue(s.sheet, a);
const type = (s: WorkbookStore, a: string, raw: string) => {
  s.goTo(a);
  return s.commit(raw);
};
const SUM = { rows: 'Région', value: 'Montant', agg: 'sum' as const };

describe('PivotTables in the store', () => {
  test('create from the dialog fields, at an existing cell', () => {
    const s = make();
    s.goTo('B2');
    expect(s.tableDialogRange()).toBe('=$A$1:$C$5');
    expect(s.pivotSourceFields('=$A$1:$C$5')).toEqual(['Région', 'Produit', 'Montant']);
    expect(s.createPivot({ source: '=$A$1:$C$5', dest: '=$E$1', fields: SUM }).ok).toBe(true);
    expect(s.wb.pivots()).toMatchObject([
      { name: 'Tableau croisé dynamique1', area: { top: 0, left: 4, bottom: 3, right: 5 } },
    ]);
    expect(val(s, 'E1')).toBe('Étiquettes de lignes');
    expect(val(s, 'F1')).toBe('Somme de Montant');
    expect(val(s, 'E2')).toBe('Nord');
    expect(val(s, 'F2')).toBe(23);
    expect(val(s, 'E4')).toBe('Total général');
    expect(val(s, 'F4')).toBe(38);
    expect(s.pivotCellRole(parseAddress('E1')!)).toBe('header');
    expect(s.pivotCellRole(parseAddress('E4')!)).toBe('total');
    expect(s.pivotCellRole(parseAddress('E2')!)).toBeNull();
    // Undo and redo
    s.undo();
    expect(s.wb.pivots()).toEqual([]);
    expect(isEmpty(val(s, 'E1'))).toBe(true);
    s.redo();
    expect(val(s, 'F4')).toBe(38);
  });

  test('the PivotTable does not follow its source until refreshed', () => {
    const s = make();
    s.createPivot({ source: 'A1:C5', dest: 'E1', fields: SUM });
    type(s, 'C2', '100');
    expect(val(s, 'F3')).toBe(15);
    s.goTo('F3');
    expect(s.refreshPivot().ok).toBe(true);
    expect(val(s, 'F3')).toBe(105);
    // A row added below the source is not read (the source range is fixed)
    type(s, 'A6', 'Est');
    type(s, 'B6', 'Stylo');
    type(s, 'C6', '1');
    s.goTo('E1');
    s.refreshPivot();
    expect(val(s, 'E2')).toBe('Nord');
    expect(val(s, 'E4')).toBe('Total général');
  });

  test('changing the fields rewrites the cells, which may grow or shrink', () => {
    const s = make();
    s.createPivot({ source: 'A1:C5', dest: 'E1', fields: SUM });
    s.goTo('E2');
    expect(s.changePivot({ rows: 'Région', cols: 'Produit', value: 'Montant', agg: 'count' }).ok).toBe(true);
    expect(val(s, 'E1')).toBe('Nombre de Montant');
    expect(val(s, 'F1')).toBe('Étiquettes de colonnes');
    expect(val(s, 'F2')).toBe('Cahier');
    expect(val(s, 'H5')).toBe(4);
    s.goTo('E1');
    expect(s.changePivot(SUM).ok).toBe(true);
    expect(isEmpty(val(s, 'H5'))).toBe(true);
    expect(s.wb.pivots()[0]!.area).toMatchObject({ bottom: 3, right: 5 });
  });

  test('refusals', () => {
    const s = make();
    expect(s.createPivot({ source: 'A1:C5', dest: 'B3', fields: SUM }).ok).toBe(false);
    type(s, 'F3', 'x');
    expect(msg(s.createPivot({ source: 'A1:C5', dest: 'E1', fields: SUM }))).toMatch(/place/);
    type(s, 'F3', '');
    s.goTo('F3');
    s.clearSelection();
    expect(s.createPivot({ source: 'A1:C5', dest: 'E1:F2', fields: SUM }).ok).toBe(false);
    expect(s.createPivot({ source: 'Feuil2!A1:C5', dest: 'E1', fields: SUM }).ok).toBe(false);
    expect(msg(s.createPivot({ source: 'A1:C5', dest: 'E1', fields: { ...SUM, value: 'Produit' } }))).toMatch(
      /nombres/,
    );
    expect(s.createPivot({ source: 'A1:C5', dest: 'E1', fields: SUM }).ok).toBe(true);
    expect(msg(type(s, 'F2', '5'))).toMatch(/Impossible de modifier/);
    s.goTo('E2');
    expect(s.clearSelection().ok).toBe(false);
    expect(s.copy().ok).toBe(false);
    expect(s.pivotPointIssue({ top: 1, left: 5, bottom: 1, right: 5 })).toMatch(
      /LIREDONNEESTABCROISDYNAMIQUE/,
    );
    expect(s.pivotPointIssue({ top: 1, left: 2, bottom: 1, right: 2 })).toBeNull();
    s.goTo('A1');
    s.copy();
    s.goTo('E3');
    expect(s.paste().ok).toBe(false);
    s.goTo('A1:C5');
    expect(s.sort([{ col: 2, order: 'asc' }], { header: true }).ok).toBe(true);
    expect(
      s.sort([{ col: 0, order: 'asc' }], { header: true, area: { top: 0, left: 0, bottom: 4, right: 5 } }).ok,
    ).toBe(false);
    // A cell typed by hand that reads the PivotTable works
    expect(type(s, 'H1', '=F4*2').ok).toBe(true);
    expect(val(s, 'H1')).toBe(76);
  });

  test('dates in rows are refused (Excel would group them)', () => {
    const s = make();
    type(s, 'A2', '01/03/2026');
    expect(msg(s.createPivot({ source: 'A1:C5', dest: 'E1', fields: SUM }))).toMatch(/regroupé/);
  });

  test('English labels and name', () => {
    const s = make('en');
    s.createPivot({ source: 'A1:C5', dest: 'E1', fields: SUM });
    expect(val(s, 'E1')).toBe('Row Labels');
    expect(s.wb.pivots()[0]!.name).toBe('PivotTable1');
  });

  test('without the feature', () => {
    const s = new WorkbookStore({ rows: 5, cols: 5, language: 'fr' });
    expect(s.createPivot({ source: 'A1:B2', dest: 'D1', fields: SUM }).ok).toBe(false);
  });
});
