/**
 * PivotTables (docs/FONCTIONS.md §7.13): one or two row fields, an optional column field, one to
 * three value fields (Somme, Nombre, Moyenne, Max, Min, optionally shown as % of the grand total),
 * a report filter, item filters and sorting, in Excel's default compact layout with grand totals.
 * Everything else is refused before a PivotTable is built.
 */
import { compareSortValues } from './sortOrder';
import { EMPTY, err, ExcelError, isEmpty, type Scalar } from '../engine/values';
import type { Locale } from '../engine/locale/locale';

export type PivotAgg = 'sum' | 'count' | 'average' | 'max' | 'min';
export const PIVOT_AGGS: readonly PivotAgg[] = ['sum', 'count', 'average', 'max', 'min'];
/** An item of a row, column or filter field: a text or a number of the source. */
export type PivotItem = string | number;

export interface PivotValueField {
  /** Header of the summarized field. */
  field: string;
  agg: PivotAgg;
  /** Afficher les valeurs : % du total général. */
  show?: 'percentOfTotal';
}

export interface PivotSort {
  /** A row or column field. */
  field: string;
  order: 'asc' | 'desc';
  /** Sorts by this value field (index in `values`) instead of the labels. */
  by?: number;
}

export interface PivotFields {
  /** Headers of the fields shown in rows, outer first (1 or 2). */
  rows: string[];
  /** Header of the field shown in columns (0 or 1). */
  cols: string[];
  /** 1 to 3 value fields; more than one only without a column field. */
  values: PivotValueField[];
  /** Report filter: the items kept, all of them when `items` is left out. */
  filter?: { field: string; items?: PivotItem[] };
  /** Items unchecked in the filter of a row or column field. */
  hidden?: { field: string; items: PivotItem[] }[];
  sort?: PivotSort[];
}

/** The first form of the fields (one field per area, Somme or Nombre), still read everywhere. */
export interface LegacyPivotFields {
  rows: string;
  cols?: string;
  value: string;
  agg: 'sum' | 'count';
}

export type PivotFieldsInput = PivotFields | LegacyPivotFields;

export function normalizePivotFields(f: PivotFieldsInput): PivotFields {
  if (typeof f.rows === 'string') {
    const l = f as LegacyPivotFields;
    return {
      rows: [l.rows],
      cols: l.cols !== undefined ? [l.cols] : [],
      values: [{ field: l.value, agg: l.agg }],
    };
  }
  return copyPivotFields(f as PivotFields);
}

export function copyPivotFields(f: PivotFields): PivotFields {
  return {
    rows: [...f.rows],
    cols: [...f.cols],
    values: f.values.map((v) => ({ ...v })),
    ...(f.filter
      ? { filter: { field: f.filter.field, ...(f.filter.items ? { items: [...f.filter.items] } : {}) } }
      : {}),
    ...(f.hidden ? { hidden: f.hidden.map((h) => ({ field: h.field, items: [...h.items] })) } : {}),
    ...(f.sort ? { sort: f.sort.map((x) => ({ ...x })) } : {}),
  };
}

/**
 * Fields after a refresh: unchecked items and filter items that the source no longer has are
 * dropped; a report filter left with no item shows everything again (docs/FONCTIONS.md §8 n° 75).
 */
export function prunePivotItems(f: PivotFields, data: Scalar[][]): PivotFields {
  const head = data[0] ?? [];
  const col = (name: string) =>
    head.findIndex((h) => typeof h === 'string' && h.trim().toUpperCase() === name.trim().toUpperCase());
  const has = (field: string, it: PivotItem) => {
    const c = col(field);
    return c >= 0 && data.slice(1).some((r) => sameItem(r[c]!, it));
  };
  const out = copyPivotFields(f);
  if (out.hidden) {
    out.hidden = out.hidden
      .map((h) => ({ field: h.field, items: h.items.filter((it) => has(h.field, it)) }))
      .filter((h) => h.items.length);
    if (!out.hidden.length) delete out.hidden;
  }
  if (out.filter?.items) {
    const field = out.filter.field;
    const items = out.filter.items.filter((it) => has(field, it));
    out.filter = { field, ...(items.length ? { items } : {}) };
  }
  return out;
}

/** Same item: texts without case (items that differ by case only are refused). */
export const sameItem = (a: Scalar, b: Scalar): boolean =>
  typeof a === 'string' ? typeof b === 'string' && a.toUpperCase() === b.toUpperCase() : a === b;

const LABELS = {
  fr: {
    rows: 'Étiquettes de lignes',
    cols: 'Étiquettes de colonnes',
    total: 'Total général',
    all: '(Tous)',
    multiple: '(Plusieurs éléments)',
    sum: 'Somme de',
    count: 'Nombre de',
    average: 'Moyenne de',
    max: 'Max de',
    min: 'Min de',
  },
  en: {
    rows: 'Row Labels',
    cols: 'Column Labels',
    total: 'Grand Total',
    all: '(All)',
    multiple: '(Multiple Items)',
    sum: 'Sum of',
    count: 'Count of',
    average: 'Average of',
    max: 'Max of',
    min: 'Min of',
  },
} as const;

/** Names of the summary functions in the dialog (« Synthèse des valeurs par »). */
export const AGG_NAMES: Record<PivotAgg, string> = {
  sum: 'Somme',
  count: 'Nombre',
  average: 'Moyenne',
  max: 'Max',
  min: 'Min',
};

/**
 * What a PivotTable read from its source the last time it was created or refreshed (Excel's
 * pivot cache): changing its fields uses this copy, not the cells of the source.
 */
export interface PivotCache {
  data: Scalar[][];
  /** Columns of the source holding date-formatted cells. */
  dates: boolean[];
}

export const copyPivotCache = (c: PivotCache): PivotCache => ({
  data: c.data.map((r) => [...r]),
  dates: [...c.dates],
});

type CacheJsonValue = number | string | boolean | null | { e: string };

/** JSON form of a cache (errors and empty cells have no JSON form of their own). */
export function pivotCacheToJson(c: PivotCache): { data: CacheJsonValue[][]; dates: boolean[] } {
  return {
    data: c.data.map((r) =>
      r.map((v) =>
        isEmpty(v) ? null : v instanceof ExcelError ? { e: v.code } : (v as number | string | boolean),
      ),
    ),
    dates: [...c.dates],
  };
}

const CODES = ['DIV0', 'NA', 'NAME', 'VALUE', 'REF', 'NUM', 'NULL', 'SPILL', 'CALC'] as const;

export function pivotCacheFromJson(j: { data: CacheJsonValue[][]; dates: boolean[] }): PivotCache | null {
  const data: Scalar[][] = [];
  for (const r of j.data) {
    const row: Scalar[] = [];
    for (const v of r) {
      if (v === null) row.push(EMPTY);
      else if (typeof v === 'object') {
        const code = CODES.find((c) => c === v.e);
        if (!code) return null;
        row.push(new ExcelError(code));
      } else row.push(v);
    }
    data.push(row);
  }
  return { data, dates: [...j.dates] };
}

/** Same values (errors by code), for telling that the source changed since the cache was taken. */
export function sameCache(a: PivotCache, b: PivotCache): boolean {
  const eq = (x: Scalar, y: Scalar) =>
    x instanceof ExcelError
      ? y instanceof ExcelError && x.code === y.code
      : isEmpty(x)
        ? isEmpty(y)
        : x === y;
  return (
    a.data.length === b.data.length &&
    a.data.every((r, i) => r.length === b.data[i]!.length && r.every((v, j) => eq(v, b.data[i]![j]!))) &&
    a.dates.length === b.dates.length &&
    a.dates.every((d, i) => d === b.dates[i])
  );
}

export const pivotLabels = (lang: Locale) => LABELS[lang];

/** Name of a value field as Excel writes it: « Somme de Montant ». */
export const valueCaption = (v: PivotValueField, lang: Locale): string => `${LABELS[lang][v.agg]} ${v.field}`;

/** Names of all the value fields: a name used twice gets a number, as in Excel (« Somme de Montant2 »). */
export function valueCaptions(values: PivotValueField[], lang: Locale): string[] {
  const out: string[] = [];
  for (const v of values) {
    const base = valueCaption(v, lang);
    let name = base;
    for (let n = 2; out.some((c) => c.toUpperCase() === name.toUpperCase()); n++) name = `${base}${n}`;
    out.push(name);
  }
  return out;
}

const collator = new Intl.Collator('fr', { sensitivity: 'accent' });
const same = (a: string, b: string) => a.trim().toUpperCase() === b.trim().toUpperCase();

export const PIVOT_MSG = {
  noRows: 'La source ne contient aucune ligne de données sous les en-têtes.',
  headers: 'Les en-têtes de la source doivent être des textes, tous différents.',
  unknown: (f: string) => `La source n’a pas de colonne « ${f} ».`,
  twice: 'Un même champ ne peut être qu’une fois en lignes, en colonnes ou en filtre.',
  counts:
    'Le simulateur propose un ou deux champs en lignes, au plus un champ en colonnes et un à trois champs en valeurs.',
  valuesCols:
    'Plusieurs champs en valeurs avec un champ en colonnes ne sont pas disponibles dans le simulateur.',
  blank: (f: string) =>
    `La colonne « ${f} » contient des cellules vides : ce cas n’est pas disponible dans le simulateur.`,
  kind: (f: string) =>
    `La colonne « ${f} » doit contenir du texte ou des nombres (pas de VRAI, FAUX ni d’erreur) dans le simulateur.`,
  numbers: (f: string, agg: PivotAgg) =>
    `Pour ${agg === 'sum' ? 'une somme' : agg === 'average' ? 'une moyenne' : `le ${AGG_NAMES[agg]}`}, la colonne « ${f} » ne doit contenir que des nombres.`,
  cased: (f: string) =>
    `La colonne « ${f} » contient deux éléments qui ne diffèrent que par les majuscules : ce cas n’est pas disponible dans le simulateur.`,
  sortField: (f: string) => `Le champ « ${f} » n’est ni en lignes ni en colonnes : il ne peut pas être trié.`,
  sortValue: 'Ce tri porte sur un champ de valeurs qui n’existe pas.',
  hiddenField: (f: string) =>
    `Le champ « ${f} » n’est ni en lignes ni en colonnes : ses éléments ne peuvent pas être masqués.`,
  noItem: (f: string, it: PivotItem) => `Le champ « ${f} » n’a pas d’élément « ${it} ».`,
  filterEmpty: 'Choisis au moins un élément pour le filtre.',
  noMatch:
    'Aucune ligne de la source ne correspond aux filtres : ce cas n’est pas disponible dans le simulateur.',
};

/** What a row of the PivotTable holds, top to bottom. */
export type PivotRowKind = 'filter' | 'gap' | 'header' | 'outer' | 'item' | 'inner' | 'total';

export interface PivotBuild {
  ok: true;
  grid: Scalar[][];
  kinds: PivotRowKind[];
  /** Number formats written by the PivotTable (« % du total général »: percent2), by cell. */
  formats: (string | null)[][];
  /** First row and first column of the values (offsets in the grid). */
  dataTop: number;
}

/** The grid of the PivotTable (top-left cell first), or why it cannot be built. */
export function buildPivot(
  data: Scalar[][],
  input: PivotFieldsInput,
  lang: Locale,
): PivotBuild | { ok: false; message: string } {
  const f = normalizePivotFields(input);
  const fail = (message: string) => ({ ok: false as const, message });
  const [head, ...source] = data;
  if (!head) return fail(PIVOT_MSG.noRows);
  const headers = head.map((h) => (typeof h === 'string' ? h.trim() : ''));
  if (headers.some((h, i) => !h || headers.findIndex((x) => same(x, h)) !== i))
    return fail(PIVOT_MSG.headers);
  if (!source.length) return fail(PIVOT_MSG.noRows);
  if (
    f.rows.length < 1 ||
    f.rows.length > 2 ||
    f.cols.length > 1 ||
    f.values.length < 1 ||
    f.values.length > 3
  )
    return fail(PIVOT_MSG.counts);
  if (f.values.length > 1 && f.cols.length) return fail(PIVOT_MSG.valuesCols);
  const col = (name: string) => headers.findIndex((h) => same(h, name));
  const labelFields = [...f.rows, ...f.cols, ...(f.filter ? [f.filter.field] : [])];
  const used = [...labelFields, ...f.values.map((v) => v.field)];
  for (const name of used) if (col(name) < 0) return fail(PIVOT_MSG.unknown(name));
  if (labelFields.some((x, i) => labelFields.findIndex((y) => same(x, y)) !== i))
    return fail(PIVOT_MSG.twice);
  for (const name of used) {
    const c = col(name);
    for (const r of source) {
      const v = r[c] ?? EMPTY;
      if (isEmpty(v) || v === '') return fail(PIVOT_MSG.blank(headers[c]!));
      if (typeof v === 'boolean' || v instanceof ExcelError) return fail(PIVOT_MSG.kind(headers[c]!));
    }
  }
  for (const v of f.values) {
    const c = col(v.field);
    if (v.agg !== 'count' && source.some((r) => typeof r[c] !== 'number'))
      return fail(PIVOT_MSG.numbers(headers[c]!, v.agg));
  }
  /** Distinct items of a column, in the order of Excel (ascending labels). */
  const distinct = (c: number, recs: Scalar[][]): Scalar[] => {
    const items: Scalar[] = [];
    for (const r of recs) if (!items.some((x) => sameItem(x, r[c]!))) items.push(r[c]!);
    return items.sort((a, b) => compareSortValues(a, b, false, collator));
  };
  for (const name of labelFields) {
    const c = col(name);
    const seen = new Map<string, string>();
    for (const r of source) {
      const v = r[c];
      if (typeof v !== 'string') continue;
      const k = v.toUpperCase();
      const first = seen.get(k);
      if (first === undefined) seen.set(k, v);
      else if (first !== v) return fail(PIVOT_MSG.cased(headers[c]!));
    }
  }

  const checkItems = (field: string, items: PivotItem[]) => {
    const c = col(field);
    for (const it of items)
      if (!source.some((r) => sameItem(r[c]!, it))) return PIVOT_MSG.noItem(headers[c]!, it);
    return null;
  };
  const inAxes = (field: string) => [...f.rows, ...f.cols].some((x) => same(x, field));
  for (const h of f.hidden ?? []) {
    if (!inAxes(h.field)) return fail(PIVOT_MSG.hiddenField(h.field));
    const issue = checkItems(h.field, h.items);
    if (issue) return fail(issue);
  }
  if (f.filter?.items) {
    if (!f.filter.items.length) return fail(PIVOT_MSG.filterEmpty);
    const issue = checkItems(f.filter.field, f.filter.items);
    if (issue) return fail(issue);
  }
  for (const s of f.sort ?? []) {
    if (!inAxes(s.field)) return fail(PIVOT_MSG.sortField(s.field));
    if (s.by !== undefined && (s.by < 0 || s.by >= f.values.length || !Number.isInteger(s.by)))
      return fail(PIVOT_MSG.sortValue);
  }

  // Records shown: the report filter and the unchecked items leave them out of every total
  const keep = (r: Scalar[]) =>
    (!f.filter?.items || f.filter.items.some((it) => sameItem(r[col(f.filter!.field)]!, it))) &&
    (f.hidden ?? []).every((h) => !h.items.some((it) => sameItem(r[col(h.field)]!, it)));
  const recs = source.filter(keep);
  if (!recs.length) return fail(PIVOT_MSG.noMatch);

  const aggregate = (v: PivotValueField, rs: Scalar[][]): Scalar => {
    if (!rs.length) return EMPTY;
    if (v.agg === 'count') return rs.length;
    const c = col(v.field);
    const nums = rs.map((r) => r[c] as number);
    if (v.agg === 'max') return Math.max(...nums);
    if (v.agg === 'min') return Math.min(...nums);
    // Same addition order as the source rows
    const sum = nums.reduce((s, n) => s + n, 0);
    return v.agg === 'sum' ? sum : sum / nums.length;
  };
  const shown = (v: PivotValueField, rs: Scalar[][]): Scalar => {
    const x = aggregate(v, rs);
    if (v.show !== 'percentOfTotal' || isEmpty(x)) return x;
    const total = aggregate(v, recs) as number;
    return total === 0 ? err('DIV0') : (x as number) / total;
  };
  const format = (v: PivotValueField) => (v.show === 'percentOfTotal' ? 'percent2' : null);

  /** Items of a field among `rs`, ordered by its sort. */
  const ordered = (field: string, rs: Scalar[][]): Scalar[] => {
    const c = col(field);
    const items = distinct(c, rs);
    const s = (f.sort ?? []).find((x) => same(x.field, field));
    if (!s) return items;
    if (s.by === undefined) return s.order === 'desc' ? items.reverse() : items;
    // By the value shown (« % du total général » included); an error sorts as the raw value
    const key = (it: Scalar) => {
      const sub = rs.filter((r) => sameItem(r[c]!, it));
      const x = shown(f.values[s.by!]!, sub);
      return typeof x === 'number' ? x : (aggregate(f.values[s.by!]!, sub) as number);
    };
    const keys = new Map(items.map((it) => [it, key(it)]));
    // Stable: equal values keep the order of the labels
    return items
      .map((it, i) => ({ it, i }))
      .sort((a, b) => {
        const d = keys.get(a.it)! - keys.get(b.it)!;
        return d === 0 ? a.i - b.i : s.order === 'desc' ? -d : d;
      })
      .map((x) => x.it);
  };

  const L = LABELS[lang];
  const captions = valueCaptions(
    f.values.map((v) => ({ ...v, field: headers[col(v.field)]! })),
    lang,
  );
  const grid: Scalar[][] = [];
  const kinds: PivotRowKind[] = [];
  const formats: (string | null)[][] = [];
  const push = (row: Scalar[], kind: PivotRowKind, fmt: (string | null)[] = []) => {
    grid.push(row);
    kinds.push(kind);
    formats.push(fmt);
  };
  const cc = f.cols.length ? col(f.cols[0]!) : -1;
  const colItems = cc >= 0 ? ordered(f.cols[0]!, recs) : [];
  /** Cells of the values for the records of a row (row label excluded). */
  const cells = (rs: Scalar[][]): { row: Scalar[]; fmt: (string | null)[] } => {
    if (cc < 0) return { row: f.values.map((v) => shown(v, rs)), fmt: [null, ...f.values.map(format)] };
    const v = f.values[0]!;
    return {
      row: [
        ...colItems.map((ci) =>
          shown(
            v,
            rs.filter((r) => sameItem(r[cc]!, ci)),
          ),
        ),
        shown(v, rs),
      ],
      fmt: [null, ...Array<string | null>(colItems.length + 1).fill(format(v))],
    };
  };
  const width = cc < 0 ? 1 + f.values.length : colItems.length + 2;
  const pad = (row: Scalar[]) => [...row, ...Array<Scalar>(width - row.length).fill(EMPTY)];

  if (f.filter) {
    const items = f.filter.items;
    const fc = col(f.filter.field);
    const shownItem = !items
      ? L.all
      : items.length === 1
        ? source.find((r) => sameItem(r[fc]!, items[0]!))![fc]!
        : L.multiple;
    push(pad([headers[fc]!, shownItem]), 'filter');
    push(pad([]), 'gap');
  }
  if (cc < 0) push([L.rows, ...captions], 'header');
  else {
    push(pad([captions[0]!, L.cols]), 'header');
    push([L.rows, ...colItems, L.total], 'header');
  }
  const dataTop = grid.length;
  const rc = col(f.rows[0]!);
  for (const it of ordered(f.rows[0]!, recs)) {
    const rs = recs.filter((r) => sameItem(r[rc]!, it));
    const c = cells(rs);
    push([it, ...c.row], f.rows.length > 1 ? 'outer' : 'item', c.fmt);
    if (f.rows.length > 1) {
      const ic = col(f.rows[1]!);
      for (const inner of ordered(f.rows[1]!, rs)) {
        const c2 = cells(rs.filter((r) => sameItem(r[ic]!, inner)));
        push([inner, ...c2.row], 'inner', c2.fmt);
      }
    }
  }
  const t = cells(recs);
  push([L.total, ...t.row], 'total', t.fmt);
  return { ok: true, grid, kinds, formats, dataTop };
}
