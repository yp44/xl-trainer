/**
 * Declarative sheets (docs/MODULE_SDK.md §4) and sheet state serialization for drafts and the
 * sandbox. Formulas in a SheetSpec are canonical (English syntax); an invalid one throws, which
 * makes the module invalid.
 */
import { z } from 'zod';
import { formatAddress, parseAddress, parseArea, type Area } from '../engine/address';
import { serialFromYmd } from '../engine/dates';
import { parseFormula, printFormula } from '../engine/formula';
import type { Locale } from '../engine/locale/locale';
import { ExcelError, MAX_COLS, type ErrorCode } from '../engine/values';
import type { FeatureFlags } from '../workbook/features';
import { WorkbookStore, type CellDecoration } from '../workbook/store';
import { Workbook } from '../workbook/workbook';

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
  return new WorkbookStore({
    workbook: wb,
    rows: spec.rows,
    cols: spec.cols,
    language: opts.language,
    ...(opts.features ? { features: opts.features } : {}),
    locked,
    decorations,
  });
}

// ---------------------------------------------------------------------------------------------
// Serialization

const CellJson = z.object({
  f: z.string().optional(),
  v: z.union([z.number(), z.string(), z.boolean()]).optional(),
  e: z.string().optional(),
  fmt: z.string().optional(),
});
const WorkbookJson = z.object({
  version: z.literal(1),
  sheets: z.record(z.string(), z.record(z.string(), CellJson)),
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
      wb.importState({ sheets: before.sheets.map(([n]) => [n, []]), names: before.names });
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
