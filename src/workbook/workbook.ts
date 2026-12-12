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
import { shiftTokens } from './refAdjust';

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

  defineName(name: string, sheet: string, ref: string): void {
    const area = parseArea(ref.replace(/\$/g, ''));
    if (!area) throw new Error(`Invalid reference ${ref}`);
    this.names.set(name.toUpperCase(), { sheet, area });
    this.recalc();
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
    this.setData(sheet, a, { kind: 'formula', tokens: r.tokens, ast: r.ast }, format);
    this.recalc();
    return { ok: true };
  }

  /** What the student typed, interpreted like Excel (numbers, dates, formulas…). */
  setInput(sheet: string, a: string, raw: string, locale: Locale): InputResult {
    const data = this.getData(sheet, a);
    if (data?.format === 'text' && raw !== '' && !raw.startsWith('=')) {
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
      this.setData(sheet, a, { kind: 'constant', value: p.value }, format);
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
    if (!src) {
      this.sheetMap(toSheet).delete(key(q.row, q.col));
      this.recalc();
      return;
    }
    let input: CellInput = src.input;
    if (input.kind === 'formula') {
      let tokens = shiftTokens(input.tokens, q.row - p.row, q.col - p.col);
      let ast;
      try {
        ast = parseCanonicalTokens(tokens);
      } catch {
        // Safety net: a copy must never throw; an unparsable result degrades to #REF!
        tokens = [
          { t: 'op', v: '=' },
          { t: 'err', code: 'REF' },
        ];
        ast = parseCanonicalTokens(tokens);
      }
      input = { kind: 'formula', tokens, ast };
    }
    this.sheetMap(toSheet).set(key(q.row, q.col), { input, format: src.format });
    this.recalc();
  }

  // -------------------------------------------------------------------------------------------
  // Reading

  getData(sheet: string, a: string): CellData | undefined {
    const { row, col } = this.addr(a);
    return this.sheetMap(sheet).get(key(row, col));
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
  private precedents(f: { sheet: string; ast: Ast }): { sheet: string; area: Area; spillAnchor?: boolean }[] {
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
        const def = this.names.get(n.name.toUpperCase());
        if (def) out.push({ sheet: def.sheet, area: def.area });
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

  private context(sheet: string): EvalContext {
    return {
      locale: this.locale,
      today: this.today,
      now: this.today + this.timeOfDay,
      sheet,
      sheetExists: (s) => this.findSheet(s) !== undefined,
      getCell: (s, r, c) => this.valueAt(this.findSheet(s) ?? s, r, c),
      usedSize: (s) => this.usedSize(this.findSheet(s) ?? s),
      resolveName: (name) => {
        const def = this.names.get(name.toUpperCase());
        if (!def) return undefined;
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
    const ctx = this.context(f.sheet);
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
    if (f.row + rows > MAX_ROWS || f.col + cols > MAX_COLS || !this.canSpill(f, rows, cols)) {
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

export { ExcelError, isEmpty, CONVENTIONS };
