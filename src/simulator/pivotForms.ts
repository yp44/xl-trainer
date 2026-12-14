/** Conversions between the fields of a PivotTable and the values of its dialogs. */
import { valueCaptions, type PivotFields, type PivotItem, type PivotSort } from '../workbook/pivot';
import type { PivotDef } from '../workbook/workbook';
import type { WorkbookStore } from '../workbook/store';
import { formatValue } from '../engine/numberFormat';
import {
  emptyValueSlot,
  type PivotDialogValue,
  type PivotFilterField,
  type PivotFilterValue,
} from './Dialogs';

export function pivotDialogInitial(store: WorkbookStore, p?: PivotDef): PivotDialogValue {
  if (!p)
    return {
      source: store.pivotDialogSource(),
      dest: '',
      rows: ['', ''],
      cols: '',
      filter: '',
      values: [emptyValueSlot(), emptyValueSlot(), emptyValueSlot()],
    };
  const slot = (i: number) => {
    const v = p.fields.values[i];
    return v ? { field: v.field, agg: v.agg, show: v.show ?? ('' as const) } : emptyValueSlot();
  };
  return {
    source: '',
    dest: '',
    rows: [p.fields.rows[0] ?? '', p.fields.rows[1] ?? ''],
    cols: p.fields.cols[0] ?? '',
    filter: p.fields.filter?.field ?? '',
    values: [slot(0), slot(1), slot(2)],
  };
}

const up = (s: string) => s.trim().toUpperCase();

/** Fields chosen in the dialog; filters and sorts of the fields that stay are kept. */
export function pivotFieldsFromDialog(v: PivotDialogValue, old?: PivotFields): PivotFields | string {
  const rows = v.rows.filter((r) => r !== '');
  const values = v.values
    .filter((s) => s.field !== '')
    .map((s) => ({ field: s.field, agg: s.agg, ...(s.show ? { show: s.show } : {}) }));
  if (!v.rows[0] || !values.length) return 'Choisis un champ pour les lignes et un pour les valeurs.';
  const cols = v.cols ? [v.cols] : [];
  const axes = [...rows, ...cols].map(up);
  const filter = v.filter
    ? old?.filter && up(old.filter.field) === up(v.filter)
      ? old.filter
      : { field: v.filter }
    : undefined;
  const hidden = old?.hidden?.filter((h) => axes.includes(up(h.field)));
  // A sort by a value field follows that field to its new place, and goes with it
  const sameValue = (a: PivotFields['values'][number], b: PivotFields['values'][number]) =>
    up(a.field) === up(b.field) && a.agg === b.agg && (a.show ?? '') === (b.show ?? '');
  const sort = old?.sort
    ?.filter((s) => axes.includes(up(s.field)))
    .flatMap((s) => {
      if (s.by === undefined) return [s];
      const was = old.values[s.by];
      const by = was ? values.findIndex((v) => sameValue(v, was)) : -1;
      return by < 0 ? [] : [{ ...s, by }];
    });
  return {
    rows,
    cols,
    values,
    ...(filter ? { filter } : {}),
    ...(hidden?.length ? { hidden } : {}),
    ...(sort?.length ? { sort } : {}),
  };
}

/** Items as the grid shows them (numbers in the conventions of the language). */
const withLabels = (store: WorkbookStore, f: Omit<PivotFilterField, 'labels'>): PivotFilterField => ({
  ...f,
  labels: f.items.map((it) => (typeof it === 'number' ? formatValue(it, 'general', store.language) : it)),
});

export function pivotFilterFields(store: WorkbookStore, p: PivotDef): PivotFilterField[] {
  const out: PivotFilterField[] = [];
  if (p.fields.filter)
    out.push(
      withLabels(store, {
        field: p.fields.filter.field,
        area: 'filter',
        items: store.pivotItemsOf(p, p.fields.filter.field),
      }),
    );
  for (const f of [...p.fields.rows, ...p.fields.cols])
    out.push(withLabels(store, { field: f, area: 'axis', items: store.pivotItemsOf(p, f) }));
  return out;
}

export function pivotFilterInitial(store: WorkbookStore, p: PivotDef): PivotFilterValue {
  const shown: Record<string, PivotItem[]> = {};
  const sort: Record<string, string> = {};
  const has = (list: PivotItem[] | undefined, it: PivotItem) =>
    !!list?.some((x) => (typeof x === 'string' && typeof it === 'string' ? up(x) === up(it) : x === it));
  for (const f of pivotFilterFields(store, p)) {
    if (f.area === 'filter') {
      const items = p.fields.filter?.items;
      shown[f.field] = items ? f.items.filter((it) => has(items, it)) : [...f.items];
    } else {
      const hidden = p.fields.hidden?.find((h) => up(h.field) === up(f.field))?.items;
      shown[f.field] = f.items.filter((it) => !has(hidden, it));
      const s = p.fields.sort?.find((x) => up(x.field) === up(f.field));
      sort[f.field] = s ? (s.by !== undefined ? `${s.order}:${s.by}` : s.order) : 'asc';
    }
  }
  return { shown, sort };
}

export const pivotValueCaptions = (store: WorkbookStore, p: PivotDef): string[] =>
  valueCaptions(p.fields.values, store.language);

export function pivotFieldsFromFilter(
  store: WorkbookStore,
  p: PivotDef,
  v: PivotFilterValue,
): PivotFields | string {
  const fields: PivotFields = { ...p.fields };
  const hidden: { field: string; items: PivotItem[] }[] = [];
  for (const f of pivotFilterFields(store, p)) {
    const shown = v.shown[f.field] ?? [];
    if (!shown.length) return `Coche au moins un élément de ${f.field}.`;
    if (f.area === 'filter')
      fields.filter = {
        field: f.field,
        ...(shown.length < f.items.length ? { items: shown } : {}),
      };
    else if (shown.length < f.items.length)
      hidden.push({ field: f.field, items: f.items.filter((it) => !shown.includes(it)) });
  }
  if (hidden.length) fields.hidden = hidden;
  else delete fields.hidden;
  const sort: PivotSort[] = [];
  for (const [field, s] of Object.entries(v.sort)) {
    if (s === 'asc') continue;
    const [order, by] = s.split(':') as ['asc' | 'desc', string | undefined];
    sort.push({ field, order, ...(by !== undefined ? { by: Number(by) } : {}) });
  }
  if (sort.length) fields.sort = sort;
  else delete fields.sort;
  return fields;
}
