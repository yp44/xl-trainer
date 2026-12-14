/**
 * Workbook model: sheets, cells (input + format), defined names, recalculation with a
 * dependency graph, circular reference detection and dynamic array spilling.
 *
 * Every change triggers a recalculation of the formulas in dependency order. The sheets of the
 * simulator are small, so a full ordered recalculation stays fast and is simple to trust.
 */
import { walk, type Ast } from '../engine/ast';
import type { EvalContext } from '../engine/context';
import { evaluate, finalizeResult } from '../engine/evaluator';
import { parseCanonicalTokens, parseFormula, printFormula, type ParseResult } from '../engine/formula';
import type { Locale } from '../engine/locale/locale';
import { formatEditValue, formatValue, type PresetFormat } from '../engine/numberFormat';
import { formatAddress, formatArea, parseAddress, parseArea, type Area } from '../engine/address';
import type { Token } from '../engine/tokens';
import {
  EMPTY,
  ExcelError,
  MAX_COLS,
  MAX_ROWS,
  err,
  isEmpty,
  type RangeValue,
  type Scalar,
} from '../engine/values';
import { CONVENTIONS } from '../engine/locale/locale';
import { orderGraph, reachable, type Graph } from './dependencyGraph';
import { parseInput } from './input';
import {
  copyPivotCache,
  copyPivotFields,
  type PivotCache,
  type PivotFields,
  type PivotRowKind,
} from './pivot';
import { shiftTokens } from './refAdjust';
import {
  adjustArea,
  adjustCoord,
  adjustTokens,
  renameSheetTokens,
  STRUCT_OFF_SHEET,
  type StructureOp,
} from './structure';

export type CellInput =
  | { kind: 'empty' }
  | { kind: 'constant'; value: Exclude<Scalar, { kind: 'empty' }> }
  | { kind: 'formula'; tokens: Token[]; ast: Ast };

export interface CellData {
  input: CellInput;
  /** Preset id (PresetFormat) or an English format code. */
  format: string;
}

export type InputResult =
  { ok: true } | { ok: false; error: { message: string; hint?: string; position: number } };

export interface WorkbookState {
  sheets: [string, [number, CellData][]][];
  names: [string, { sheet: string; area: Area }][];
  tables?: TableDef[];
  pivots?: PivotDef[];
}

/**
 * A PivotTable (docs/FONCTIONS.md §7.13). Its cells are plain values written in `area` when it
 * is created, changed or refreshed: like Excel, it does not follow its source until refreshed.
 */
export interface PivotDef {
  name: string;
  sheet: string;
  /** Cells of the PivotTable; its top-left cell is the destination chosen at creation. */
  area: Area;
  /**
   * Source range, header row included (fixed: rows added below are not read), or a table, whose
   * range is read again at each refresh.
   */
  source: { sheet: string; area: Area; table?: string };
  fields: PivotFields;
  /** What each row of `area` holds (display and pointing). */
  kinds: PivotRowKind[];
  /** The source as read at the last creation or refresh. */
  cache: PivotCache;
}

/**
 * An Excel table (Insertion > Tableau): the header row is the first row of `area`, the data
 * rows follow. Column names are the texts of the header cells.
 */
export interface TableDef {
  name: string;
  sheet: string;
  area: Area;
  /** Calculated columns: column index in the table → formula written for the first data row. */
  calc: [number, Token[]][];
}

export type StructuredRef = { table?: string; col: string; row: boolean };

export type MoveResult = { ok: true } | { ok: false; message: string };

const MOVE_PARTIAL =
  "Ce déplacement couperait en deux une plage utilisée par une formule : ce cas n'est pas disponible dans le simulateur.";
const MOVE_SPILL = "Impossible de déplacer une partie d'une plage de débordement.";
const STRUCT_NAME =
  "Cette suppression ferait disparaître une plage nommée : ce cas n'est pas disponible dans le simulateur.";

interface SpillInfo {
  sheet: string;
  row: number;
  col: number;
  values: Scalar[][];
}

export interface WorkbookOptions {
  locale?: Locale;
  /** Serial number of today (fixed in exercises). Defaults to the real date. */
  today?: number;
  /** Fraction of the day for NOW(). */
  timeOfDay?: number;
  sheets?: string[];
}

const key = (row: number, col: number): number => row * MAX_COLS + col;

const copyPivot = (p: PivotDef): PivotDef => ({
  ...p,
  area: { ...p.area },
  source: { ...p.source, area: { ...p.source.area } },
  fields: copyPivotFields(p.fields),
  kinds: [...p.kinds],
  cache: copyPivotCache(p.cache),
});

const copyTable = (t: TableDef): TableDef => ({
  ...t,
  area: { ...t.area },
  calc: t.calc.map(([i, tokens]) => [i, [...tokens]]),
});
const cellId = (sheet: string, row: number, col: number): string => `${sheet}!${formatAddress({ row, col })}`;

function realToday(): number {
  const now = new Date();
  const utc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((utc - Date.UTC(1899, 11, 30)) / 86400000);
}

const AUTO_FORMATS: Record<string, PresetFormat> = {
  DATE: 'shortDate',
  TODAY: 'shortDate',
  NOW: 'dateTime',
  TIME: 'time',
};

export class Workbook {
  private sheets = new Map<string, Map<number, CellData>>();
  private names = new Map<string, { sheet: string; area: Area }>();
  private tableList: TableDef[] = [];
  private pivotList: PivotDef[] = [];
  private computed = new Map<string, Scalar>();
  private spills = new Map<string, SpillInfo>(); // anchor id → spill
  private spillOwner = new Map<string, string>(); // cell id → anchor id
  private circular = new Set<string>();
  private graph: Graph = { nodes: [], edges: new Map() };
  private listeners = new Set<() => void>();
  private version = 0;
  locale: Locale;
  today: number;
  timeOfDay: number;

  constructor(opts: WorkbookOptions = {}) {
    this.locale = opts.locale ?? 'fr';
    this.today = opts.today ?? realToday();
    this.timeOfDay = opts.timeOfDay ?? 0;
    for (const s of opts.sheets ?? ['Sheet1']) this.sheets.set(s, new Map());
  }

  // -------------------------------------------------------------------------------------------
  // Sheets and names

  addSheet(name: string): void {
    if (!this.sheets.has(name)) this.sheets.set(name, new Map());
    this.recalc();
  }

  sheetNames(): string[] {
    return [...this.sheets.keys()];
  }

  hasSheet(name: string): boolean {
    return this.findSheet(name) !== undefined;
  }

  /** Sheet names are case-insensitive in Excel. */
  private findSheet(name: string): string | undefined {
    if (this.sheets.has(name)) return name;
    const lower = name.toLowerCase();
    return [...this.sheets.keys()].find((s) => s.toLowerCase() === lower);
  }

  /** Defines (or redefines) a workbook-level name. The name keeps the case it is given. */
  defineName(name: string, sheet: string, ref: string): void {
    const area = parseArea(ref.replace(/\$/g, ''));
    if (!area) throw new Error(`Invalid reference ${ref}`);
    const s = this.findSheet(sheet) ?? sheet;
    const old = this.nameKey(name);
    if (old !== undefined) this.names.delete(old);
    this.names.set(name, { sheet: s, area });
    this.recalc();
  }

  /** Deletes a name; formulas that use it then show #NAME? (Excel). */
  deleteName(name: string): void {
    const k = this.nameKey(name);
    if (k === undefined) return;
    this.names.delete(k);
    this.recalc();
  }

  /** Names compare without case: the stored key of `name`. */
  private nameKey(name: string): string | undefined {
    const upper = name.toUpperCase();
    return [...this.names.keys()].find((k) => k.toUpperCase() === upper);
  }

  getName(name: string): { sheet: string; area: Area } | undefined {
    const k = this.nameKey(name);
    return k === undefined ? undefined : this.names.get(k);
  }

  /** The name as it was defined (its case), or undefined. */
  nameLabel(name: string): string | undefined {
    return this.nameKey(name);
  }

  /** Defined names, keyed by their name as defined. */
  exportNames(): [string, { sheet: string; area: Area }][] {
    return [...this.names];
  }

  /** Replaces every defined name (drafts). */
  importNames(names: [string, { sheet: string; area: Area }][]): void {
    this.names = new Map(names.map(([n, d]) => [n, { sheet: d.sheet, area: { ...d.area } }]));
    this.recalc();
  }

  /**
   * Renames a sheet: every reference to it, in formulas and names, takes the new name. The
   * name must already be valid (see validSheetName in the store).
   */
  renameSheet(old: string, next: string): void {
    const s = this.findSheet(old);
    if (s === undefined) throw new Error(`Unknown sheet ${old}`);
    const isOld = (n: string) => n.toLowerCase() === s.toLowerCase();
    const sheets = new Map<string, Map<number, CellData>>();
    for (const [name, map] of this.sheets) {
      for (const [k, d] of map) {
        if (d.input.kind !== 'formula') continue;
        const tokens = renameSheetTokens(d.input.tokens, isOld, next);
        if (tokens !== d.input.tokens) map.set(k, { ...d, input: formulaInput(tokens) });
      }
      sheets.set(name === s ? next : name, map);
    }
    this.sheets = sheets;
    for (const [name, def] of this.names) if (def.sheet === s) this.names.set(name, { ...def, sheet: next });
    this.tableList = this.tableList.map((t) => (t.sheet === s ? { ...t, sheet: next } : t));
    this.pivotList = this.pivotList.map((p) => ({
      ...p,
      ...(p.sheet === s ? { sheet: next } : {}),
      source: p.source.sheet === s ? { ...p.source, sheet: next } : p.source,
    }));
    this.recalc();
  }

  /** Moves a sheet so that it ends at position `index` in the tab order. */
  moveSheet(name: string, index: number): void {
    const s = this.findSheet(name);
    if (s === undefined) throw new Error(`Unknown sheet ${name}`);
    const order = [...this.sheets.keys()].filter((n) => n !== s);
    order.splice(Math.max(0, Math.min(index, order.length)), 0, s);
    this.sheets = new Map(order.map((n) => [n, this.sheets.get(n)!]));
    this.notify();
  }

  /**
   * Inserts or deletes whole rows or columns. References follow the cells (structure.ts); an
   * inserted row (column) takes the formats of the row above (column on the left), as with
   * Excel's default "Format Same As Above".
   */
  changeStructure(sheet: string, op: StructureOp): MoveResult {
    const s = this.findSheet(sheet);
    if (s === undefined) throw new Error(`Unknown sheet ${sheet}`);
    const map = this.sheets.get(s)!;
    const coordOf = (k: number) => (op.axis === 'row' ? Math.floor(k / MAX_COLS) : k % MAX_COLS);
    const limit = op.axis === 'row' ? MAX_ROWS : MAX_COLS;
    if (op.kind === 'insert') {
      // Excel refuses to push non-empty cells off the sheet
      for (const [k, d] of map)
        if (d.input.kind !== 'empty' && coordOf(k) + op.count >= limit && coordOf(k) >= op.at)
          return { ok: false, message: STRUCT_OFF_SHEET };
    }
    const rewrites: [Map<number, CellData>, number, CellData][] = [];
    for (const [fs, m] of this.sheets) {
      for (const [k, d] of m) {
        if (d.input.kind !== 'formula') continue;
        const r = adjustTokens(
          d.input.tokens,
          (name) => (name === undefined ? fs : (this.findSheet(name) ?? name)) === s,
          op,
        );
        if (!r.ok) return r;
        if (r.tokens !== d.input.tokens) rewrites.push([m, k, { ...d, input: formulaInput(r.tokens) }]);
      }
    }
    const names = new Map(this.names);
    for (const [name, def] of this.names) {
      if (def.sheet !== s) continue;
      const a = adjustArea(def.area, op);
      if (a === null) return { ok: false, message: STRUCT_NAME };
      if (a === undefined) return { ok: false, message: STRUCT_OFF_SHEET };
      names.set(name, { sheet: s, area: a });
    }
    for (const [m, k, d] of rewrites) m.set(k, d);
    this.names = names;
    const next = new Map<number, CellData>();
    for (const [k, d] of map) {
      const v = adjustCoord(coordOf(k), op);
      if (v === null || !Number.isFinite(v)) continue;
      const row = op.axis === 'row' ? v : Math.floor(k / MAX_COLS);
      const col = op.axis === 'col' ? v : k % MAX_COLS;
      next.set(key(row, col), d);
    }
    if (op.kind === 'insert') {
      // Inserted at the top (left), the formats come from the row below (column on the right)
      const from = op.at > 0 ? op.at - 1 : op.at;
      for (const [k, d] of map) {
        if (coordOf(k) !== from || d.format === 'general') continue;
        for (let i = 0; i < op.count; i++) {
          const row = op.axis === 'row' ? op.at + i : Math.floor(k / MAX_COLS);
          const col = op.axis === 'col' ? op.at + i : k % MAX_COLS;
          next.set(key(row, col), { input: { kind: 'empty' }, format: d.format });
        }
      }
    }
    this.sheets.set(s, next);
    this.recalc();
    return { ok: true };
  }

  // -------------------------------------------------------------------------------------------
  // Editing

  private sheetMap(sheet: string): Map<number, CellData> {
    const s = this.findSheet(sheet);
    if (s === undefined) throw new Error(`Unknown sheet ${sheet}`);
    return this.sheets.get(s)!;
  }

  private addr(a: string): { row: number; col: number } {
    const p = parseAddress(a);
    if (!p) throw new Error(`Invalid address ${a}`);
    return p;
  }

  private setData(sheet: string, a: string, input: CellInput, format?: string): void {
    const { row, col } = this.addr(a);
    const map = this.sheetMap(sheet);
    const prev = map.get(key(row, col));
    const fmt = format ?? prev?.format ?? 'general';
    if (input.kind === 'empty' && fmt === 'general') map.delete(key(row, col));
    else map.set(key(row, col), { input, format: fmt });
  }

  /** Stores a constant value (null clears the cell content). */
  setValue(sheet: string, a: string, value: Exclude<Scalar, { kind: 'empty' }> | null): void {
    this.setData(sheet, a, value === null ? { kind: 'empty' } : { kind: 'constant', value });
    this.recalc();
  }

  /** Stores a formula written in `locale`. The cell is unchanged when the formula is invalid. */
  setFormula(sheet: string, a: string, text: string, locale: Locale): InputResult {
    const r: ParseResult = parseFormula(text, locale);
    if (!r.ok) return r;
    const data = this.getData(sheet, a);
    let format: string | undefined;
    if ((!data || data.format === 'general') && r.ast.type === 'call' && AUTO_FORMATS[r.ast.name]) {
      // Excel formats the cell as a date when TODAY or DATE is entered in a General cell
      format = AUTO_FORMATS[r.ast.name];
    }
    // A defined name, a table and a column take the case of their definition (=taux becomes
    // =Taux, =ventes[montant] becomes =Ventes[Montant]), as in Excel
    const pos = this.addr(a);
    const label = (t: Token): Token => {
      if (t.t === 'name') {
        const l = this.nameLabel(t.v) ?? this.getTable(t.v)?.name;
        return l !== undefined && l !== t.v ? { ...t, v: l } : t;
      }
      if (t.t === 'sref') {
        const tb = t.table !== undefined ? this.getTable(t.table) : this.tableAt(sheet, pos.row, pos.col);
        if (!tb) return t;
        const i = this.tableColumnIndex(tb, t.col);
        const col = i >= 0 ? this.tableColumns(tb)[i]! : t.col;
        const table = t.table !== undefined ? tb.name : undefined;
        if (col === t.col && table === t.table) return t;
        return table === undefined ? { ...t, col } : { ...t, table, col };
      }
      return t;
    };
    const labelled = r.tokens.map(label);
    const input: CellInput = labelled.some((t, i) => t !== r.tokens[i])
      ? formulaInput(labelled)
      : { kind: 'formula', tokens: r.tokens, ast: r.ast };
    this.setData(sheet, a, input, format);
    this.recalc();
    return { ok: true };
  }

  /** What the student typed, interpreted like Excel (numbers, dates, formulas…). */
  setInput(sheet: string, a: string, raw: string, locale: Locale): InputResult {
    const data = this.getData(sheet, a);
    // In a Text cell, everything typed is kept as text, a formula included (Excel shows "=A1*2").
    if (data?.format === 'text' && raw !== '') {
      this.setData(sheet, a, { kind: 'constant', value: raw });
      this.recalc();
      return { ok: true };
    }
    const p = parseInput(raw, locale, this.today);
    if (p.kind === 'formula') return this.setFormula(sheet, a, p.text, locale);
    if (p.kind === 'empty') {
      this.setData(sheet, a, { kind: 'empty' });
    } else {
      const format = p.format && (!data || data.format === 'general') ? p.format : undefined;
      let value = p.value;
      // Automatic percent entry (Excel's default option): a plain number typed in a cell that is
      // already formatted as a percentage is read as a percentage, except numbers below 1 in size.
      // Negative numbers are divided too (UNVERIFIED #56).
      if (
        typeof value === 'number' &&
        !p.format &&
        (data?.format === 'percent0' || data?.format === 'percent2') &&
        Math.abs(value) >= 1
      )
        value = value / 100;
      this.setData(sheet, a, { kind: 'constant', value }, format);
    }
    this.recalc();
    return { ok: true };
  }

  clear(sheet: string, a: string): void {
    this.setData(sheet, a, { kind: 'empty' });
    this.recalc();
  }

  setFormat(sheet: string, a: string, format: string): void {
    const { row, col } = this.addr(a);
    const map = this.sheetMap(sheet);
    const prev = map.get(key(row, col));
    if (!prev && format === 'general') return;
    map.set(key(row, col), { input: prev?.input ?? { kind: 'empty' }, format });
    this.notify();
  }

  getFormat(sheet: string, a: string): string {
    return this.getData(sheet, a)?.format ?? 'general';
  }

  /** Copies a cell (content and format), adjusting relative references like a paste. */
  copyCell(fromSheet: string, from: string, toSheet: string, to: string): void {
    const src = this.getData(fromSheet, from);
    const p = this.addr(from);
    const q = this.addr(to);
    this.setCellAt(toSheet, q.row, q.col, src && shiftedData(src, q.row - p.row, q.col - p.col));
  }

  // -------------------------------------------------------------------------------------------
  // Raw cell access, batches and snapshots (used by the simulator store)

  getCellAt(sheet: string, row: number, col: number): CellData | undefined {
    return this.sheetMap(sheet).get(key(row, col));
  }

  /** Stores raw cell data (undefined deletes the cell). */
  setCellAt(sheet: string, row: number, col: number, data: CellData | undefined): void {
    const map = this.sheetMap(sheet);
    if (!data || (data.input.kind === 'empty' && data.format === 'general')) map.delete(key(row, col));
    else map.set(key(row, col), data);
    this.recalc();
  }

  /** Runs several changes with a single recalculation at the end. */
  batch<T>(fn: () => T): T {
    this.batchDepth++;
    try {
      return fn();
    } finally {
      this.batchDepth--;
      if (this.batchDepth === 0 && this.dirty) this.recalc();
    }
  }

  private batchDepth = 0;
  private dirty = false;

  /** Copy of the cells and names. Cell data objects are never mutated, so sharing them is safe. */
  exportState(): WorkbookState {
    return {
      sheets: [...this.sheets].map(([name, map]) => [name, [...map]]),
      names: [...this.names],
      tables: this.tableList.map(copyTable),
      pivots: this.pivotList.map(copyPivot),
    };
  }

  importState(state: WorkbookState): void {
    this.sheets = new Map(state.sheets.map(([name, cells]) => [name, new Map(cells)]));
    this.names = new Map(state.names);
    this.tableList = (state.tables ?? []).map(copyTable);
    this.pivotList = (state.pivots ?? []).map(copyPivot);
    this.recalc();
  }

  // -------------------------------------------------------------------------------------------
  // PivotTables (docs/FONCTIONS.md §7.13)

  pivots(): PivotDef[] {
    return this.pivotList.map(copyPivot);
  }

  pivotAt(sheet: string, row: number, col: number): PivotDef | undefined {
    const s = this.findSheet(sheet) ?? sheet;
    const p = this.pivotList.find((x) => x.sheet === s && inside(row, col, x.area));
    return p && copyPivot(p);
  }

  /** Replaces every PivotTable (restoring a draft). */
  replacePivots(defs: PivotDef[]): void {
    this.pivotList = defs.map(copyPivot);
  }

  /** Adds or replaces (same name, without case) a PivotTable. Its cells are written by the caller. */
  setPivot(def: PivotDef): void {
    const upper = def.name.toUpperCase();
    const i = this.pivotList.findIndex((x) => x.name.toUpperCase() === upper);
    const p = copyPivot({ ...def, sheet: this.findSheet(def.sheet) ?? def.sheet });
    if (i >= 0) this.pivotList[i] = p;
    else this.pivotList.push(p);
  }

  // -------------------------------------------------------------------------------------------
  // Tables (docs/FONCTIONS.md §7.12)

  tables(): TableDef[] {
    return this.tableList.map(copyTable);
  }

  /** Tables compare without case, like names. */
  getTable(name: string): TableDef | undefined {
    const upper = name.toUpperCase();
    const t = this.tableList.find((x) => x.name.toUpperCase() === upper);
    return t && copyTable(t);
  }

  /** The table that contains a cell (header and data rows), or undefined. */
  tableAt(sheet: string, row: number, col: number): TableDef | undefined {
    const s = this.findSheet(sheet) ?? sheet;
    const t = this.tableList.find(
      (x) =>
        x.sheet === s &&
        row >= x.area.top &&
        row <= x.area.bottom &&
        col >= x.area.left &&
        col <= x.area.right,
    );
    return t && copyTable(t);
  }

  /** Column names: the texts of the header cells. */
  tableColumns(t: TableDef): string[] {
    const out: string[] = [];
    for (let c = t.area.left; c <= t.area.right; c++) {
      const v = this.valueAt(t.sheet, t.area.top, c);
      out.push(isEmpty(v) ? '' : typeof v === 'string' ? v : String(v));
    }
    return out;
  }

  /** Index of a column (without case), or -1. */
  tableColumnIndex(t: TableDef, col: string): number {
    const upper = col.toUpperCase();
    return this.tableColumns(t).findIndex((c) => c.toUpperCase() === upper);
  }

  /** Adds or replaces (same name) a table; the caller has checked the name and the area. */
  setTable(def: TableDef): void {
    const upper = def.name.toUpperCase();
    const i = this.tableList.findIndex((x) => x.name.toUpperCase() === upper);
    const s = this.findSheet(def.sheet) ?? def.sheet;
    const t = copyTable({ ...def, sheet: s });
    if (i >= 0) this.tableList[i] = t;
    else this.tableList.push(t);
    this.recalc();
  }

  removeTable(name: string): void {
    const upper = name.toUpperCase();
    this.tableList = this.tableList.filter((x) => x.name.toUpperCase() !== upper);
    this.recalc();
  }

  /** Renames a table: every structured reference to it follows (Excel). */
  renameTable(old: string, next: string): void {
    const t = this.getTable(old);
    if (!t) throw new Error(`Unknown table ${old}`);
    const upper = t.name.toUpperCase();
    // Structured references and the bare table name (=ROWS(Tableau1)) follow
    const map = (tokens: Token[]): Token[] =>
      tokens.map((k) =>
        k.t === 'sref' && k.table?.toUpperCase() === upper
          ? { ...k, table: next }
          : k.t === 'name' && k.v.toUpperCase() === upper
            ? { ...k, v: next }
            : k,
      );
    this.rewriteFormulas(map);
    this.tableList = this.tableList.map((x) => ({
      ...x,
      ...(x.name === t.name ? { name: next } : {}),
      calc: x.calc.map(([i, tokens]) => [i, map(tokens)] as [number, Token[]]),
    }));
    // A PivotTable built on the table follows its name
    this.pivotList = this.pivotList.map((p) =>
      p.source.table?.toUpperCase() === upper ? { ...p, source: { ...p.source, table: next } } : p,
    );
    this.recalc();
  }

  /**
   * Renames a column: its header cell takes the new text and every structured reference to it
   * follows, in and outside the table (Excel).
   */
  renameTableColumn(table: string, index: number, next: string): void {
    const t = this.getTable(table);
    if (!t) throw new Error(`Unknown table ${table}`);
    const old = this.tableColumns(t)[index]!.toUpperCase();
    const upper = t.name.toUpperCase();
    /** `own`: the formula is in the table, where [Col] without a table name refers to it. */
    const map = (tokens: Token[], own: boolean): Token[] =>
      tokens.map((k) =>
        k.t === 'sref' &&
        k.col.toUpperCase() === old &&
        (k.table !== undefined ? k.table.toUpperCase() === upper : own)
          ? { ...k, col: next }
          : k,
      );
    this.rewriteFormulas((tokens, sheet, row, col) =>
      map(
        tokens,
        sheet === t.sheet &&
          row >= t.area.top &&
          row <= t.area.bottom &&
          col >= t.area.left &&
          col <= t.area.right,
      ),
    );
    // Formulas of the calculated columns, used when a table grows
    this.tableList = this.tableList.map((x) => ({
      ...x,
      calc: x.calc.map(([i, tokens]) => [i, map(tokens, x.name === t.name)] as [number, Token[]]),
    }));
    this.setData(t.sheet, formatAddress({ row: t.area.top, col: t.area.left + index }), {
      kind: 'constant',
      value: next,
    });
    this.recalc();
  }

  private rewriteFormulas(f: (tokens: Token[], sheet: string, row: number, col: number) => Token[]): void {
    for (const [sheet, map] of this.sheets)
      for (const [k, d] of map) {
        if (d.input.kind !== 'formula') continue;
        const tokens = f(d.input.tokens, sheet, Math.floor(k / MAX_COLS), k % MAX_COLS);
        if (tokens.some((x, i) => x !== (d.input as { tokens: Token[] }).tokens[i]))
          map.set(k, { ...d, input: formulaInput(tokens) });
      }
  }

  /** Cells of a structured reference written in (sheet, row, col). */
  resolveStructured(ref: StructuredRef, sheet: string, row?: number, col?: number): RangeValue | ExcelError {
    const t =
      ref.table !== undefined
        ? this.getTable(ref.table)
        : row !== undefined && col !== undefined
          ? this.tableAt(sheet, row, col)
          : undefined;
    if (!t) return err('REF');
    const i = this.tableColumnIndex(t, ref.col);
    if (i < 0) return err('REF');
    const c = t.area.left + i;
    if (ref.row) {
      const s = this.findSheet(sheet) ?? sheet;
      if (row === undefined || s !== t.sheet || row <= t.area.top || row > t.area.bottom) return err('VALUE');
      return { kind: 'range', sheet: t.sheet, top: row, left: c, bottom: row, right: c };
    }
    // A table with no data row: Excel keeps one empty data row, the simulator always has one
    return { kind: 'range', sheet: t.sheet, top: t.area.top + 1, left: c, bottom: t.area.bottom, right: c };
  }

  /** Cells that hold something (content or format), as one area; null on an empty sheet. */
  usedArea(sheet: string): Area | null {
    const s = this.findSheet(sheet) ?? sheet;
    const { rows, cols } = this.usedSize(s);
    if (rows === 0) return null;
    let top = Infinity;
    let left = Infinity;
    for (const k of this.sheets.get(s)?.keys() ?? []) {
      top = Math.min(top, Math.floor(k / MAX_COLS));
      left = Math.min(left, k % MAX_COLS);
    }
    for (const sp of this.spills.values()) {
      if (sp.sheet !== s) continue;
      top = Math.min(top, sp.row);
      left = Math.min(left, sp.col);
    }
    return { top, left, bottom: rows - 1, right: cols - 1 };
  }

  /** Anchor of the spill covering a cell other than the anchor itself. */
  spillGhostAnchor(sheet: string, row: number, col: number): { row: number; col: number } | null {
    const owner = this.spillOwner.get(cellId(this.findSheet(sheet) ?? sheet, row, col));
    if (!owner) return null;
    const sp = this.spills.get(owner)!;
    return { row: sp.row, col: sp.col };
  }

  /**
   * Cut and paste: moves an area. The moved formulas keep their references, references to the
   * moved cells follow them, and references to the overwritten cells become #REF! (docs/FONCTIONS.md
   * §7.6). A range reference with only one corner moved or overwritten is refused: its exact
   * behaviour is not documented.
   */
  moveArea(sheet: string, src: Area, top: number, left: number): MoveResult {
    const s = this.findSheet(sheet);
    if (s === undefined) throw new Error(`Unknown sheet ${sheet}`);
    const dr = top - src.top;
    const dc = left - src.left;
    const dest: Area = { top, left, bottom: src.bottom + dr, right: src.right + dc };
    if (dr === 0 && dc === 0) return { ok: true };
    for (const sp of this.spills.values()) {
      if (sp.sheet !== s) continue;
      const area = {
        top: sp.row,
        left: sp.col,
        bottom: sp.row + sp.values.length - 1,
        right: sp.col + sp.values[0]!.length - 1,
      };
      if (intersects(area, src) && !inside(sp.row, sp.col, src)) return { ok: false, message: MOVE_SPILL };
    }
    const rewrites: [Map<number, CellData>, number, CellData][] = [];
    for (const [fs, map] of this.sheets) {
      for (const [k, d] of map) {
        if (d.input.kind !== 'formula') continue;
        const r = moveTokens(
          d.input.tokens,
          (name) => (name === undefined ? fs : (this.findSheet(name) ?? name)) === s,
          src,
          dest,
          dr,
          dc,
        );
        if (!r.ok) return r;
        if (r.tokens !== d.input.tokens) rewrites.push([map, k, { ...d, input: formulaInput(r.tokens) }]);
      }
    }
    const names = new Map(this.names);
    for (const [name, def] of this.names) {
      if (def.sheet !== s) continue;
      const a = def.area;
      const tl = inside(a.top, a.left, src);
      const br = inside(a.bottom, a.right, src);
      if (tl && br)
        names.set(name, {
          sheet: s,
          area: { top: a.top + dr, left: a.left + dc, bottom: a.bottom + dr, right: a.right + dc },
        });
      else if (tl || br || intersects(a, dest)) return { ok: false, message: MOVE_PARTIAL };
    }
    for (const [map, k, d] of rewrites) map.set(k, d);
    this.names = names;
    const map = this.sheets.get(s)!;
    const moved: [number, number, CellData | undefined][] = [];
    for (let r = src.top; r <= src.bottom; r++) {
      for (let c = src.left; c <= src.right; c++) {
        moved.push([r + dr, c + dc, map.get(key(r, c))]);
        map.delete(key(r, c));
      }
    }
    for (const [r, c, d] of moved) {
      if (d) map.set(key(r, c), d);
      else map.delete(key(r, c));
    }
    this.recalc();
    return { ok: true };
  }

  // -------------------------------------------------------------------------------------------
  // Reading

  getData(sheet: string, a: string): CellData | undefined {
    const { row, col } = this.addr(a);
    return this.sheetMap(sheet).get(key(row, col));
  }

  /** getValue by position. */
  getCellValueAt(sheet: string, row: number, col: number): Scalar {
    return this.valueAt(this.findSheet(sheet) ?? sheet, row, col);
  }

  /** Stored or calculated value; spilled values included. EMPTY for an empty cell. */
  getValue(sheet: string, a: string): Scalar {
    const { row, col } = this.addr(a);
    return this.valueAt(this.findSheet(sheet) ?? sheet, row, col);
  }

  private valueAt(sheet: string, row: number, col: number): Scalar {
    const data = this.sheets.get(sheet)?.get(key(row, col));
    if (data && data.input.kind === 'formula') return this.computed.get(cellId(sheet, row, col)) ?? 0;
    if (data && data.input.kind === 'constant') return data.input.value;
    const owner = this.spillOwner.get(cellId(sheet, row, col));
    if (owner) {
      const s = this.spills.get(owner)!;
      return s.values[row - s.row]![col - s.col]!;
    }
    return EMPTY;
  }

  /** Formula text in a language, or undefined when the cell has no formula. */
  getFormula(sheet: string, a: string, locale: Locale): string | undefined {
    const d = this.getData(sheet, a);
    return d?.input.kind === 'formula' ? printFormula(d.input.tokens, locale) : undefined;
  }

  /** Content shown in the formula bar: the formula, or the stored value (15 digits). */
  getEditText(sheet: string, a: string, locale: Locale): string {
    const d = this.getData(sheet, a);
    if (!d || d.input.kind === 'empty') return '';
    if (d.input.kind === 'formula') return printFormula(d.input.tokens, locale);
    const v = d.input.value;
    if (typeof v === 'string') return /^[=+-]/.test(v) || this.looksNumeric(v, locale) ? `'${v}` : v;
    if (typeof v === 'number') {
      if (['shortDate', 'longDate', 'dayMonth', 'dateTime', 'time', 'timeHM'].includes(d.format)) {
        return formatValue(
          v,
          d.format === 'time' || d.format === 'timeHM'
            ? 'time'
            : d.format === 'dateTime'
              ? 'dateTime'
              : 'shortDate',
          locale,
        );
      }
      if (d.format === 'percent0' || d.format === 'percent2') return `${formatEditValue(v * 100, locale)}%`;
      return formatEditValue(v, locale);
    }
    return formatValue(v, 'general', locale);
  }

  private looksNumeric(v: string, locale: Locale): boolean {
    return (
      parseInput(v, locale, this.today).kind === 'constant' &&
      typeof (parseInput(v, locale, this.today) as { value: unknown }).value !== 'string'
    );
  }

  /** Displayed value with the cell format. */
  getDisplay(sheet: string, a: string, locale: Locale): string {
    const v = this.getValue(sheet, a);
    const fmt = this.getFormat(sheet, a);
    try {
      return formatValue(v, fmt, locale);
    } catch {
      return formatValue(v, 'general', locale);
    }
  }

  // -------------------------------------------------------------------------------------------
  // Dependencies, cycles, spills

  dependentsOf(sheet: string, a: string): string[] {
    const { row, col } = this.addr(a);
    const s = this.findSheet(sheet) ?? sheet;
    const direct = new Set<string>();
    for (const [id, deps] of this.precedentsByFormula) {
      if (
        deps.some(
          (d) =>
            d.sheet === s &&
            row >= d.area.top &&
            row <= d.area.bottom &&
            col >= d.area.left &&
            col <= d.area.right,
        )
      ) {
        direct.add(id);
      }
    }
    const all = new Set(direct);
    for (const d of direct) for (const r of reachable(this.graph, d)) all.add(r);
    return [...all].sort();
  }

  circularCells(): string[] {
    return [...this.circular].sort();
  }

  spillRange(sheet: string, a: string): string | null {
    const { row, col } = this.addr(a);
    const s = this.spills.get(cellId(this.findSheet(sheet) ?? sheet, row, col));
    if (!s) return null;
    return formatArea({
      top: s.row,
      left: s.col,
      bottom: s.row + s.values.length - 1,
      right: s.col + s.values[0]!.length - 1,
    });
  }

  spillAnchorOf(sheet: string, a: string): string | null {
    const { row, col } = this.addr(a);
    const owner = this.spillOwner.get(cellId(this.findSheet(sheet) ?? sheet, row, col));
    if (!owner) return null;
    const s = this.spills.get(owner)!;
    return formatAddress({ row: s.row, col: s.col });
  }

  setLocale(locale: Locale): void {
    this.locale = locale;
    this.recalc();
  }

  // -------------------------------------------------------------------------------------------
  // Change notification (for React)

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getVersion(): number {
    return this.version;
  }

  private notify(): void {
    this.version++;
    for (const l of this.listeners) l();
  }

  // -------------------------------------------------------------------------------------------
  // Recalculation

  private precedentsByFormula = new Map<string, { sheet: string; area: Area }[]>();

  private formulaCells(): { id: string; sheet: string; row: number; col: number; ast: Ast }[] {
    const out: { id: string; sheet: string; row: number; col: number; ast: Ast }[] = [];
    for (const [sheet, map] of this.sheets) {
      for (const [k, d] of map) {
        if (d.input.kind !== 'formula') continue;
        const row = Math.floor(k / MAX_COLS);
        const col = k % MAX_COLS;
        out.push({ id: cellId(sheet, row, col), sheet, row, col, ast: d.input.ast });
      }
    }
    return out;
  }

  /** Areas read by a formula (cells, ranges, names, spill references). */
  private precedents(f: {
    sheet: string;
    row: number;
    col: number;
    ast: Ast;
  }): { sheet: string; area: Area; spillAnchor?: boolean }[] {
    const out: { sheet: string; area: Area; spillAnchor?: boolean }[] = [];
    walk(f.ast, (n) => {
      const sheetOf = (s?: string) => (s === undefined ? f.sheet : (this.findSheet(s) ?? s));
      if (n.type === 'cell')
        out.push({ sheet: sheetOf(n.sheet), area: { top: n.row, left: n.col, bottom: n.row, right: n.col } });
      else if (n.type === 'area')
        out.push({
          sheet: sheetOf(n.sheet),
          area: { top: n.top, left: n.left, bottom: n.bottom, right: n.right },
        });
      else if (n.type === 'spill') {
        out.push({
          sheet: sheetOf(n.sheet),
          area: { top: n.row, left: n.col, bottom: n.row, right: n.col },
          spillAnchor: true,
        });
      } else if (n.type === 'name') {
        const def = this.getName(n.name);
        if (def) out.push({ sheet: def.sheet, area: def.area });
        else {
          const t = this.getTable(n.name);
          if (t) out.push({ sheet: t.sheet, area: { ...t.area, top: t.area.top + 1 } });
        }
      } else if (n.type === 'sref') {
        const r = this.resolveStructured(n, f.sheet, f.row, f.col);
        if (!(r instanceof ExcelError)) out.push({ sheet: r.sheet, area: r });
        // Its header too: renaming a column changes the result (#REF!)
        const t = n.table !== undefined ? this.getTable(n.table) : this.tableAt(f.sheet, f.row, f.col);
        if (t) out.push({ sheet: t.sheet, area: { ...t.area, bottom: t.area.top } });
      }
    });
    return out;
  }

  private buildGraph(formulas: ReturnType<Workbook['formulaCells']>): Graph {
    const edges = new Map<string, Set<string>>();
    const footprint = formulas.map((g) => {
      const s = this.spills.get(g.id);
      return {
        id: g.id,
        sheet: g.sheet,
        area: s
          ? {
              top: s.row,
              left: s.col,
              bottom: s.row + s.values.length - 1,
              right: s.col + s.values[0]!.length - 1,
            }
          : { top: g.row, left: g.col, bottom: g.row, right: g.col },
      };
    });
    this.precedentsByFormula.clear();
    for (const f of formulas) {
      const precs = this.precedents(f);
      this.precedentsByFormula.set(f.id, precs);
      for (const p of precs) {
        for (const g of footprint) {
          if (g.sheet !== p.sheet) continue;
          const a = g.area;
          const b = p.area;
          if (a.top <= b.bottom && a.bottom >= b.top && a.left <= b.right && a.right >= b.left) {
            if (!edges.has(g.id)) edges.set(g.id, new Set());
            edges.get(g.id)!.add(f.id);
          }
        }
      }
    }
    return { nodes: formulas.map((f) => f.id), edges };
  }

  private context(sheet: string, pos?: { row: number; col: number }): EvalContext {
    return {
      ...(pos ? { row: pos.row, col: pos.col } : {}),
      resolveStructured: (ref) => this.resolveStructured(ref, sheet, pos?.row, pos?.col),
      locale: this.locale,
      today: this.today,
      now: this.today + this.timeOfDay,
      sheet,
      sheetExists: (s) => this.findSheet(s) !== undefined,
      getCell: (s, r, c) => this.valueAt(this.findSheet(s) ?? s, r, c),
      usedSize: (s) => this.usedSize(this.findSheet(s) ?? s),
      resolveName: (name) => {
        const def = this.getName(name);
        if (!def) {
          // A table name alone: its data rows (Excel)
          const t = this.getTable(name);
          if (!t) return undefined;
          const r: RangeValue = { kind: 'range', sheet: t.sheet, ...t.area, top: t.area.top + 1 };
          return r;
        }
        const r: RangeValue = { kind: 'range', sheet: def.sheet, ...def.area };
        return r;
      },
      spillRange: (s, r, c) => {
        const sp = this.spills.get(cellId(this.findSheet(s) ?? s, r, c));
        if (!sp) return undefined;
        const v: RangeValue = {
          kind: 'range',
          sheet: sp.sheet,
          top: sp.row,
          left: sp.col,
          bottom: sp.row + sp.values.length - 1,
          right: sp.col + sp.values[0]!.length - 1,
        };
        return v;
      },
    };
  }

  /**
   * Value of a canonical formula as if it were in (row, col) of `sheet`, without storing it
   * (conditional formatting). An array result gives its top-left value.
   */
  evaluateAt(sheet: string, tokens: Token[]): Scalar {
    try {
      const ctx = this.context(sheet);
      const r = finalizeResult(evaluate(parseCanonicalTokens(tokens), ctx), ctx);
      return Array.isArray(r) ? r[0]![0]! : r;
    } catch {
      return err('REF');
    }
  }

  private usedSize(sheet: string): { rows: number; cols: number } {
    let rows = 0;
    let cols = 0;
    for (const k of this.sheets.get(sheet)?.keys() ?? []) {
      rows = Math.max(rows, Math.floor(k / MAX_COLS) + 1);
      cols = Math.max(cols, (k % MAX_COLS) + 1);
    }
    for (const s of this.spills.values()) {
      if (s.sheet !== sheet) continue;
      rows = Math.max(rows, s.row + s.values.length);
      cols = Math.max(cols, s.col + s.values[0]!.length);
    }
    return { rows, cols };
  }

  private recalc(): void {
    if (this.batchDepth > 0) {
      this.dirty = true;
      return;
    }
    this.dirty = false;
    const formulas = this.formulaCells();
    const byId = new Map(formulas.map((f) => [f.id, f]));
    // Spill ranges influence dependencies, so iterate until they are stable.
    for (let pass = 0; pass < 6; pass++) {
      const before = this.spillSignature();
      this.graph = this.buildGraph(formulas);
      const { order, circular } = orderGraph(this.graph);
      this.circular = circular;
      this.computed.clear();
      this.spills.clear();
      this.spillOwner.clear();
      // Cells in a circular reference display 0 (iterative calculation is off, as in Excel).
      for (const id of circular) this.computed.set(id, 0);
      for (const id of order) {
        if (circular.has(id)) continue;
        const f = byId.get(id)!;
        this.evaluateCell(f);
      }
      if (this.spillSignature() === before) break;
    }
    this.notify();
  }

  private spillSignature(): string {
    return [...this.spills.entries()]
      .map(([id, s]) => `${id}:${s.values.length}x${s.values[0]!.length}`)
      .sort()
      .join('|');
  }

  private evaluateCell(f: { id: string; sheet: string; row: number; col: number; ast: Ast }): void {
    const ctx = this.context(f.sheet, f);
    let result: Scalar | Scalar[][];
    try {
      result = finalizeResult(evaluate(f.ast, ctx), ctx);
    } catch (e) {
      // Internal error of the engine: never show a fake Excel value
      console.error('Formula engine error', f.id, e);
      result = err('VALUE');
    }
    if (!Array.isArray(result)) {
      this.computed.set(f.id, result);
      return;
    }
    const rows = result.length;
    const cols = result[0]!.length;
    if (
      f.row + rows > MAX_ROWS ||
      f.col + cols > MAX_COLS ||
      !this.canSpill(f, rows, cols) ||
      this.spillsInTable(f, rows, cols)
    ) {
      this.computed.set(f.id, err('SPILL'));
      return;
    }
    this.spills.set(f.id, { sheet: f.sheet, row: f.row, col: f.col, values: result });
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r === 0 && c === 0) continue;
        this.spillOwner.set(cellId(f.sheet, f.row + r, f.col + c), f.id);
      }
    }
    this.computed.set(f.id, result[0]![0]!);
  }

  /** Dynamic arrays cannot spill in a table (#SPILL!, as in Excel). */
  private spillsInTable(f: { sheet: string; row: number; col: number }, rows: number, cols: number): boolean {
    const area = { top: f.row, left: f.col, bottom: f.row + rows - 1, right: f.col + cols - 1 };
    // A spill into a table or a PivotTable gives #SPILL! in Excel
    return (
      this.tableList.some((t) => t.sheet === f.sheet && intersects(t.area, area)) ||
      this.pivotList.some((p) => p.sheet === f.sheet && intersects(p.area, area))
    );
  }

  /** The spill range must contain only empty cells that no other spill already uses. */
  private canSpill(f: { sheet: string; row: number; col: number }, rows: number, cols: number): boolean {
    const map = this.sheets.get(f.sheet)!;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r === 0 && c === 0) continue;
        const d = map.get(key(f.row + r, f.col + c));
        if (d && d.input.kind !== 'empty') return false;
        if (this.spillOwner.has(cellId(f.sheet, f.row + r, f.col + c))) return false;
      }
    }
    return true;
  }
}

const inside = (row: number, col: number, a: Area): boolean =>
  row >= a.top && row <= a.bottom && col >= a.left && col <= a.right;
const intersects = (a: Area, b: Area): boolean =>
  a.top <= b.bottom && a.bottom >= b.top && a.left <= b.right && a.right >= b.left;

/** Formula input from canonical tokens; an unparsable result degrades to =#REF! (never throws). */
function formulaInput(tokens: Token[]): CellInput {
  try {
    return { kind: 'formula', tokens, ast: parseCanonicalTokens(tokens) };
  } catch {
    const fallback: Token[] = [
      { t: 'op', v: '=' },
      { t: 'err', code: 'REF' },
    ];
    return { kind: 'formula', tokens: fallback, ast: parseCanonicalTokens(fallback) };
  }
}

/** Cell data pasted dr rows and dc columns away: relative references move. */
export function shiftedData(data: CellData, dr: number, dc: number): CellData {
  if (data.input.kind !== 'formula') return data;
  return { ...data, input: formulaInput(shiftTokens(data.input.tokens, dr, dc)) };
}

type CellRefToken = Extract<Token, { t: 'ref' }> & { ref: { kind: 'cell' } };
const isCellRef = (t: Token | undefined): t is CellRefToken => t?.t === 'ref' && t.ref.kind === 'cell';

/** References of a formula after a move (see Workbook.moveArea). Returns the same array when unchanged. */
function moveTokens(
  tokens: Token[],
  onSheet: (name: string | undefined) => boolean,
  src: Area,
  dest: Area,
  dr: number,
  dc: number,
): { ok: true; tokens: Token[] } | { ok: false; message: string } {
  const out: Token[] = [];
  let changed = false;
  const shift = (t: CellRefToken): Token => ({
    ...t,
    ref: { ...t.ref, row: t.ref.row + dr, col: t.ref.col + dc },
  });
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (!isCellRef(t) || !onSheet(t.sheet)) {
      out.push(t);
      // Sheet2!A1:B2: the end of the range has no sheet name but belongs to Sheet2
      let j = i + 1;
      while (tokens[j]?.t === 'ws') j++;
      let k = j + 1;
      while (tokens[k]?.t === 'ws') k++;
      const sep = tokens[j];
      if (isCellRef(t) && sep?.t === 'op' && sep.v === ':' && isCellRef(tokens[k])) {
        out.push(...tokens.slice(i + 1, k + 1));
        i = k;
      }
      continue;
    }
    let colon = i + 1;
    while (tokens[colon]?.t === 'ws') colon++;
    let endIdx = colon + 1;
    while (tokens[endIdx]?.t === 'ws') endIdx++;
    const c = tokens[colon];
    const end = tokens[endIdx];
    if (c?.t === 'op' && c.v === ':' && isCellRef(end)) {
      const a: Area = {
        top: Math.min(t.ref.row, end.ref.row),
        left: Math.min(t.ref.col, end.ref.col),
        bottom: Math.max(t.ref.row, end.ref.row),
        right: Math.max(t.ref.col, end.ref.col),
      };
      const aIn = inside(t.ref.row, t.ref.col, src);
      const bIn = inside(end.ref.row, end.ref.col, src);
      if (aIn && bIn) {
        out.push(shift(t), ...tokens.slice(i + 1, endIdx), shift(end));
        changed = true;
      } else if (aIn || bIn) {
        return { ok: false, message: MOVE_PARTIAL };
      } else if (intersects(a, dest)) {
        if (a.top < dest.top || a.left < dest.left || a.bottom > dest.bottom || a.right > dest.right)
          return { ok: false, message: MOVE_PARTIAL };
        out.push({ t: 'err', code: 'REF' });
        changed = true;
      } else {
        out.push(...tokens.slice(i, endIdx + 1));
      }
      i = endIdx;
      continue;
    }
    if (inside(t.ref.row, t.ref.col, src)) {
      out.push(shift(t));
      changed = true;
    } else if (inside(t.ref.row, t.ref.col, dest)) {
      out.push({ t: 'err', code: 'REF' });
      changed = true;
      const next = tokens[i + 1];
      if (next?.t === 'op' && next.v === '#') i++;
    } else {
      out.push(t);
    }
  }
  return { ok: true, tokens: changed ? out : tokens };
}

export { ExcelError, isEmpty, CONVENTIONS };
