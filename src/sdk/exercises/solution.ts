/** Applies the official solution of an exercise to a sheet (docs/MODULE_SDK.md §6). */
import { formatArea, parseAddress, parseArea } from '../../engine/address';
import type { StoreResult, WorkbookStore } from '../../workbook/store';
import { applyCells } from '../sheet';
import type { SolutionAction } from './types';

export function applySolution(store: WorkbookStore, actions: SolutionAction[] | undefined): void {
  for (const a of actions ?? []) {
    if ('set' in a) applyCells(store.wb, store.mainSheet, a.set);
    else if ('type' in a) {
      if (store.sheet !== store.mainSheet) store.setSheet(store.mainSheet);
      for (const [addr, text] of Object.entries(a.type)) {
        expectOk(store.goTo(addr), `select ${addr}`);
        expectOk(store.commit(text), `type ${addr}`);
      }
    } else if ('select' in a) store.goTo(a.select);
    else if ('structure' in a) {
      expectOk(store.goTo(a.range), `select ${a.range}`);
      expectOk(store[a.structure](), a.structure);
    } else if ('columnWidth' in a) {
      expectOk(store.setColumnWidth(parseAddress(`${a.columnWidth}1`)!.col, a.px), 'columnWidth');
    } else if ('renameSheet' in a) {
      expectOk(store.renameSheet(a.renameSheet, a.to), 'renameSheet');
    } else if ('defineName' in a) {
      expectOk(store.defineName(a.defineName, a.refersTo), 'defineName');
    } else if ('conditional' in a) {
      if (store.sheet !== store.mainSheet) store.setSheet(store.mainSheet);
      expectOk(store.goTo(a.conditional.range), `select ${a.conditional.range}`);
      const { kind, values, style } = a.conditional;
      expectOk(store.addConditionalRule({ kind, values, style }, { canonical: true }), 'conditional');
    } else if ('validation' in a) {
      if (store.sheet !== store.mainSheet) store.setSheet(store.mainSheet);
      const { range, ...input } = a.validation;
      expectOk(store.goTo(range), `select ${range}`);
      expectOk(store.setValidation(input, { canonical: true }), 'validation');
    } else if ('moveRule' in a) {
      if (store.sheet !== store.mainSheet) store.setSheet(store.mainSheet);
      expectOk(store.moveConditionalRule(a.moveRule, a.delta), 'moveRule');
    } else if ('moveSheet' in a) {
      expectOk(store.moveSheet(a.moveSheet, a.index), 'moveSheet');
    } else if ('table' in a) {
      if (store.sheet !== store.mainSheet) store.setSheet(store.mainSheet);
      const { range, name } = a.table;
      expectOk(store.createTable({ range, headers: true, ...(name !== undefined ? { name } : {}) }), 'table');
    } else if ('pivot' in a) {
      if (store.sheet !== store.mainSheet) store.setSheet(store.mainSheet);
      const { source, dest, name, ...fields } = a.pivot;
      expectOk(store.createPivot({ source, dest, fields, ...(name !== undefined ? { name } : {}) }), 'pivot');
    } else if ('changePivot' in a) {
      if (store.sheet !== store.mainSheet) store.setSheet(store.mainSheet);
      expectOk(store.goTo(a.changePivot.at), `select ${a.changePivot.at}`);
      expectOk(store.changePivot(a.changePivot.fields), 'changePivot');
    } else if ('refreshPivot' in a) {
      if (store.sheet !== store.mainSheet) store.setSheet(store.mainSheet);
      expectOk(store.goTo(a.refreshPivot), `select ${a.refreshPivot}`);
      expectOk(store.refreshPivot(), 'refreshPivot');
    } else if ('renameTable' in a) {
      if (store.sheet !== store.mainSheet) store.setSheet(store.mainSheet);
      const t = store.wb.getTable(a.renameTable);
      if (!t) throw new Error(`Solution : tableau inconnu ${a.renameTable}`);
      expectOk(store.goTo(formatArea({ ...t.area, bottom: t.area.top, right: t.area.left })), 'select table');
      expectOk(store.renameTable(a.to), 'renameTable');
    } else {
      const area = parseArea(a.filter.range)!;
      const col = parseAddress(`${a.filter.column}1`)!.col - area.left;
      // Start from a clean filter on the solution range: a filter the student set on another
      // range or column must not combine with the solution.
      const f = store.filter;
      const same =
        f &&
        f.area.top === area.top &&
        f.area.left === area.left &&
        f.area.bottom === area.bottom &&
        f.area.right === area.right;
      if (f && !same) store.toggleFilter();
      if (!same) {
        store.selectArea(area);
        store.toggleFilter();
      } else {
        for (const k of [...f.columns.keys()]) if (k !== col) store.setColumnFilter(k, null);
      }
      store.setColumnFilter(col, a.filter.show);
    }
  }
}

function expectOk(r: StoreResult, what: string): void {
  if (!r.ok) throw new Error(`Solution : ${what} refusé (${r.message})`);
}
