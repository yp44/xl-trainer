/**
 * WorkbookStore: everything the simulator needs beyond the workbook model. Selection and
 * keyboard navigation, typing, clipboard, fill handle, sort, filter, formats, undo/redo,
 * feature flags and the action log used by exercises. Pure TypeScript: the React components
 * only translate DOM events into calls to this store.
 */
import { formatAddress, formatArea, parseArea, type Area, type CellAddress } from '../engine/address';
import { parseFormula, printFormula, translateFormula } from '../engine/formula';
import { localizeFunction } from '../engine/locale/functions';
import type { Locale } from '../engine/locale/locale';
import { EMPTY, ExcelError, isEmpty, type ErrorCode, type Scalar } from '../engine/values';
import { planFill } from './autofill';
import { DISABLED_MESSAGE, resolveFeatures, type FeatureFlags, type ResolvedFeatures } from './features';
import { parseInput } from './input';
import { shiftedData, Workbook, type CellData, type WorkbookState } from './workbook';

export type Pos = CellAddress;

export interface SheetSelection {
  /** Corner where the selection started (fixed while extending). */
  anchor: Pos;
  /** Opposite corner (moved by Shift+arrows). */
  focus: Pos;
  /** Active cell: where typing goes. Inside the selection. */
  active: Pos;
}

export type ActionName =
  | 'edit'
  | 'clear'
  | 'fillHandle'
  | 'fillDown'
  | 'fillRight'
  | 'f4'
  | 'copyPaste'
  | 'cutPaste'
  | 'autosum'
  | 'sort'
  | 'filter'
  | 'format'
  | 'sheet';

export type StoreEvent =
  { type: 'selection'; range: string; active: string } | { type: 'action'; action: ActionName };

export type StoreResult =
  { ok: true } | { ok: false; message: string; hint?: string; position?: number; fix?: string };

export interface StoreOptions {
  workbook?: Workbook;
  rows?: number;
  cols?: number;
  features?: FeatureFlags;
  language?: Locale;
  today?: number;
  sheets?: string[];
  /** Areas the student cannot change (on the first sheet). */
  locked?: Area[];
  /** Bold text and notes, by "row,col" on the first sheet. */
  decorations?: Map<string, CellDecoration>;
}

export interface CellDecoration {
  bold?: boolean;
  note?: string;
}

export interface CellInfo {
  address: string;
  value: Scalar;
  display: string;
  align: 'left' | 'right' | 'center';
  error?: ErrorCode;
  /** Formula text in the function language. */
  formula?: string;
  /** Address of the anchor when the cell shows a spilled value. */
  spillAnchor?: string;
}

interface FilterState {
  area: Area;
  /** Allowed labels per column offset; a missing column is not filtered. */
  columns: Map<number, string[]>;
  hidden: Set<number>;
}

interface Clipboard {
  mode: 'copy' | 'cut';
  sheet: string;
  area: Area;
  /** Visible rows of the copied area (rows hidden by a filter are not copied). */
  rows: number[];
}

interface Snapshot {
  wb: WorkbookState;
  filters: [string, FilterState][];
  sheet: string;
  selection: SheetSelection;
}

interface HistoryEntry {
  action: ActionName;
  before: Snapshot;
  after: Snapshot;
}

export const BLANK_LABEL = '(Vides)';

/**
 * Sort order (docs/FONCTIONS.md §7.7): numbers, text without case, FALSE, TRUE, errors; blank
 * cells always last, also in descending order.
 */
export function compareSortValues(a: Scalar, b: Scalar, desc: boolean, collator: Intl.Collator): number {
  const rank = (v: Scalar): number =>
    typeof v === 'number'
      ? 0
      : typeof v === 'string'
        ? 1
        : typeof v === 'boolean'
          ? v
            ? 3
            : 2
          : v instanceof ExcelError
            ? 4
            : 5;
  const ra = rank(a);
  const rb = rank(b);
  if (ra === 5 || rb === 5) return ra === rb ? 0 : ra === 5 ? 1 : -1;
  let c = ra - rb;
  if (c === 0 && typeof a === 'number' && typeof b === 'number') c = a - b;
  else if (c === 0 && typeof a === 'string' && typeof b === 'string') c = collator.compare(a, b);
  return desc ? -c : c;
}

const MSG = {
  noClipboard: 'Rien à coller : copie d’abord des cellules.',
  pasteSize: 'La zone de collage n’a pas la même forme que la zone copiée.',
  outside: 'Cette opération dépasse les limites de la feuille.',
  hidden:
    'Des lignes sont masquées par le filtre : cette opération n’est pas disponible. Retire le filtre d’abord.',
  spillPart: 'Impossible de copier une partie d’une plage de débordement.',
  formulasOff: 'Les formules sont désactivées pour cet exercice.',
  sortFormulas: 'Le tri d’une plage qui contient des formules n’est pas disponible dans le simulateur.',
  fillShape: 'Fais glisser la poignée dans une seule direction.',
  nameBox:
    "Ce n'est pas une référence de cellule. La création d'un nom depuis la zone Nom n'est pas disponible dans le simulateur.",
  outsideGrid: "Cette cellule est en dehors de la feuille de l'exercice.",
  cutSheet: 'Couper vers une autre feuille n’est pas disponible dans le simulateur.',
  noRow: 'Il n’y a rien au-dessus à recopier.',
  noCol: 'Il n’y a rien à gauche à recopier.',
  emptyFilter: 'Sélectionne une cellule du tableau à filtrer.',
  locked: 'Ces cellules sont protégées pour cet exercice.',
  decorated:
    "Cette action n'est pas disponible sur des cellules mises en forme par l'exercice (gras, note) : le simulateur ne sait pas encore déplacer leur mise en forme.",
};

const ok: StoreResult = { ok: true };
const fail = (message: string): StoreResult => ({ ok: false, message });

const sameArea = (a: Area, b: Area): boolean =>
  a.top === b.top && a.left === b.left && a.bottom === b.bottom && a.right === b.right;

function cloneFilter(f: FilterState): FilterState {
  return {
    area: { ...f.area },
    columns: new Map([...f.columns].map(([k, v]) => [k, [...v]])),
    hidden: new Set(f.hidden),
  };
}

export class WorkbookStore {
  readonly wb: Workbook;
  readonly rows: number;
  readonly cols: number;
  readonly features: ResolvedFeatures;
  language: Locale;
  sheet: string;
  selection: SheetSelection = {
    anchor: { row: 0, col: 0 },
    focus: { row: 0, col: 0 },
    active: { row: 0, col: 0 },
  };
  clipboard: Clipboard | null = null;

  private filters = new Map<string, FilterState>();
  private undoStack: HistoryEntry[] = [];
  private redoStack: HistoryEntry[] = [];
  private actions: ActionName[] = [];
  private listeners = new Set<() => void>();
  private eventListeners = new Set<(e: StoreEvent) => void>();
  private version = 0;
  private selections = new Map<string, SheetSelection>();
  private locked: Area[];
  private decorations: Map<string, CellDecoration>;
  private lockedSheet: string;

  constructor(opts: StoreOptions = {}) {
    this.language = opts.language ?? 'fr';
    this.rows = opts.rows ?? 30;
    this.cols = opts.cols ?? 12;
    this.features = resolveFeatures(opts.features);
    this.wb =
      opts.workbook ??
      new Workbook({
        locale: this.language,
        ...(opts.today !== undefined ? { today: opts.today } : {}),
        sheets: opts.sheets ?? [this.language === 'fr' ? 'Feuil1' : 'Sheet1'],
      });
    this.sheet = this.wb.sheetNames()[0]!;
    this.lockedSheet = this.sheet;
    this.locked = opts.locked ?? [];
    this.decorations = opts.decorations ?? new Map();
    this.wb.subscribe(() => this.bump());
  }

  // -------------------------------------------------------------------------------------------
  // Subscriptions

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getVersion(): number {
    return this.version;
  }

  onEvent(fn: (e: StoreEvent) => void): () => void {
    this.eventListeners.add(fn);
    return () => this.eventListeners.delete(fn);
  }

  private bump(): void {
    this.version++;
    for (const l of this.listeners) l();
  }

  private emit(e: StoreEvent): void {
    for (const l of this.eventListeners) l(e);
  }

  decoration(pos: Pos): CellDecoration | undefined {
    return this.sheet === this.lockedSheet ? this.decorations.get(`${pos.row},${pos.col}`) : undefined;
  }

  /**
   * Bold and notes are attached to positions, not carried by cell data. Actions that would move
   * or overwrite them are refused rather than leaving the formatting in the wrong place.
   */
  hasDecoration(area: Area): boolean {
    if (this.sheet !== this.lockedSheet) return false;
    for (const key of this.decorations.keys()) {
      const [r, c] = key.split(',').map(Number) as [number, number];
      if (r >= area.top && r <= area.bottom && c >= area.left && c <= area.right) return true;
    }
    return false;
  }

  isLocked(area: Area): boolean {
    if (this.sheet !== this.lockedSheet) return false;
    return this.locked.some(
      (l) => l.top <= area.bottom && l.bottom >= area.top && l.left <= area.right && l.right >= area.left,
    );
  }

  recordAction(action: ActionName): void {
    this.actions.push(action);
    this.emit({ type: 'action', action });
  }

  usedActions(): ActionName[] {
    return [...this.actions];
  }

  setLanguage(language: Locale): void {
    this.language = language;
    this.wb.setLocale(language);
  }

  // -------------------------------------------------------------------------------------------
  // Selection

  area(): Area {
    const { anchor: a, focus: f } = this.selection;
    return {
      top: Math.min(a.row, f.row),
      left: Math.min(a.col, f.col),
      bottom: Math.max(a.row, f.row),
      right: Math.max(a.col, f.col),
    };
  }

  rangeText(): string {
    return formatArea(this.area());
  }

  activeAddress(): string {
    return formatAddress(this.selection.active);
  }

  private clamp(p: Pos): Pos {
    return {
      row: Math.max(0, Math.min(this.rows - 1, p.row)),
      col: Math.max(0, Math.min(this.cols - 1, p.col)),
    };
  }

  private setSelection(sel: SheetSelection): void {
    this.selection = sel;
    this.bump();
    if (this.mutating > 0) this.selectionChanged = true;
    else this.emit({ type: 'selection', range: this.rangeText(), active: this.activeAddress() });
  }

  private mutating = 0;
  private selectionChanged = false;

  selectCell(pos: Pos, extend = false): void {
    const p = this.clamp(pos);
    if (extend) this.setSelection({ ...this.selection, focus: p });
    else this.setSelection({ anchor: p, focus: p, active: p });
  }

  selectArea(area: Area, active?: Pos): void {
    const tl = this.clamp({ row: area.top, col: area.left });
    const br = this.clamp({ row: area.bottom, col: area.right });
    this.setSelection({ anchor: tl, focus: br, active: active ? this.clamp(active) : tl });
  }

  /** Row of the next visible row from `row` in direction `d` (rows hidden by a filter are skipped). */
  private stepRow(row: number, d: number): number {
    let r = row + d;
    while (r >= 0 && r < this.rows && this.isRowHidden(r)) r += d;
    return r < 0 || r >= this.rows ? row : r;
  }

  private nonEmpty(p: Pos): boolean {
    return !isEmpty(this.valueAt(p));
  }

  private valueAt(p: Pos): Scalar {
    return this.wb.getValue(this.sheet, formatAddress(p));
  }

  private stepPos(p: Pos, dr: number, dc: number): Pos {
    let row = p.row;
    for (let i = 0; i < Math.abs(dr); i++) row = this.stepRow(row, Math.sign(dr));
    return this.clamp({ row, col: p.col + dc });
  }

  /** Ctrl+arrow: edge of the current block of data, next block, or edge of the sheet. */
  private jump(from: Pos, dr: number, dc: number): Pos {
    let cur = from;
    let next = this.stepPos(cur, dr, dc);
    if (next.row === cur.row && next.col === cur.col) return cur;
    if (this.nonEmpty(cur) && this.nonEmpty(next)) {
      for (;;) {
        cur = next;
        next = this.stepPos(cur, dr, dc);
        if ((next.row === cur.row && next.col === cur.col) || !this.nonEmpty(next)) return cur;
      }
    }
    cur = next;
    while (!this.nonEmpty(cur)) {
      next = this.stepPos(cur, dr, dc);
      if (next.row === cur.row && next.col === cur.col) return cur;
      cur = next;
    }
    return cur;
  }

  /** Ctrl+arrow target from any cell (also used by the pointing mode of the editor). */
  jumpFrom(from: Pos, dr: number, dc: number): Pos {
    return this.jump(from, Math.sign(dr), Math.sign(dc));
  }

  move(dr: number, dc: number, opts: { extend?: boolean; jump?: boolean } = {}): void {
    const base = opts.extend ? this.selection.focus : this.selection.active;
    const next = opts.jump ? this.jump(base, Math.sign(dr), Math.sign(dc)) : this.stepPos(base, dr, dc);
    if (opts.extend) this.setSelection({ ...this.selection, focus: next });
    else this.selectCell(next);
  }

  /** Enter, Tab and their Shift variants: move inside a multi-cell selection, wrapping around. */
  moveWithin(dr: number, dc: number): void {
    const a = this.area();
    if (a.top === a.bottom && a.left === a.right) {
      this.move(dr, dc);
      return;
    }
    let { row, col } = this.selection.active;
    const h = a.bottom - a.top + 1;
    const w = a.right - a.left + 1;
    const start = { row, col };
    for (let guard = 0; guard < h * w; guard++) {
      ({ row, col } = this.nextWithin(a, { row, col }, dr, dc));
      if (!this.isRowHidden(row)) break;
    }
    if (this.isRowHidden(row)) ({ row, col } = start);
    this.setSelection({ ...this.selection, active: { row, col } });
  }

  private nextWithin(a: Area, from: Pos, dr: number, dc: number): Pos {
    let { row, col } = from;
    const h = a.bottom - a.top + 1;
    const w = a.right - a.left + 1;
    // Linear index: column-major for Enter, row-major for Tab
    if (dr !== 0) {
      let i = (col - a.left) * h + (row - a.top) + dr;
      i = ((i % (h * w)) + h * w) % (h * w);
      col = a.left + Math.floor(i / h);
      row = a.top + (i % h);
    } else {
      let i = (row - a.top) * w + (col - a.left) + dc;
      i = ((i % (h * w)) + h * w) % (h * w);
      row = a.top + Math.floor(i / w);
      col = a.left + (i % w);
    }
    return { row, col };
  }

  home(): void {
    this.selectCell({ row: this.selection.active.row, col: 0 });
  }

  ctrlHome(): void {
    this.selectCell({ row: this.isRowHidden(0) ? this.stepRow(0, 1) : 0, col: 0 });
  }

  ctrlEnd(): void {
    const u = this.wb.usedArea(this.sheet);
    this.selectCell(u ? { row: u.bottom, col: u.right } : { row: 0, col: 0 });
  }

  page(dir: number, size: number): void {
    let row = this.selection.active.row;
    for (let i = 0; i < size; i++) row = this.stepRow(row, dir);
    this.selectCell({ row, col: this.selection.active.col });
  }

  selectEntireColumn(): void {
    const { col } = this.selection.active;
    this.selectArea({ top: 0, left: col, bottom: this.rows - 1, right: col }, this.selection.active);
  }

  selectEntireRow(): void {
    const { row } = this.selection.active;
    this.selectArea({ top: row, left: 0, bottom: row, right: this.cols - 1 }, this.selection.active);
  }

  /** Ctrl+A: the current region, then the whole sheet. */
  selectAll(): void {
    const all = { top: 0, left: 0, bottom: this.rows - 1, right: this.cols - 1 };
    const active = this.selection.active;
    if (!this.nonEmpty(active)) {
      this.selectArea(all, active);
      return;
    }
    const region = this.currentRegion(active);
    this.selectArea(sameArea(region, this.area()) ? all : region, active);
  }

  /** Excel's current region: the block of non-empty cells around a cell, diagonals included. */
  currentRegion(pos: Pos): Area {
    const a: Area = { top: pos.row, left: pos.col, bottom: pos.row, right: pos.col };
    const any = (top: number, left: number, bottom: number, right: number): boolean => {
      for (let r = Math.max(0, top); r <= Math.min(this.rows - 1, bottom); r++)
        for (let c = Math.max(0, left); c <= Math.min(this.cols - 1, right); c++)
          if (this.nonEmpty({ row: r, col: c })) return true;
      return false;
    };
    for (let changed = true; changed;) {
      changed = false;
      if (a.top > 0 && any(a.top - 1, a.left - 1, a.top - 1, a.right + 1)) {
        a.top--;
        changed = true;
      }
      if (a.bottom < this.rows - 1 && any(a.bottom + 1, a.left - 1, a.bottom + 1, a.right + 1)) {
        a.bottom++;
        changed = true;
      }
      if (a.left > 0 && any(a.top - 1, a.left - 1, a.bottom + 1, a.left - 1)) {
        a.left--;
        changed = true;
      }
      if (a.right < this.cols - 1 && any(a.top - 1, a.right + 1, a.bottom + 1, a.right + 1)) {
        a.right++;
        changed = true;
      }
    }
    return a;
  }

  /** Name box: a cell, a range or a defined name. */
  goTo(text: string): StoreResult {
    const t = text.trim();
    const area = parseArea(t.replace(/\$/g, ''));
    if (area) {
      if (area.bottom >= this.rows || area.right >= this.cols) return fail(MSG.outsideGrid);
      this.selectArea(area);
      return ok;
    }
    const def = this.wb.getName(t);
    if (def) {
      if (def.sheet !== this.sheet) this.setSheet(def.sheet);
      this.selectArea(def.area);
      return ok;
    }
    return fail(MSG.nameBox);
  }

  // -------------------------------------------------------------------------------------------
  // Reading cells

  cellInfo(pos: Pos): CellInfo {
    const address = formatAddress(pos);
    const value = this.valueAt(pos);
    const info: CellInfo = {
      address,
      value,
      display: this.wb.getDisplay(this.sheet, address, this.language),
      align:
        typeof value === 'number'
          ? 'right'
          : typeof value === 'boolean' || value instanceof ExcelError
            ? 'center'
            : 'left',
    };
    if (value instanceof ExcelError) info.error = value.code;
    const formula = this.wb.getFormula(this.sheet, address, this.language);
    if (formula !== undefined) info.formula = formula;
    const anchor = this.wb.spillGhostAnchor(this.sheet, pos.row, pos.col);
    if (anchor) info.spillAnchor = formatAddress(anchor);
    return info;
  }

  /** Spill range shown with a dashed outline when the selected cell belongs to it. */
  spillArea(pos: Pos): Area | null {
    const anchor = this.wb.spillGhostAnchor(this.sheet, pos.row, pos.col) ?? pos;
    const text = this.wb.spillRange(this.sheet, formatAddress(anchor));
    return text ? (parseArea(text) ?? null) : null;
  }

  /** Text the editor starts with (F2): the formula or the stored value. Empty on a spilled cell. */
  editText(pos: Pos = this.selection.active): string {
    if (this.wb.spillGhostAnchor(this.sheet, pos.row, pos.col)) return '';
    return this.wb.getEditText(this.sheet, formatAddress(pos), this.language);
  }

  /** Formula bar content when not editing; on a spilled cell, the anchor's formula (shown greyed). */
  formulaBarText(pos: Pos = this.selection.active): { text: string; ghost: boolean } {
    const anchor = this.wb.spillGhostAnchor(this.sheet, pos.row, pos.col);
    if (anchor)
      return {
        text: this.wb.getFormula(this.sheet, formatAddress(anchor), this.language) ?? '',
        ghost: true,
      };
    return { text: this.editText(pos), ghost: false };
  }

  // -------------------------------------------------------------------------------------------
  // History

  private snapshot(): Snapshot {
    return {
      wb: this.wb.exportState(),
      filters: [...this.filters].map(([k, f]) => [k, cloneFilter(f)]),
      sheet: this.sheet,
      selection: this.selection,
    };
  }

  private restore(s: Snapshot, rollback = false): void {
    this.filters = new Map(s.filters.map(([k, f]) => [k, cloneFilter(f)]));
    this.wb.importState(s.wb);
    this.sheet = this.wb.hasSheet(s.sheet) ? s.sheet : this.wb.sheetNames()[0]!;
    if (rollback) {
      // A refused change leaves no trace: same selection, same clipboard, no event
      this.selection = s.selection;
      this.bump();
      return;
    }
    this.clipboard = null;
    this.setSelection(s.selection);
  }

  /** Runs a change as one undoable step. A failed change leaves no trace. */
  private mutate(action: ActionName, fn: () => StoreResult): StoreResult {
    const before = this.snapshot();
    let result: StoreResult;
    this.mutating++;
    this.selectionChanged = false;
    try {
      result = this.wb.batch(fn);
    } catch (e) {
      this.mutating--;
      this.restore(before, true);
      throw e;
    }
    this.mutating--;
    if (!result.ok) {
      this.restore(before, true);
      return result;
    }
    if (this.selectionChanged)
      this.emit({ type: 'selection', range: this.rangeText(), active: this.activeAddress() });
    // Like Excel, any other change cancels cut/copy mode; pasting a copy keeps it
    if (action !== 'copyPaste') this.clipboard = null;
    this.undoStack.push({ action, before, after: this.snapshot() });
    this.redoStack = [];
    this.recordAction(action);
    this.bump();
    return result;
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  undo(): boolean {
    const e = this.undoStack.pop();
    if (!e) return false;
    this.restore(e.before);
    this.redoStack.push(e);
    return true;
  }

  redo(): boolean {
    const e = this.redoStack.pop();
    if (!e) return false;
    this.restore(e.after);
    this.undoStack.push(e);
    return true;
  }

  // -------------------------------------------------------------------------------------------
  // Typing

  private cellsOf(area: Area, visibleOnly = true): Pos[] {
    const out: Pos[] = [];
    for (let r = area.top; r <= area.bottom; r++) {
      if (visibleOnly && this.isRowHidden(r)) continue;
      for (let c = area.left; c <= area.right; c++) out.push({ row: r, col: c });
    }
    return out;
  }

  private hasHiddenRows(area: Area): boolean {
    for (let r = area.top; r <= area.bottom; r++) if (this.isRowHidden(r)) return true;
    return false;
  }

  private insideGrid(area: Area): boolean {
    return area.top >= 0 && area.left >= 0 && area.bottom < this.rows && area.right < this.cols;
  }

  /**
   * Enters what the student typed in the active cell, or in every selected cell (Ctrl+Enter,
   * relative references shifted for each cell).
   */
  commit(raw: string, opts: { all?: boolean; action?: ActionName } = {}): StoreResult {
    if (!this.features.edit) return fail(DISABLED_MESSAGE);
    const isFormula = parseInput(raw, this.language, this.wb.today).kind === 'formula';
    if (isFormula && !this.features.formulas) return fail(MSG.formulasOff);
    const active = this.selection.active;
    const addr = formatAddress(active);
    const editArea = opts.all
      ? this.area()
      : { top: active.row, left: active.col, bottom: active.row, right: active.col };
    if (this.isLocked(editArea)) return fail(MSG.locked);
    if (raw === '' && !opts.all && !this.wb.getCellAt(this.sheet, active.row, active.col)) {
      this.clipboard = null;
      this.bump();
      return ok;
    }
    const result = this.mutate(opts.action ?? 'edit', () => {
      const r = this.wb.setInput(this.sheet, addr, raw, this.language);
      if (!r.ok) {
        const out: StoreResult = { ok: false, message: r.error.message, position: r.error.position };
        if (r.error.hint !== undefined) out.hint = r.error.hint;
        const other: Locale = this.language === 'fr' ? 'en' : 'fr';
        if (isFormula && parseFormula(raw, other).ok) out.fix = translateFormula(raw, other, this.language);
        return out;
      }
      if (opts.all) {
        const area = this.area();
        if (this.hasHiddenRows(area)) return fail(MSG.hidden);
        const data = this.wb.getCellAt(this.sheet, active.row, active.col);
        for (const p of this.cellsOf(area)) {
          if (p.row === active.row && p.col === active.col) continue;
          const a = formatAddress(p);
          if (data?.input.kind === 'formula') {
            const shifted = shiftedData(data, p.row - active.row, p.col - active.col);
            if (shifted.input.kind === 'formula')
              this.wb.setFormula(this.sheet, a, printFormula(shifted.input.tokens, 'en'), 'en');
          } else {
            this.wb.setInput(this.sheet, a, raw, this.language);
          }
        }
      }
      return ok;
    });
    if (result.ok) this.clipboard = null;
    return result;
  }

  clearSelection(): StoreResult {
    if (!this.features.edit) return fail(DISABLED_MESSAGE);
    if (this.isLocked(this.area())) return fail(MSG.locked);
    return this.mutate('clear', () => {
      for (const p of this.cellsOf(this.area())) {
        const d = this.wb.getCellAt(this.sheet, p.row, p.col);
        if (d) this.wb.setCellAt(this.sheet, p.row, p.col, { input: { kind: 'empty' }, format: d.format });
      }
      return ok;
    });
  }

  // -------------------------------------------------------------------------------------------
  // Clipboard

  private spillPartIn(area: Area): boolean {
    for (const p of this.cellsOf(area, false)) {
      const a = this.wb.spillGhostAnchor(this.sheet, p.row, p.col);
      if (a && !(a.row >= area.top && a.row <= area.bottom && a.col >= area.left && a.col <= area.right))
        return true;
    }
    return false;
  }

  copy(): StoreResult {
    return this.toClipboard('copy');
  }

  cut(): StoreResult {
    if (!this.features.edit) return fail(DISABLED_MESSAGE);
    return this.toClipboard('cut');
  }

  private toClipboard(mode: 'copy' | 'cut'): StoreResult {
    if (!this.features.copyPaste) return fail(DISABLED_MESSAGE);
    const area = this.area();
    if (this.spillPartIn(area)) return fail(MSG.spillPart);
    if (mode === 'cut' && this.hasHiddenRows(area)) return fail(MSG.hidden);
    if (mode === 'cut' && this.isLocked(area)) return fail(MSG.locked);
    if (this.hasDecoration(area)) return fail(MSG.decorated);
    const rows: number[] = [];
    for (let r = area.top; r <= area.bottom; r++) if (!this.isRowHidden(r)) rows.push(r);
    this.clipboard = { mode, sheet: this.sheet, area, rows };
    this.bump();
    return ok;
  }

  cancelClipboard(): void {
    if (!this.clipboard) return;
    this.clipboard = null;
    this.bump();
  }

  /** Displayed values of the clipboard area, tab separated (what Excel puts in the system clipboard). */
  clipboardText(): string {
    const c = this.clipboard;
    if (!c) return '';
    return c.rows
      .map((r) => {
        const cells: string[] = [];
        for (let col = c.area.left; col <= c.area.right; col++)
          cells.push(this.wb.getDisplay(c.sheet, formatAddress({ row: r, col }), this.language));
        return cells.join('\t');
      })
      .join('\n');
  }

  paste(): StoreResult {
    if (!this.features.copyPaste || !this.features.edit) return fail(DISABLED_MESSAGE);
    const c = this.clipboard;
    if (!c) return fail(MSG.noClipboard);
    const h = c.rows.length;
    const w = c.area.right - c.area.left + 1;
    const d = this.area();
    const dh = d.bottom - d.top + 1;
    const dw = d.right - d.left + 1;
    let target: Area;
    if ((dh === 1 && dw === 1) || (dh === h && dw === w)) {
      target = { top: d.top, left: d.left, bottom: d.top + h - 1, right: d.left + w - 1 };
    } else if (c.mode === 'copy' && dh % h === 0 && dw % w === 0) {
      target = d;
    } else {
      return fail(MSG.pasteSize);
    }
    if (!this.insideGrid(target)) return fail(MSG.outside);
    if (this.hasHiddenRows(target)) return fail(MSG.hidden);
    if (this.isLocked(target)) return fail(MSG.locked);
    if (this.hasDecoration(target)) return fail(MSG.decorated);

    if (c.mode === 'cut') {
      if (c.sheet !== this.sheet) return fail(MSG.cutSheet);
      const r = this.mutate('cutPaste', () => {
        const m = this.wb.moveArea(this.sheet, c.area, target.top, target.left);
        if (m.ok) this.selectArea(target);
        return m;
      });
      if (r.ok) this.clipboard = null;
      return r;
    }

    const source: (CellData | undefined)[][] = c.rows.map((r) => {
      const line: (CellData | undefined)[] = [];
      for (let col = c.area.left; col <= c.area.right; col++) line.push(this.wb.getCellAt(c.sheet, r, col));
      return line;
    });
    return this.mutate('copyPaste', () => {
      for (let r = target.top; r <= target.bottom; r++) {
        for (let col = target.left; col <= target.right; col++) {
          const i = (r - target.top) % h;
          const j = (col - target.left) % w;
          const data = source[i]![j];
          const dr = r - c.rows[i]!;
          const dc = col - (c.area.left + j);
          this.wb.setCellAt(this.sheet, r, col, data && shiftedData(data, dr, dc));
        }
      }
      this.selectArea(target);
      return ok;
    });
  }

  /** Text pasted from outside the simulator: each cell is entered like typing. */
  pasteText(text: string): StoreResult {
    if (!this.features.copyPaste || !this.features.edit) return fail(DISABLED_MESSAGE);
    const lines = text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
    const grid = lines.map((l) => l.split('\t'));
    const { row, col } = this.selection.active;
    const target: Area = {
      top: row,
      left: col,
      bottom: row + grid.length - 1,
      right: col + Math.max(...grid.map((l) => l.length)) - 1,
    };
    if (!this.insideGrid(target)) return fail(MSG.outside);
    if (this.hasHiddenRows(target)) return fail(MSG.hidden);
    if (this.isLocked(target)) return fail(MSG.locked);
    if (this.hasDecoration(target)) return fail(MSG.decorated);
    return this.mutate('copyPaste', () => {
      for (let i = 0; i < grid.length; i++) {
        for (let j = 0; j < grid[i]!.length; j++) {
          const r = this.wb.setInput(
            this.sheet,
            formatAddress({ row: row + i, col: col + j }),
            grid[i]![j]!,
            this.language,
          );
          if (!r.ok)
            this.wb.setValue(this.sheet, formatAddress({ row: row + i, col: col + j }), grid[i]![j]!);
        }
      }
      this.selectArea(target);
      return ok;
    });
  }

  // -------------------------------------------------------------------------------------------
  // Fill

  /** Fill handle: `target` is the selection extended in one direction. */
  fill(target: Area, opts: { ctrl?: boolean } = {}): StoreResult {
    if (!this.features.fillHandle || !this.features.edit) return fail(DISABLED_MESSAGE);
    const s = this.area();
    if (sameArea(s, target)) return ok;
    let dir: 'down' | 'up' | 'right' | 'left';
    if (
      target.left === s.left &&
      target.right === s.right &&
      target.top === s.top &&
      target.bottom > s.bottom
    )
      dir = 'down';
    else if (
      target.left === s.left &&
      target.right === s.right &&
      target.bottom === s.bottom &&
      target.top < s.top
    )
      dir = 'up';
    else if (
      target.top === s.top &&
      target.bottom === s.bottom &&
      target.left === s.left &&
      target.right > s.right
    )
      dir = 'right';
    else if (
      target.top === s.top &&
      target.bottom === s.bottom &&
      target.right === s.right &&
      target.left < s.left
    )
      dir = 'left';
    else return fail(MSG.fillShape);
    if (!this.insideGrid(target)) return fail(MSG.outside);
    if (this.hasHiddenRows(target)) return fail(MSG.hidden);
    if (this.isLocked(target)) return fail(MSG.locked);
    if (this.hasDecoration(target)) return fail(MSG.decorated);

    const vertical = dir === 'down' || dir === 'up';
    const backward = dir === 'up' || dir === 'left';
    const count = vertical
      ? target.bottom - target.top - (s.bottom - s.top)
      : target.right - target.left - (s.right - s.left);
    const lanes: { cells: Pos[]; plan: ReturnType<typeof planFill> }[] = [];
    const laneCount = vertical ? s.right - s.left + 1 : s.bottom - s.top + 1;
    for (let l = 0; l < laneCount; l++) {
      const cells: Pos[] = [];
      if (vertical) for (let r = s.top; r <= s.bottom; r++) cells.push({ row: r, col: s.left + l });
      else for (let c = s.left; c <= s.right; c++) cells.push({ row: s.top + l, col: c });
      const source = cells.map((p) => this.wb.getCellAt(this.sheet, p.row, p.col));
      const plan = planFill(source, count, { backward, ctrl: opts.ctrl ?? false, locale: this.language });
      if (!plan.ok) return fail(plan.message);
      lanes.push({ cells, plan });
    }
    const active = this.selection.active;
    return this.mutate('fillHandle', () => {
      for (const { cells, plan } of lanes) {
        if (!plan.ok) continue;
        plan.items.forEach((item, k) => {
          const edge = backward ? cells[0]! : cells[cells.length - 1]!;
          const step = backward ? -(k + 1) : k + 1;
          const to = vertical
            ? { row: edge.row + step, col: edge.col }
            : { row: edge.row, col: edge.col + step };
          const from = cells[item.from]!;
          const src = this.wb.getCellAt(this.sheet, from.row, from.col);
          if (item.kind === 'copy') {
            this.wb.setCellAt(
              this.sheet,
              to.row,
              to.col,
              src && shiftedData(src, to.row - from.row, to.col - from.col),
            );
          } else {
            this.wb.setCellAt(this.sheet, to.row, to.col, {
              input: { kind: 'constant', value: item.value },
              format: src?.format ?? 'general',
            });
          }
        });
      }
      this.selectArea(target, active);
      return ok;
    });
  }

  /** Double-click on the fill handle: fills down as far as the data of the neighbouring column. */
  fillDoubleClick(): StoreResult {
    const s = this.area();
    const below = s.bottom + 1;
    if (below >= this.rows) return ok;
    let col = s.left - 1;
    if (col < 0 || !this.nonEmpty({ row: below, col })) col = s.right + 1;
    if (col >= this.cols) return ok;
    let r = below;
    while (r < this.rows && this.nonEmpty({ row: r, col })) r++;
    if (r - 1 <= s.bottom) return ok;
    return this.fill({ ...s, bottom: r - 1 });
  }

  /** Ctrl+D (down) and Ctrl+R (right): copy the first row/column of the selection over the rest. */
  fillDown(): StoreResult {
    return this.fillCopy('down');
  }

  fillRight(): StoreResult {
    return this.fillCopy('right');
  }

  private fillCopy(dir: 'down' | 'right'): StoreResult {
    if (!this.features.edit) return fail(DISABLED_MESSAGE);
    const s = this.area();
    if (this.hasHiddenRows(s)) return fail(MSG.hidden);
    if (this.isLocked(s)) return fail(MSG.locked);
    if (this.hasDecoration(s)) return fail(MSG.decorated);
    const down = dir === 'down';
    const single = down ? s.top === s.bottom : s.left === s.right;
    const srcIndex = down ? (single ? s.top - 1 : s.top) : single ? s.left - 1 : s.left;
    if (srcIndex < 0) return fail(down ? MSG.noRow : MSG.noCol);
    return this.mutate(down ? 'fillDown' : 'fillRight', () => {
      for (const p of this.cellsOf(s)) {
        if ((down ? p.row : p.col) === srcIndex) continue;
        const from = down ? { row: srcIndex, col: p.col } : { row: p.row, col: srcIndex };
        const data = this.wb.getCellAt(this.sheet, from.row, from.col);
        this.wb.setCellAt(
          this.sheet,
          p.row,
          p.col,
          data && shiftedData(data, p.row - from.row, p.col - from.col),
        );
      }
      return ok;
    });
  }

  // -------------------------------------------------------------------------------------------
  // Autosum

  /** Range proposed by Alt+= : the numbers right above the active cell, otherwise on its left. */
  autosumArea(): Area | null {
    const { row, col } = this.selection.active;
    const isNum = (p: Pos) => typeof this.valueAt(p) === 'number';
    let r = row - 1;
    while (r >= 0 && isNum({ row: r, col })) r--;
    if (r < row - 1) return { top: r + 1, left: col, bottom: row - 1, right: col };
    let c = col - 1;
    while (c >= 0 && isNum({ row, col: c })) c--;
    if (c < col - 1) return { top: row, left: c + 1, bottom: row, right: col - 1 };
    return null;
  }

  /** AutoSum on a selected block (Excel writes the totals next to it): not available yet. */
  autosumCheck(): StoreResult {
    if (!this.features.autosum || !this.features.edit) return fail(DISABLED_MESSAGE);
    const a = this.area();
    if (a.top !== a.bottom || a.left !== a.right)
      return fail(
        'La somme automatique sur une plage sélectionnée n’est pas disponible dans le simulateur : sélectionne la cellule où écrire le total.',
      );
    return ok;
  }

  autosumText(): string {
    const a = this.autosumArea();
    return `=${localizeFunction('SUM', this.language)}(${a ? formatArea(a) : ''})`;
  }

  // -------------------------------------------------------------------------------------------
  // Formats

  setFormat(format: string): StoreResult {
    if (!this.features.formats) return fail(DISABLED_MESSAGE);
    if (this.isLocked(this.area())) return fail(MSG.locked);
    return this.mutate('format', () => {
      for (const p of this.cellsOf(this.area())) {
        const d = this.wb.getCellAt(this.sheet, p.row, p.col);
        this.wb.setCellAt(this.sheet, p.row, p.col, { input: d?.input ?? { kind: 'empty' }, format });
      }
      return ok;
    });
  }

  formatOfActive(): string {
    return this.wb.getFormat(this.sheet, this.activeAddress());
  }

  // -------------------------------------------------------------------------------------------
  // Sort

  /** Area the sort dialog works on, or a refusal when the selection cuts a table in two. */
  sortArea(): { ok: true; area: Area } | { ok: false; message: string } {
    if (!this.features.sort || !this.features.edit) return { ok: false, message: DISABLED_MESSAGE };
    const a = this.area();
    if (a.top === a.bottom && a.left === a.right)
      return { ok: true, area: this.currentRegion(this.selection.active) };
    const region = this.currentRegion(this.selection.active);
    const inside =
      region.top >= a.top && region.left >= a.left && region.bottom <= a.bottom && region.right <= a.right;
    if (!inside)
      return {
        ok: false,
        message:
          'La sélection ne contient qu’une partie du tableau : trier seulement ces colonnes séparerait les lignes. Sélectionne une seule cellule du tableau, ou tout le tableau.',
      };
    return { ok: true, area: a };
  }

  /** Header guess for the sort dialog: a first row of text above data that is not all text. */
  guessHeader(area: Area): boolean {
    if (area.bottom <= area.top) return false;
    let dataNotText = false;
    for (let c = area.left; c <= area.right; c++) {
      if (typeof this.valueAt({ row: area.top, col: c }) !== 'string') return false;
      const below = this.valueAt({ row: area.top + 1, col: c });
      if (typeof below !== 'string' && !isEmpty(below)) dataNotText = true;
    }
    return dataNotText;
  }

  /**
   * Sorts the rows of an area. Order (docs/FONCTIONS.md §7.7): numbers, text without case,
   * FALSE, TRUE, errors; blank cells always last. Stable.
   */
  sort(keys: { col: number; order: 'asc' | 'desc' }[], opts: { area?: Area; header: boolean }): StoreResult {
    if (!this.features.sort || !this.features.edit) return fail(DISABLED_MESSAGE);
    const area = opts.area ?? this.currentRegion(this.selection.active);
    if (this.hasHiddenRows(area)) return fail(MSG.hidden);
    const top = opts.header ? area.top + 1 : area.top;
    // A locked or bold header row is not moved by the sort.
    if (this.isLocked({ ...area, top })) return fail(MSG.locked);
    if (this.hasDecoration({ ...area, top })) return fail(MSG.decorated);
    for (const p of this.cellsOf({ ...area, top }, false)) {
      const d = this.wb.getCellAt(this.sheet, p.row, p.col);
      if (d?.input.kind === 'formula' || this.wb.spillGhostAnchor(this.sheet, p.row, p.col))
        return fail(MSG.sortFormulas);
    }
    const collator = new Intl.Collator(this.language, { sensitivity: 'accent' });
    const compare = (a: Scalar, b: Scalar, desc: boolean) => compareSortValues(a, b, desc, collator);
    const rows: { cells: (CellData | undefined)[]; values: Scalar[] }[] = [];
    for (let r = top; r <= area.bottom; r++) {
      const cells: (CellData | undefined)[] = [];
      const values: Scalar[] = [];
      for (let c = area.left; c <= area.right; c++) {
        const d = this.wb.getCellAt(this.sheet, r, c);
        cells.push(d);
        values.push(d?.input.kind === 'constant' ? d.input.value : EMPTY);
      }
      rows.push({ cells, values });
    }
    const sorted = rows
      .map((row, i) => ({ row, i }))
      .sort((x, y) => {
        for (const k of keys) {
          const c = compare(x.row.values[k.col]!, y.row.values[k.col]!, k.order === 'desc');
          if (c !== 0) return c;
        }
        return x.i - y.i;
      });
    return this.mutate('sort', () => {
      sorted.forEach(({ row }, i) => {
        row.cells.forEach((d, j) => this.wb.setCellAt(this.sheet, top + i, area.left + j, d));
      });
      return ok;
    });
  }

  // -------------------------------------------------------------------------------------------
  // Filter

  get filter(): { area: Area; columns: ReadonlyMap<number, string[]> } | null {
    const f = this.filters.get(this.sheet);
    return f ? { area: f.area, columns: f.columns } : null;
  }

  isRowHidden(row: number): boolean {
    return this.filters.get(this.sheet)?.hidden.has(row) ?? false;
  }

  toggleFilter(): StoreResult {
    if (!this.features.filter) return fail(DISABLED_MESSAGE);
    if (this.filters.has(this.sheet)) {
      return this.mutate('filter', () => {
        this.filters.delete(this.sheet);
        return ok;
      });
    }
    const sel = this.area();
    const single = sel.top === sel.bottom && sel.left === sel.right;
    const area = single ? this.currentRegion(this.selection.active) : sel;
    if (
      single &&
      area.top === area.bottom &&
      area.left === area.right &&
      !this.nonEmpty(this.selection.active)
    )
      return fail(MSG.emptyFilter);
    return this.mutate('filter', () => {
      this.filters.set(this.sheet, { area, columns: new Map(), hidden: new Set() });
      return ok;
    });
  }

  private label(p: Pos): string {
    const v = this.valueAt(p);
    return isEmpty(v) ? BLANK_LABEL : this.wb.getDisplay(this.sheet, formatAddress(p), this.language);
  }

  /** Values listed in the filter dropdown of a column (offset in the filter area). */
  filterValues(col: number): { label: string; checked: boolean }[] {
    const f = this.filters.get(this.sheet);
    if (!f) return [];
    const c = f.area.left + col;
    const seen = new Map<string, Scalar>();
    const others = [...f.columns].filter(([k]) => k !== col);
    for (let r = f.area.top + 1; r <= f.area.bottom; r++) {
      if (others.some(([k, labels]) => !labels.includes(this.label({ row: r, col: f.area.left + k }))))
        continue;
      const l = this.label({ row: r, col: c });
      if (!seen.has(l)) seen.set(l, this.valueAt({ row: r, col: c }));
    }
    const rank = (v: Scalar): number =>
      typeof v === 'number'
        ? 0
        : typeof v === 'string'
          ? 1
          : typeof v === 'boolean'
            ? 2
            : v instanceof ExcelError
              ? 3
              : 4;
    const collator = new Intl.Collator(this.language, { sensitivity: 'accent' });
    const allowed = f.columns.get(col);
    return [...seen]
      .sort(([la, a], [lb, b]) => {
        const d = rank(a) - rank(b);
        if (d !== 0) return d;
        if (typeof a === 'number' && typeof b === 'number') return a - b;
        return collator.compare(la, lb);
      })
      .map(([label]) => ({ label, checked: !allowed || allowed.includes(label) }));
  }

  /** Keeps only the rows whose value in the column is one of `allowed` (null: no filter). */
  setColumnFilter(col: number, allowed: string[] | null): StoreResult {
    if (!this.features.filter) return fail(DISABLED_MESSAGE);
    const f = this.filters.get(this.sheet);
    if (!f) return fail(MSG.emptyFilter);
    return this.mutate('filter', () => {
      const next = cloneFilter(f);
      if (allowed === null) next.columns.delete(col);
      else next.columns.set(col, [...allowed]);
      next.hidden.clear();
      for (let r = next.area.top + 1; r <= next.area.bottom; r++) {
        for (const [c, labels] of next.columns) {
          if (!labels.includes(this.label({ row: r, col: next.area.left + c }))) next.hidden.add(r);
        }
      }
      this.filters.set(this.sheet, next);
      return ok;
    });
  }

  // -------------------------------------------------------------------------------------------
  // Sheets

  addSheet(): StoreResult {
    if (!this.features.sheets) return fail(DISABLED_MESSAGE);
    const base = this.language === 'fr' ? 'Feuil' : 'Sheet';
    let n = this.wb.sheetNames().length + 1;
    while (this.wb.hasSheet(`${base}${n}`)) n++;
    const name = `${base}${n}`;
    // Excel cannot undo inserting a sheet, and the undo history is lost
    this.wb.addSheet(name);
    this.setSheet(name);
    this.undoStack = [];
    this.redoStack = [];
    this.clipboard = null;
    this.recordAction('sheet');
    return ok;
  }

  setSheet(name: string): void {
    if (!this.wb.hasSheet(name) || name === this.sheet) return;
    this.selections.set(this.sheet, this.selection);
    this.sheet = name;
    const p = { row: 0, col: 0 };
    this.setSelection(this.selections.get(name) ?? { anchor: p, focus: p, active: p });
  }
}
