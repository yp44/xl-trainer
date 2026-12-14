/**
 * Declarative sheets (docs/MODULE_SDK.md §4) and sheet state serialization for drafts and the
 * sandbox. Formulas in a SheetSpec are canonical (English syntax); an invalid one throws, which
 * makes the module invalid.
 */
import {
  buildRule,
  CF_KINDS,
  CF_STYLE_IDS,
  ruleIsReadable,
  type CfKind,
  type CfRule,
  type CfStyleId,
} from '../workbook/conditional';
import type { ConditionalSpec, PivotSpec, ValidationSpec } from './exercises/types';
import {
  buildValidation,
  DV_KINDS,
  DV_OPERATORS,
  validationIsReadable,
  type DvKind,
  type DvOperator,
  type DvRule,
} from '../workbook/validation';
import { z } from 'zod';
import {
  buildPivot,
  normalizePivotFields,
  pivotCacheFromJson,
  pivotCacheToJson,
  type PivotFieldsInput,
} from '../workbook/pivot';
import { formatAddress, parseAddress, parseArea, type Area } from '../engine/address';
import { serialFromYmd } from '../engine/dates';
import { parseCanonicalTokens, parseFormula, printFormula } from '../engine/formula';
import type { Token } from '../engine/tokens';
import type { Locale } from '../engine/locale/locale';
import { ExcelError, MAX_COLS, type ErrorCode } from '../engine/values';
import type { FeatureFlags } from '../workbook/features';
import { WorkbookStore, type CellDecoration, type SheetLayout } from '../workbook/store';
import { Workbook, type PivotDef } from '../workbook/workbook';

export type NumberFormatSpec =
  | 'general'
  | 'number'
  | 'integer'
  | 'currency'
  | 'percent'
  | 'percent2'
  | 'date'
  | 'longDate'
  | 'time'
  | 'text'
  | 'scientific';

export const FORMAT_PRESETS: Record<NumberFormatSpec, string> = {
  general: 'general',
  number: 'number2',
  integer: 'integer',
  currency: 'currency',
  percent: 'percent0',
  percent2: 'percent2',
  date: 'shortDate',
  longDate: 'longDate',
  time: 'timeHM',
  text: 'text',
  scientific: 'scientific',
};

export interface CellSpecObject {
  v: string | number | boolean;
  /**
   * The value when the functions are in English, for words Excel reads in its own language:
   * { v: 'janvier', en: 'January' } fills as a month list in both languages. Not for formulas.
   */
  en?: string | number | boolean;
  format?: NumberFormatSpec;
  bold?: boolean;
  note?: string;
}

/** A string starting with "=" is a canonical formula; any other string is text. */
export type CellSpec = string | number | boolean | CellSpecObject;

export interface SheetSpec {
  /** Sheet name; default "Feuil1" (French) or "Sheet1" (English). */
  name?: string;
  rows: number;
  cols: number;
  cells: Record<string, CellSpec>;
  extraSheets?: SheetSpec[];
  /** Defined names: { TauxTVA: 'Feuil1!$B$1' } or { TauxTVA: '$B$1' }. */
  names?: Record<string, string>;
  columnWidths?: Record<string, number>;
  /** Conditional formatting rules of the main sheet, highest priority first (canonical values). */
  conditional?: ConditionalSpec[];
  /** Data validation of the main sheet (canonical values); a later entry wins on shared cells. */
  validation?: ValidationSpec[];
  /**
   * Tables of the main sheet, headers in the first row: [{ range: 'A1:D9', name: 'Ventes' }].
   * `calculated` gives calculated columns by header (canonical formula, English):
   * { Montant: '=[@Qté]*[@Prix]' }.
   */
  tables?: { range: string; name?: string; calculated?: Record<string, string> }[];
  /** PivotTables of the main sheet, built from the cells: [{ source: 'A1:C9', dest: 'F1', rows: 'Région', value: 'Montant', agg: 'sum' }]. */
  pivots?: PivotSpec[];
  /** Ranges the student cannot change, e.g. ['A1:D10']. */
  locked?: string[];
  /** Number formats of empty cells the student fills in: { 'C6:C10': 'percent' }. */
  formats?: Record<string, NumberFormatSpec>;
  /** Fixed date for TODAY(), ISO "2026-03-15". */
  today?: string;
}

export function isoToSerial(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`Date ISO invalide : ${iso}`);
  return serialFromYmd(Number(m[1]), Number(m[2]), Number(m[3]));
}

export function timeToFraction(t: string): number {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(t);
  if (!m) throw new Error(`Heure invalide : ${t}`);
  return (Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] ?? 0)) / 86400;
}

/** The raw value of a spec in a language: `en` replaces `v` in English when given. */
export function specRaw(spec: CellSpec, language: Locale = 'fr'): string | number | boolean {
  if (typeof spec !== 'object') return spec;
  return language === 'en' && spec.en !== undefined ? spec.en : spec.v;
}

/** The value a cell spec stores: dates and times become serial numbers, as in applyCells. */
export function specScalar(spec: CellSpec, language: Locale = 'fr'): string | number | boolean {
  const obj: CellSpecObject = typeof spec === 'object' ? spec : { v: spec };
  const v = specRaw(spec, language);
  if (typeof v === 'string' && v.startsWith('=')) return v;
  if (typeof v === 'string' && (obj.format === 'date' || obj.format === 'longDate')) return isoToSerial(v);
  if (typeof v === 'string' && obj.format === 'time') return timeToFraction(v);
  return v;
}

/** Writes spec cells into a sheet. Throws with the address on an invalid canonical formula. */
export function applyCells(wb: Workbook, sheet: string, cells: Record<string, CellSpec>): void {
  wb.batch(() => {
    for (const [addr, spec] of Object.entries(cells)) {
      if (!parseAddress(addr)) throw new Error(`Adresse invalide : ${addr}`);
      const obj: CellSpecObject = typeof spec === 'object' ? spec : { v: spec };
      let v = specRaw(spec, wb.locale);
      // A formula with a date format ({ v: '=EOMONTH(A2,0)', format: 'date' }) stays a formula.
      const formula = typeof v === 'string' && v.startsWith('=');
      if (!formula && typeof v === 'string' && (obj.format === 'date' || obj.format === 'longDate'))
        v = isoToSerial(v);
      else if (!formula && typeof v === 'string' && obj.format === 'time') v = timeToFraction(v);
      if (v === '') {
        // An empty string clears the cell, as Delete does (a solution that empties a cell).
        wb.clear(sheet, addr);
      } else if (typeof v === 'string' && v.startsWith('=')) {
        const r = wb.setFormula(sheet, addr, v, 'en');
        if (!r.ok) throw new Error(`Formule canonique invalide en ${addr} : ${v} (${r.error.message})`);
      } else {
        wb.setValue(sheet, addr, v);
      }
      if (obj.format) wb.setFormat(sheet, addr, FORMAT_PRESETS[obj.format]);
    }
  });
}

function defineNames(wb: Workbook, main: string, names: Record<string, string>): void {
  for (const [name, ref] of Object.entries(names)) {
    const bang = ref.lastIndexOf('!');
    let sheet = main;
    if (bang >= 0) {
      const s = ref.slice(0, bang).replace(/^'(.*)'$/, '$1');
      if (wb.hasSheet(s)) sheet = s;
    }
    wb.defineName(name, sheet, ref.slice(bang + 1));
  }
}

export function createSheetStore(
  spec: SheetSpec,
  opts: { language: Locale; features?: FeatureFlags; workbook?: Workbook },
): WorkbookStore {
  const main = spec.name ?? (opts.language === 'fr' ? 'Feuil1' : 'Sheet1');
  const extra = spec.extraSheets ?? [];
  const wb =
    opts.workbook ??
    new Workbook({
      locale: opts.language,
      ...(spec.today ? { today: isoToSerial(spec.today) } : {}),
      sheets: [main, ...extra.map((x, i) => x.name ?? `${main}${i + 2}`)],
    });
  wb.batch(() => {
    extra.forEach((x, i) => applyCells(wb, x.name ?? `${main}${i + 2}`, x.cells));
    applyCells(wb, main, spec.cells);
    for (const [range, format] of Object.entries(spec.formats ?? {})) {
      const a = parseArea(range.replace(/\$/g, ''));
      if (!a) throw new Error(`Plage de format invalide : ${range}`);
      const preset = FORMAT_PRESETS[format];
      if (!preset) throw new Error(`Format inconnu : ${format}`);
      for (let r = a.top; r <= a.bottom; r++)
        for (let c = a.left; c <= a.right; c++) wb.setFormat(main, formatAddress({ row: r, col: c }), preset);
    }
    if (spec.names) defineNames(wb, main, spec.names);
  });
  const decorations = new Map<string, CellDecoration>();
  for (const [addr, c] of Object.entries(spec.cells)) {
    if (typeof c !== 'object' || (!c.bold && !c.note)) continue;
    const p = parseAddress(addr)!;
    const d: CellDecoration = {};
    if (c.bold) d.bold = true;
    if (c.note) d.note = c.note;
    decorations.set(`${p.row},${p.col}`, d);
  }
  const locked: Area[] = (spec.locked ?? []).map((r) => {
    const a = parseArea(r.replace(/\$/g, ''));
    if (!a) throw new Error(`Plage protégée invalide : ${r}`);
    return a;
  });
  const store = new WorkbookStore({
    workbook: wb,
    rows: spec.rows,
    cols: spec.cols,
    language: opts.language,
    ...(opts.features ? { features: opts.features } : {}),
    locked,
    decorations,
  });
  // Column widths of the spec (pixels), for the main sheet and the extra sheets
  const widthsOf = (w: Record<string, number> | undefined): [number, number][] =>
    Object.entries(w ?? {}).map(([letters, px]) => {
      const p = parseAddress(`${letters}1`);
      if (!p) throw new Error(`Colonne invalide dans columnWidths : ${letters}`);
      return [p.col, px];
    });
  const layouts = [
    [main, widthsOf(spec.columnWidths)] as const,
    ...extra.map((x, i) => [x.name ?? `${main}${i + 2}`, widthsOf(x.columnWidths)] as const),
  ]
    .filter(([, w]) => w.length > 0)
    .map(([name, widths]) => [name, { hiddenRows: [], hiddenCols: [], widths }] as [string, SheetLayout]);
  // Conditional formatting rules given by the spec, first = highest priority
  const rules = (spec.conditional ?? []).map((c, i) => {
    const area = parseArea(c.range.replace(/\$/g, ''));
    if (!area) throw new Error(`Plage invalide dans conditional : ${c.range}`);
    const r = buildRule(c, area, { row: area.top, col: area.left }, 'en', wb.today);
    if (!r.ok) throw new Error(`Règle invalide dans conditional : ${r.message}`);
    return { ...r.rule, origin: i };
  });
  const validation = (spec.validation ?? []).map(({ range, ...input }) => {
    const area = parseArea(range.replace(/\$/g, ''));
    if (!area) throw new Error(`Plage invalide dans validation : ${range}`);
    const r = buildValidation(input, { row: area.top, col: area.left }, 'en', wb.today);
    if (!r.ok) throw new Error(`Validation invalide : ${r.message}`);
    return { area, rule: r.rule };
  });
  if (rules.length || validation.length) {
    const extra: Partial<SheetLayout> = {};
    if (rules.length) extra.rules = rules;
    if (validation.length) extra.validation = validation;
    const i = layouts.findIndex(([n]) => n === main);
    if (i >= 0) layouts[i] = [main, { ...layouts[i]![1], ...extra }];
    else layouts.push([main, { hiddenRows: [], hiddenCols: [], widths: [], ...extra }]);
  }
  if (layouts.length) store.importLayouts({ ...store.exportLayouts(), layouts });
  for (const t of spec.tables ?? []) {
    const r = store.createTable(
      { range: t.range, headers: true, ...(t.name !== undefined ? { name: t.name } : {}) },
      { preset: true },
    );
    if (!r.ok) throw new Error(`Tableau invalide ${t.range} : ${r.message}`);
    for (const [header, formula] of Object.entries(t.calculated ?? {}))
      presetCalculated(store, header, formula);
  }
  for (const { source, dest, name, ...fields } of spec.pivots ?? []) {
    const r = store.createPivot(
      { source, dest, fields, ...(name !== undefined ? { name } : {}) },
      { preset: true },
    );
    if (!r.ok) throw new Error(`Tableau croisé dynamique invalide ${source} : ${r.message}`);
  }
  return store;
}

/** Calculated column of the table created last, from a canonical formula. */
function presetCalculated(store: WorkbookStore, header: string, formula: string): void {
  const t = store.wb.tables().at(-1)!;
  const index = store.wb.tableColumnIndex(t, header);
  if (index < 0) throw new Error(`Colonne inconnue dans calculated : ${header}`);
  const col = t.area.left + index;
  let tokens: Token[] | undefined;
  for (let row = t.area.top + 1; row <= t.area.bottom; row++) {
    const addr = formatAddress({ row, col });
    const r = store.wb.setFormula(t.sheet, addr, formula, 'en');
    if (!r.ok) throw new Error(`Formule invalide dans calculated : ${formula}`);
    const d = store.wb.getCellAt(t.sheet, row, col);
    if (row === t.area.top + 1 && d?.input.kind === 'formula') tokens = d.input.tokens;
  }
  store.wb.setTable({ ...t, calc: [...t.calc.filter(([i]) => i !== index), [index, tokens!]] });
}

// ---------------------------------------------------------------------------------------------
// Serialization

const CellJson = z.object({
  f: z.string().optional(),
  v: z.union([z.number(), z.string(), z.boolean()]).optional(),
  e: z.string().optional(),
  fmt: z.string().optional(),
});
const AreaJson = z.object({ top: z.number(), left: z.number(), bottom: z.number(), right: z.number() });
const DvMessageJson = z.object({ title: z.string(), text: z.string() });
const LayoutJson = z.object({
  /** Sheets in tab order; origin: position of the sheet when the exercise was created. */
  sheets: z.array(z.object({ name: z.string(), origin: z.number().optional() })).optional(),
  layouts: z.array(
    z.tuple([
      z.string(),
      z.object({
        hiddenRows: z.array(z.number()),
        hiddenCols: z.array(z.number()),
        widths: z.array(z.tuple([z.number(), z.number()])),
        rules: z
          .array(
            z.object({
              kind: z.enum(CF_KINDS.map((k) => k.kind) as [CfKind, ...CfKind[]]),
              area: AreaJson,
              anchor: z.object({ row: z.number(), col: z.number() }),
              style: z.enum(CF_STYLE_IDS as [CfStyleId, ...CfStyleId[]]),
              origin: z.number().optional(),
              // Canonical tokens: a damaged formula evaluates to an error, the rule then never applies
              operands: z.array(z.array(z.any())),
              condition: z.array(z.any()),
            }),
          )
          .optional(),
        validation: z
          .array(
            z.object({
              area: AreaJson,
              rule: z
                .object({
                  kind: z.enum(DV_KINDS.map((k) => k.kind) as [DvKind, ...DvKind[]]),
                  operator: z.enum(DV_OPERATORS.map((o) => o.op) as [DvOperator, ...DvOperator[]]),
                  anchor: z.object({ row: z.number(), col: z.number() }),
                  operands: z.array(z.array(z.any())),
                  list: z
                    .union([
                      z.object({ items: z.array(z.string()), locale: z.enum(['fr', 'en']).optional() }),
                      z.object({ tokens: z.array(z.any()) }),
                    ])
                    .optional(),
                  dropdown: z.boolean(),
                  input: DvMessageJson.optional(),
                  error: DvMessageJson.optional(),
                })
                .nullable(),
            }),
          )
          .optional(),
      }),
    ]),
  ),
  locked: z.array(AreaJson),
  decorations: z.array(
    z.tuple([z.string(), z.object({ bold: z.boolean().optional(), note: z.string().optional() })]),
  ),
  names: z.array(z.tuple([z.string(), z.object({ sheet: z.string(), area: AreaJson })])).optional(),
  tables: z
    .array(
      z.object({
        name: z.string(),
        sheet: z.string(),
        area: AreaJson,
        calc: z.array(z.tuple([z.number(), z.array(z.any())])),
      }),
    )
    .optional(),
  pivots: z
    .array(
      z.object({
        name: z.string(),
        sheet: z.string(),
        area: AreaJson,
        source: z.object({ sheet: z.string(), area: AreaJson, table: z.string().optional() }),
        fields: z.union([
          z.object({
            rows: z.string(),
            cols: z.string().optional(),
            value: z.string(),
            agg: z.enum(['sum', 'count']),
          }),
          z.object({
            rows: z.array(z.string()),
            cols: z.array(z.string()),
            values: z.array(
              z.object({
                field: z.string(),
                agg: z.enum(['sum', 'count', 'average', 'max', 'min']),
                show: z.literal('percentOfTotal').optional(),
              }),
            ),
            filter: z
              .object({ field: z.string(), items: z.array(z.union([z.string(), z.number()])).optional() })
              .optional(),
            hidden: z
              .array(z.object({ field: z.string(), items: z.array(z.union([z.string(), z.number()])) }))
              .optional(),
            sort: z
              .array(
                z.object({
                  field: z.string(),
                  order: z.enum(['asc', 'desc']),
                  by: z.number().optional(),
                }),
              )
              .optional(),
          }),
        ]),
        cache: z.object({
          data: z.array(
            z.array(z.union([z.number(), z.string(), z.boolean(), z.null(), z.object({ e: z.string() })])),
          ),
          dates: z.array(z.boolean()),
        }),
      }),
    )
    .optional(),
});
const WorkbookJson = z.object({
  version: z.literal(1),
  sheets: z.record(z.string(), z.record(z.string(), CellJson)),
  /** Sheets and their layout, protected cells and bold moved by insertions, defined names. */
  layout: LayoutJson.optional(),
});
export type WorkbookJson = z.infer<typeof WorkbookJson>;

export function serializeWorkbook(wb: Workbook): WorkbookJson {
  const out: WorkbookJson = { version: 1, sheets: {} };
  for (const [sheet, cells] of wb.exportState().sheets) {
    const s: Record<string, z.infer<typeof CellJson>> = {};
    for (const [k, d] of cells) {
      const addr = formatAddress({ row: Math.floor(k / MAX_COLS), col: k % MAX_COLS });
      const c: z.infer<typeof CellJson> = {};
      if (d.input.kind === 'formula') c.f = printFormula(d.input.tokens, 'en');
      else if (d.input.kind === 'constant') {
        const v = d.input.value;
        if (v instanceof ExcelError) c.e = v.code;
        else c.v = v;
      }
      if (d.format !== 'general') c.fmt = d.format;
      s[addr] = c;
    }
    out.sheets[sheet] = s;
  }
  return out;
}

/** Restores serialized cells. Returns false (and changes nothing) when the data is not valid. */
export function restoreWorkbook(wb: Workbook, json: unknown): boolean {
  const parsed = WorkbookJson.safeParse(json);
  if (!parsed.success) return false;
  const before = wb.exportState();
  try {
    wb.batch(() => {
      // Tables of the sheet spec stay (the cells only are saved here)
      wb.importState({
        sheets: before.sheets.map(([n]) => [n, []]),
        names: before.names,
        ...(before.tables ? { tables: before.tables } : {}),
        ...(before.pivots ? { pivots: before.pivots } : {}),
      });
      // Sheets are matched by position when the name differs: the default sheet name depends on
      // the function language at creation time (Feuil1 / Sheet1).
      const names = before.sheets.map(([n]) => n);
      for (const [i, [saved, cells]] of Object.entries(parsed.data.sheets).entries()) {
        const sheet = wb.hasSheet(saved) ? saved : (names[i] ?? saved);
        if (!wb.hasSheet(sheet)) wb.addSheet(sheet);
        for (const [addr, c] of Object.entries(cells)) {
          if (c.f !== undefined) {
            const r = parseFormula(c.f, 'en');
            if (!r.ok) throw new Error(`draft formula ${addr}`);
            wb.setFormula(sheet, addr, c.f, 'en');
          } else if (c.e !== undefined) {
            wb.setValue(sheet, addr, new ExcelError(c.e as ErrorCode));
          } else if (c.v !== undefined) {
            wb.setValue(sheet, addr, c.v);
          }
          if (c.fmt) wb.setFormat(sheet, addr, c.fmt);
        }
      }
    });
    return true;
  } catch {
    wb.importState(before);
    return false;
  }
}

/** Cells and layout of a simulator sheet, for drafts. */
export function serializeStore(store: WorkbookStore): WorkbookJson {
  const l = store.exportLayouts();
  const sheets = store.wb.sheetNames().map((name) => {
    const origin = store.originOf(name);
    return origin === undefined ? { name } : { name, origin };
  });
  return {
    ...serializeWorkbook(store.wb),
    layout: {
      sheets,
      layouts: l.layouts.map(([n, x]) => [n, { ...x }]),
      locked: l.locked,
      decorations: l.decorations.map(([k, d]) => [k, { ...d }]),
      names: store.wb.exportNames(),
      tables: store.wb.tables(),
      pivots: store.wb
        .pivots()
        .map(({ kinds: _kinds, ...p }) => ({ ...p, cache: pivotCacheToJson(p.cache) })),
    },
  };
}

const DEFAULT_NAME = /^(Feuil|Sheet)\d+$/;

/**
 * Restores a draft written by serializeStore (or serializeWorkbook). The sheets of the exercise
 * are matched by their position at creation: renamed and moved sheets get their saved name and
 * place back. Returns false (and changes nothing) on invalid data.
 */
export function restoreStore(store: WorkbookStore, json: unknown): boolean {
  const parsed = WorkbookJson.safeParse(json);
  if (!parsed.success) return false;
  const data = parsed.data;
  const wb = store.wb;
  const before = wb.exportState();
  const layout = data.layout;
  if (!layout?.sheets) return restoreWorkbook(wb, json);

  // Saved name → name to use here. A default name (Feuil1/Sheet1) that was not renamed takes the
  // default name of this language.
  const current = wb.sheetNames();
  const target = new Map<string, string>();
  const renames: [string, string][] = [];
  for (const s of layout.sheets) {
    const cur = s.origin !== undefined ? current[s.origin] : undefined;
    if (cur === undefined) {
      target.set(s.name, s.name);
      continue;
    }
    const keep =
      DEFAULT_NAME.test(s.name) && DEFAULT_NAME.test(cur) && s.name.toLowerCase() !== cur.toLowerCase();
    const name = keep ? cur : s.name;
    target.set(s.name, name);
    if (name !== cur) renames.push([cur, name]);
  }
  const map = (n: string) => target.get(n) ?? n;
  const translated = {
    ...data,
    sheets: Object.fromEntries(Object.entries(data.sheets).map(([n, c]) => [map(n), c])),
  };
  try {
    // Two passes, through temporary names, so that swapped names do not collide.
    renames.forEach(([cur], i) => wb.renameSheet(cur, `\u0000${i}`));
    renames.forEach(([, name], i) => wb.renameSheet(`\u0000${i}`, name));
    // Sheets the student added: created first, so that cells are matched by name
    for (const sh of layout.sheets) if (!wb.hasSheet(map(sh.name))) wb.addSheet(map(sh.name));
    if (!restoreWorkbook(wb, translated)) throw new Error('cells');
    layout.sheets.forEach((s, i) => {
      if (wb.hasSheet(map(s.name))) wb.moveSheet(map(s.name), i);
    });
    if (layout.names) wb.importNames(layout.names.map(([n, d]) => [n, { ...d, sheet: map(d.sheet) }]));
    for (const t of layout.tables ?? []) {
      const sheetName = map(t.sheet);
      const a = t.area;
      if (
        !wb.hasSheet(sheetName) ||
        a.top < 0 ||
        a.left < 0 ||
        a.bottom >= store.rows ||
        a.right >= store.cols
      )
        continue;
      if (a.bottom <= a.top || a.right < a.left) continue;
      // A damaged calculated column formula is dropped, the table is kept
      const calc = t.calc.filter(([i, tokens]) => {
        try {
          parseCanonicalTokens(tokens as Token[]);
          return i >= 0 && i <= a.right - a.left;
        } catch {
          return false;
        }
      }) as [number, Token[]][];
      wb.setTable({ name: t.name, sheet: sheetName, area: a, calc });
    }
    if (layout.pivots) {
      const inGrid = (a: Area) =>
        a.top >= 0 &&
        a.left >= 0 &&
        a.bottom < store.rows &&
        a.right < store.cols &&
        a.top <= a.bottom &&
        a.left <= a.right;
      const pivots: PivotDef[] = [];
      for (const p of layout.pivots) {
        const cache = pivotCacheFromJson(p.cache);
        if (!cache || !wb.hasSheet(map(p.sheet)) || !wb.hasSheet(map(p.source.sheet))) continue;
        if (!inGrid(p.area) || !inGrid(p.source.area)) continue;
        const fields = normalizePivotFields(p.fields as PivotFieldsInput);
        // The rows of the grid follow from the cache and the fields (labels apart)
        const built = buildPivot(cache.data, fields, 'fr');
        if (!built.ok || built.kinds.length !== p.area.bottom - p.area.top + 1) continue;
        pivots.push({
          name: p.name,
          sheet: map(p.sheet),
          area: p.area,
          source: {
            sheet: map(p.source.sheet),
            area: p.source.area,
            ...(p.source.table !== undefined ? { table: p.source.table } : {}),
          },
          fields,
          kinds: built.kinds,
          cache,
        });
      }
      wb.replacePivots(pivots);
    }
  } catch {
    wb.importState(before);
    return false;
  }
  renames.forEach(([cur], i) => store.followRename(cur, `\u0000${i}`));
  renames.forEach(([, name], i) => store.followRename(`\u0000${i}`, name));
  store.importLayouts({
    layouts: layout.layouts.map(([n, x]) => {
      const { rules, validation, ...rest } = x;
      const inGrid = (a: Area) =>
        a.bottom < store.rows &&
        a.right < store.cols &&
        a.top >= 0 &&
        a.left >= 0 &&
        a.top <= a.bottom &&
        a.left <= a.right;
      const kept = (rules ?? []).filter((r) => inGrid(r.area) && ruleIsReadable(r as CfRule)) as CfRule[];
      // A damaged validation rule is dropped with its entry
      const dv = (validation ?? []).filter(
        (e) => inGrid(e.area) && (e.rule === null || validationIsReadable(e.rule as DvRule)),
      ) as { area: Area; rule: DvRule | null }[];
      const out: SheetLayout = { ...rest };
      if (kept.length) out.rules = kept;
      if (dv.length) out.validation = dv;
      return [map(n), out];
    }),
    locked: layout.locked,
    decorations: layout.decorations.map(([k, d]) => {
      const out: CellDecoration = {};
      if (d.bold) out.bold = true;
      if (d.note !== undefined) out.note = d.note;
      return [k, out];
    }),
  });
  return true;
}
