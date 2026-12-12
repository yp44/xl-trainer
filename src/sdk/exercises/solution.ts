/** Applies the official solution of an exercise to a sheet (docs/MODULE_SDK.md §6). */
import { parseAddress, parseArea } from '../../engine/address';
import type { WorkbookStore } from '../../workbook/store';
import { applyCells } from '../sheet';
import type { SolutionAction } from './types';

export function applySolution(store: WorkbookStore, actions: SolutionAction[] | undefined): void {
  for (const a of actions ?? []) {
    if ('set' in a) applyCells(store.wb, store.sheet, a.set);
    else if ('select' in a) store.goTo(a.select);
    else {
      const area = parseArea(a.filter.range)!;
      const col = parseAddress(`${a.filter.column}1`)!.col - area.left;
      if (!store.filter) {
        store.selectArea(area);
        store.toggleFilter();
      }
      store.setColumnFilter(col, a.filter.show);
    }
  }
}
