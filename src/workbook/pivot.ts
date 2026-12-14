/**
 * Minimal PivotTables (docs/FONCTIONS.md §7.13): one row field, an optional column field, one
 * value field summarized by Sum or Count, Excel's default compact layout with grand totals.
 * Everything else is refused before a PivotTable is built.
 */
import { compareSortValues } from './sortOrder';
import { EMPTY, ExcelError, isEmpty, type Scalar } from '../engine/values';
import type { Locale } from '../engine/locale/locale';

export type PivotAgg = 'sum' | 'count';

export interface PivotFields {
  /** Header of the field shown in rows. */
  rows: string;
  /** Header of the field shown in columns, if any. */
  cols?: string;
  /** Header of the summarized field. */
  value: string;
  agg: PivotAgg;
}

const LABELS = {
  fr: {
    rows: 'Étiquettes de lignes',
    cols: 'Étiquettes de colonnes',
    total: 'Total général',
    sum: 'Somme de',
    count: 'Nombre de',
  },
  en: { rows: 'Row Labels', cols: 'Column Labels', total: 'Grand Total', sum: 'Sum of', count: 'Count of' },
} as const;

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

/** Name of the value field as Excel writes it: « Somme de Montant ». */
export const valueCaption = (f: PivotFields, lang: Locale): string => `${LABELS[lang][f.agg]} ${f.value}`;

const collator = new Intl.Collator('fr', { sensitivity: 'accent' });
const same = (a: string, b: string) => a.toUpperCase() === b.toUpperCase();

export const PIVOT_MSG = {
  noRows: 'La source ne contient aucune ligne de données sous les en-têtes.',
  headers: 'Les en-têtes de la source doivent être des textes, tous différents.',
  unknown: (f: string) => `La source n’a pas de colonne « ${f} ».`,
  twice: 'Un même champ ne peut pas être deux fois en ligne et en colonne dans le simulateur.',
  blank: (f: string) =>
    `La colonne « ${f} » contient des cellules vides : ce cas n’est pas disponible dans le simulateur.`,
  kind: (f: string) =>
    `La colonne « ${f} » doit contenir du texte ou des nombres (pas de VRAI, FAUX ni d’erreur) dans le simulateur.`,
  numbers: (f: string) => `Pour une somme, la colonne « ${f} » ne doit contenir que des nombres.`,
  cased: (f: string) =>
    `La colonne « ${f} » contient deux éléments qui ne diffèrent que par les majuscules : ce cas n’est pas disponible dans le simulateur.`,
};

/** The grid of the PivotTable (top-left cell first), or why it cannot be built. */
export function buildPivot(
  data: Scalar[][],
  f: PivotFields,
  lang: Locale,
): { ok: true; grid: Scalar[][] } | { ok: false; message: string } {
  const [head, ...rows] = data;
  if (!head) return { ok: false, message: PIVOT_MSG.noRows };
  const headers = head.map((h) => (typeof h === 'string' ? h.trim() : ''));
  if (headers.some((h, i) => !h || headers.findIndex((x) => same(x, h)) !== i))
    return { ok: false, message: PIVOT_MSG.headers };
  if (!rows.length) return { ok: false, message: PIVOT_MSG.noRows };
  const col = (name: string) => headers.findIndex((h) => same(h, name.trim()));
  const fields = [f.rows, ...(f.cols !== undefined ? [f.cols] : []), f.value];
  for (const name of fields) if (col(name) < 0) return { ok: false, message: PIVOT_MSG.unknown(name) };
  if (f.cols !== undefined && same(f.rows, f.cols)) return { ok: false, message: PIVOT_MSG.twice };
  for (const name of fields) {
    const c = col(name);
    for (const r of rows) {
      const v = r[c] ?? EMPTY;
      if (isEmpty(v) || v === '') return { ok: false, message: PIVOT_MSG.blank(headers[c]!) };
      if (typeof v === 'boolean' || v instanceof ExcelError)
        return { ok: false, message: PIVOT_MSG.kind(headers[c]!) };
    }
  }
  const vc = col(f.value);
  if (f.agg === 'sum' && rows.some((r) => typeof r[vc] !== 'number'))
    return { ok: false, message: PIVOT_MSG.numbers(headers[vc]!) };

  const itemsOf = (c: number): Scalar[] | string => {
    const items: Scalar[] = [];
    for (const r of rows) {
      const v = r[c]!;
      const twin = items.find(
        (x) =>
          typeof x === typeof v && (typeof v === 'string' ? collator.compare(x as string, v) === 0 : x === v),
      );
      if (twin === undefined) items.push(v);
      else if (twin !== v) return PIVOT_MSG.cased(headers[c]!);
    }
    return items.sort((a, b) => compareSortValues(a, b, false, collator));
  };
  const rc = col(f.rows);
  const rowItems = itemsOf(rc);
  if (typeof rowItems === 'string') return { ok: false, message: rowItems };
  const cc = f.cols !== undefined ? col(f.cols) : -1;
  const colItems = cc >= 0 ? itemsOf(cc) : [];
  if (typeof colItems === 'string') return { ok: false, message: colItems };

  /** Aggregate of the rows that match, or EMPTY when none does (Excel leaves the cell empty). */
  const agg = (match: (r: Scalar[]) => boolean): Scalar => {
    const hit = rows.filter(match);
    if (!hit.length) return EMPTY;
    if (f.agg === 'count') return hit.length;
    // Same addition order as the source rows
    return hit.reduce((s, r) => s + (r[vc] as number), 0);
  };
  const L = LABELS[lang];
  const caption = valueCaption({ ...f, value: headers[vc]! }, lang);
  if (cc < 0) {
    return {
      ok: true,
      grid: [
        [L.rows, caption],
        ...rowItems.map((it) => [it, agg((r) => r[rc] === it)]),
        [L.total, agg(() => true)],
      ],
    };
  }
  const width = colItems.length + 2;
  const top: Scalar[] = [caption, L.cols, ...Array<Scalar>(width - 2).fill(EMPTY)];
  return {
    ok: true,
    grid: [
      top,
      [L.rows, ...colItems, L.total],
      ...rowItems.map((it) => [
        it,
        ...colItems.map((ci) => agg((r) => r[rc] === it && r[cc] === ci)),
        agg((r) => r[rc] === it),
      ]),
      [L.total, ...colItems.map((ci) => agg((r) => r[cc] === ci)), agg(() => true)],
    ],
  };
}
