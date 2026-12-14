/**
 * The spreadsheet simulator (docs/UX.md §8–10): toolbar, name box, formula bar, ARIA grid,
 * sheet tabs and status bar. All spreadsheet logic lives in WorkbookStore; this component
 * turns keyboard and mouse events into store calls and keeps the editing state (text being
 * typed, pointing mode, autocomplete, error bubble).
 */
import { CF_KINDS, styleText, type CfKind } from '../workbook/conditional';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ClipboardEvent,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { colToLetters, formatArea, quoteSheet, type Area } from '../engine/address';
import { formatValue } from '../engine/numberFormat';
import { DISABLED_MESSAGE } from '../workbook/features';
import type { ActionName, Pos, StoreEvent, StoreResult, WorkbookStore } from '../workbook/store';
import {
  CommandMenu,
  FilterDialog,
  MoveSheetDialog,
  NameManagerDialog,
  ListDropdown,
  TableDialog,
  PivotDialog,
  PivotFilterDialog,
  ValidationDialog,
  ConditionalRuleDialog,
  ConditionalRulesDialog,
  SortDialog,
  WidthDialog,
  type MenuItem,
} from './Dialogs';
import { explainError } from './errorHelp';
import {
  pivotDialogInitial,
  pivotFieldsFromDialog,
  pivotFieldsFromFilter,
  pivotFilterFields,
  pivotFilterInitial,
  pivotValueCaptions,
} from './pivotForms';
import { FORMAT_CHOICES } from './formats';
import {
  canInsertReference,
  completions,
  functionPrefixAt,
  scanReferences,
  toggleAbsolute,
} from './references';
import { REF_COLORS, THEME, themeCssVariables } from './theme';
import './simulator.css';

export interface SpreadsheetProps {
  store: WorkbookStore;
  onEvent?: (e: StoreEvent) => void;
  /** Accessible name of the grid. */
  label?: string;
  /** Rows moved by Page Up / Page Down. */
  pageSize?: number;
  /** Cells to outline as wrong after a check (A1 addresses of the current sheet). */
  marked?: string[];
}

type Failure = Extract<StoreResult, { ok: false }>;

interface Point {
  start: number;
  end: number;
  anchor: Pos;
  focus: Pos;
}

interface Completion {
  items: string[];
  index: number;
  start: number;
}

interface EditState {
  text: string;
  /** enter: started by typing (arrows commit or point); edit: F2 or formula bar (arrows move the caret). */
  mode: 'enter' | 'edit';
  origin: 'cell' | 'bar';
  point: Point | null;
  error: Failure | null;
  ac: Completion | null;
  action?: ActionName;
}

type Drag =
  | { kind: 'select' }
  | { kind: 'point' }
  | { kind: 'fill'; source: Area; target: Area }
  | { kind: 'resize'; col: number; startX: number; startWidth: number; width: number }
  | null;

type Menu =
  | { kind: 'toolbar' }
  | { kind: 'cf' }
  | { kind: 'row' | 'col'; x: number; y: number }
  | { kind: 'tab'; sheet: string; x: number; y: number }
  | null;

const ARROWS: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

const inArea = (p: Pos, a: Area): boolean =>
  p.row >= a.top && p.row <= a.bottom && p.col >= a.left && p.col <= a.right;
const areaOf = (a: Pos, b: Pos): Area => ({
  top: Math.min(a.row, b.row),
  left: Math.min(a.col, b.col),
  bottom: Math.max(a.row, b.row),
  right: Math.max(a.col, b.col),
});
const isCtrl = (e: { ctrlKey: boolean; metaKey: boolean }): boolean => e.ctrlKey || e.metaKey;

/** Target of a fill handle drag: the source extended towards the hovered cell, in one direction. */
function fillTarget(source: Area, p: Pos): Area {
  if (inArea(p, source)) return source;
  const dRow = p.row > source.bottom ? p.row - source.bottom : p.row < source.top ? p.row - source.top : 0;
  const dCol = p.col > source.right ? p.col - source.right : p.col < source.left ? p.col - source.left : 0;
  if (Math.abs(dRow) >= Math.abs(dCol)) {
    return dRow > 0 ? { ...source, bottom: p.row } : { ...source, top: p.row };
  }
  return dCol > 0 ? { ...source, right: p.col } : { ...source, left: p.col };
}

export function Spreadsheet({
  store,
  onEvent,
  label = 'Feuille de calcul',
  pageSize = 10,
  marked,
}: SpreadsheetProps) {
  useSyncExternalStore(
    useCallback((fn: () => void) => store.subscribe(fn), [store]),
    () => store.getVersion(),
  );
  const ids = useId();
  const [edit, setEdit] = useState<EditState | null>(null);
  const [message, setMessage] = useState('');
  const [nameText, setNameText] = useState<string | null>(null);
  const [nameError, setNameError] = useState('');
  const [drag, setDrag] = useState<Drag>(null);
  const [filterCol, setFilterCol] = useState<number | null>(null);
  const [sortArea, setSortArea] = useState<Area | null>(null);
  const [menu, setMenu] = useState<Menu>(null);
  const [widthOpen, setWidthOpen] = useState(false);
  const [renaming, setRenaming] = useState<{ sheet: string; text: string } | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const [namesOpen, setNamesOpen] = useState(false);
  const [cfDialog, setCfDialog] = useState<CfKind | null>(null);
  const [cfManager, setCfManager] = useState(false);
  const [dvOpen, setDvOpen] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const [pivotOpen, setPivotOpen] = useState<'new' | 'edit' | 'filter' | null>(null);
  const [tableName, setTableName] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const cfButtonRef = useRef<HTMLButtonElement>(null);

  const gridRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLInputElement>(null);
  const barRef = useRef<HTMLInputElement>(null);
  const renameRef = useRef<HTMLInputElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const gridFocus = useRef(false);
  const releaseTab = useRef(false);
  const pendingCaret = useRef<number | null>(null);

  const onEventRef = useRef(onEvent);
  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);
  useEffect(() => store.onEvent((e) => onEventRef.current?.(e)), [store]);

  const f = store.features;
  const lang = store.language;
  const sel = store.selection;
  const area = store.area();
  const active = sel.active;
  const version = store.getVersion();

  // Focus: the active cell when the grid owns the focus, the editor while editing in a cell.
  useLayoutEffect(() => {
    if (edit) {
      const el = edit.origin === 'cell' ? editorRef.current : barRef.current;
      if (el && document.activeElement !== el) el.focus();
      if (el && pendingCaret.current !== null) {
        el.setSelectionRange(pendingCaret.current, pendingCaret.current);
        pendingCaret.current = null;
      }
    } else if (gridFocus.current) {
      const cell = gridRef.current?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]');
      if (cell && document.activeElement !== cell) cell.focus();
    }
  }, [
    edit,
    version,
    filterCol,
    sortArea,
    menu,
    widthOpen,
    moving,
    renaming,
    namesOpen,
    cfDialog,
    cfManager,
    dvOpen,
    listOpen,
    tableOpen,
    pivotOpen,
  ]);

  // The tab being renamed gets the focus, its name selected (as in Excel).
  const renamingSheet = renaming?.sheet;
  useEffect(() => {
    if (renamingSheet === undefined) return;
    renameRef.current?.focus();
    renameRef.current?.select();
  }, [renamingSheet]);

  // Drags end anywhere in the page.
  useEffect(() => {
    if (drag?.kind !== 'resize') return;
    const moveResize = (e: globalThis.MouseEvent) =>
      setDrag((d) =>
        d?.kind === 'resize'
          ? { ...d, width: Math.max(0, Math.round(d.startWidth + e.clientX - d.startX)) }
          : d,
      );
    window.addEventListener('mousemove', moveResize);
    return () => window.removeEventListener('mousemove', moveResize);
  }, [drag?.kind]);

  useEffect(() => {
    if (!drag) return;
    const up = (e: globalThis.MouseEvent) => {
      setDrag(null);
      if (drag.kind === 'resize') {
        if (drag.width !== drag.startWidth) {
          const r = store.setColumnWidth(drag.col, drag.width);
          setMessage(r.ok ? '' : r.message);
        }
        gridFocus.current = true;
        return;
      }
      if (drag.kind === 'fill') {
        const r = store.fill(drag.target, { ctrl: isCtrl(e) });
        setMessage(r.ok ? '' : r.message);
        gridFocus.current = true;
      }
    };
    window.addEventListener('mouseup', up);
    return () => window.removeEventListener('mouseup', up);
  }, [drag, store]);

  const report = (r: StoreResult) => setMessage(r.ok ? '' : r.message);
  const backToGrid = () => {
    gridFocus.current = true;
  };

  // -------------------------------------------------------------------------------------------
  // Editing

  const computeAc = (text: string, caret: number): Completion | null => {
    if (!f.autocomplete || !f.formulas) return null;
    const p = functionPrefixAt(text, caret, lang);
    if (!p) return null;
    const items = completions(p.prefix, lang).slice(0, 12);
    return items.length ? { items, index: 0, start: p.start } : null;
  };

  const startEdit = (
    text: string,
    mode: 'enter' | 'edit',
    opts: { action?: ActionName; point?: Point } = {},
  ) => {
    if (!f.edit) {
      setMessage(DISABLED_MESSAGE);
      return;
    }
    setMessage('');
    pendingCaret.current = opts.point ? opts.point.end : text.length;
    const next: EditState = { text, mode, origin: 'cell', point: opts.point ?? null, error: null, ac: null };
    if (opts.action) next.action = opts.action;
    setEdit(next);
  };

  const inputOf = (e: EditState) => (e.origin === 'cell' ? editorRef.current : barRef.current);
  const caretOf = (e: EditState) => inputOf(e)?.selectionStart ?? e.text.length;

  const applyPoint = (e: EditState, p: Point): EditState => {
    const area = areaOf(p.anchor, p.focus);
    // In a table, a click writes [@Colonne] or Tableau1[Colonne] (Excel's default option)
    // Excel would write GETPIVOTDATA (not simulated): the click is refused with a message
    const pivotIssue = store.pivotPointIssue(area);
    if (pivotIssue) return { ...e, error: { ok: false, message: pivotIssue } };
    const ref = store.pointText(store.selection.active, area) ?? formatArea(area);
    const text = e.text.slice(0, p.start) + ref + e.text.slice(p.end);
    pendingCaret.current = p.start + ref.length;
    return { ...e, text, point: { ...p, end: p.start + ref.length }, ac: null, error: null };
  };

  const step = (p: Pos, dr: number, dc: number): Pos => ({
    row: Math.max(0, Math.min(store.rows - 1, p.row + dr)),
    col: Math.max(0, Math.min(store.cols - 1, p.col + dc)),
  });

  /** Commits the text being edited. Returns false (and keeps the editor) when it is refused. */
  const commitEdit = (after: {
    within?: [number, number];
    move?: [number, number];
    all?: boolean;
  }): boolean => {
    if (!edit) return true;
    const opts: { all?: boolean; action?: ActionName } = {};
    if (after.all) opts.all = true;
    if (edit.action) opts.action = edit.action;
    const r = store.commit(edit.text, opts);
    if (!r.ok) {
      setEdit({ ...edit, error: r, ac: null });
      return false;
    }
    setEdit(null);
    setMessage(r.note ?? '');
    backToGrid();
    if (after.within) store.moveWithin(after.within[0], after.within[1]);
    if (after.move) store.move(after.move[0], after.move[1]);
    return true;
  };

  const cancelEdit = () => {
    setEdit(null);
    backToGrid();
  };

  const acceptCompletion = (e: EditState) => {
    if (!e.ac) return;
    const name = e.ac.items[e.ac.index]!;
    const caret = caretOf(e);
    const text = `${e.text.slice(0, e.ac.start)}${name}(${e.text.slice(caret)}`;
    pendingCaret.current = e.ac.start + name.length + 1;
    setEdit({ ...e, text, ac: null, point: null });
  };

  const onEditorChange = (text: string, caret: number) => {
    if (!edit) return;
    setEdit({ ...edit, text, point: null, error: null, ac: computeAc(text, caret) });
  };

  const onEditorKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (!edit) return;
    const ac = edit.ac;
    if (ac) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const n = ac.items.length;
        const index = (ac.index + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
        setEdit({ ...edit, ac: { ...ac, index } });
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        acceptCompletion(edit);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setEdit({ ...edit, ac: null });
        return;
      }
    }
    const caret = e.currentTarget.selectionStart ?? edit.text.length;
    switch (e.key) {
      case 'Enter':
        e.preventDefault();
        if (e.altKey) return; // line breaks in a cell: not available
        if (isCtrl(e)) commitEdit({ all: true });
        else commitEdit({ within: [e.shiftKey ? -1 : 1, 0] });
        return;
      case 'Tab':
        e.preventDefault();
        commitEdit({ within: [0, e.shiftKey ? -1 : 1] });
        return;
      case 'Escape':
        e.preventDefault();
        cancelEdit();
        return;
      case 'F2':
        e.preventDefault();
        setEdit({ ...edit, mode: edit.mode === 'enter' ? 'edit' : 'enter', point: null });
        return;
      case 'F4': {
        e.preventDefault();
        const t = toggleAbsolute(edit.text, caret);
        if (t) {
          pendingCaret.current = t.caret;
          setEdit({ ...edit, text: t.text, point: null, ac: null });
          store.recordAction('f4');
        }
        return;
      }
    }
    const arrow = ARROWS[e.key];
    if (arrow && edit.mode === 'enter' && edit.origin === 'cell') {
      e.preventDefault();
      const [dr, dc] = arrow;
      const move = (from: Pos) => (isCtrl(e) ? store.jumpFrom(from, dr, dc) : step(from, dr, dc));
      if (edit.point) {
        const focus = move(edit.point.focus);
        setEdit(applyPoint(edit, { ...edit.point, focus, anchor: e.shiftKey ? edit.point.anchor : focus }));
      } else if (canInsertReference(edit.text, caret, lang)) {
        const p = move(active);
        setEdit(applyPoint(edit, { start: caret, end: caret, anchor: p, focus: p }));
      } else {
        commitEdit({ move: [dr, dc] });
      }
    }
  };

  // -------------------------------------------------------------------------------------------
  // Grid keyboard (not editing)

  const onGridKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (edit || e.target !== e.currentTarget.querySelector('[role="gridcell"][tabindex="0"]')) {
      if (edit) return;
      if (!(e.target as HTMLElement).matches('[role="gridcell"]')) return;
    }
    const key = e.key;
    // AltGr is reported as Ctrl+Alt on Windows: it types characters, it is not a shortcut
    const ctrl = isCtrl(e) && !e.altKey;
    const lower = key.toLowerCase();
    if (key !== 'Tab') releaseTab.current = false;
    const handled = () => e.preventDefault();
    if (ctrl && key === 'F3') {
      handled();
      if (f.names) setNamesOpen(true);
      else setMessage(DISABLED_MESSAGE);
      return;
    }
    if (e.altKey && key === 'ArrowDown') {
      handled();
      const fa = store.filter?.area;
      if (fa && active.row === fa.top && active.col >= fa.left && active.col <= fa.right)
        setFilterCol(active.col - fa.left);
      else if (store.listChoices()) setListOpen(true);
      return;
    }
    const arrow = ARROWS[key];
    if (arrow) {
      handled();
      store.move(arrow[0], arrow[1], { extend: e.shiftKey, jump: ctrl });
      return;
    }
    if (key === 'Tab') {
      if (releaseTab.current) {
        releaseTab.current = false;
        gridFocus.current = false;
        return; // let the browser move the focus out of the grid
      }
      handled();
      store.moveWithin(0, e.shiftKey ? -1 : 1);
      return;
    }
    if (key === 'Enter') {
      handled();
      store.moveWithin(e.shiftKey ? -1 : 1, 0);
      return;
    }
    if (key === 'Home') {
      handled();
      if (ctrl) store.ctrlHome();
      else store.home();
      return;
    }
    if (key === 'End' && ctrl) {
      handled();
      store.ctrlEnd();
      return;
    }
    if (key === 'PageDown' || key === 'PageUp') {
      handled();
      store.page(key === 'PageDown' ? 1 : -1, pageSize);
      return;
    }
    if (key === ' ' && ctrl) {
      handled();
      store.selectEntireColumn();
      return;
    }
    if (key === ' ' && e.shiftKey) {
      handled();
      store.selectEntireRow();
      return;
    }
    if (key === 'F2') {
      handled();
      startEdit(store.editText(), 'edit');
      return;
    }
    if (key === 'Delete') {
      handled();
      report(store.clearSelection());
      return;
    }
    if (key === 'Backspace') {
      handled();
      startEdit('', 'enter');
      return;
    }
    if (key === 'Escape') {
      handled();
      store.cancelClipboard();
      setMessage('');
      releaseTab.current = true;
      return;
    }
    if (e.altKey && !isCtrl(e) && key === '=') {
      handled();
      const check = store.autosumCheck();
      if (!check.ok) {
        setMessage(check.message);
        return;
      }
      const text = store.autosumText();
      const open = text.indexOf('(') + 1;
      const range = text.slice(open, -1);
      const a = store.autosumArea();
      startEdit(
        text,
        'enter',
        a
          ? {
              action: 'autosum',
              point: {
                start: open,
                end: open + range.length,
                anchor: { row: a.top, col: a.left },
                focus: { row: a.bottom, col: a.right },
              },
            }
          : { action: 'autosum' },
      );
      if (!a) pendingCaret.current = open;
      return;
    }
    if (ctrl) {
      if (e.shiftKey && lower === 'l') {
        handled();
        report(store.toggleFilter());
        return;
      }
      switch (lower) {
        case 'a':
          handled();
          store.selectAll();
          return;
        case 'c':
        case 'x': {
          // On success the native copy/cut event fills the system clipboard
          const r = lower === 'c' ? store.copy() : store.cut();
          if (!r.ok) handled();
          report(r);
          return;
        }
        case 'v':
          if (store.clipboard) {
            handled();
            report(store.paste());
          } // otherwise the native paste event brings text from outside
          return;
        case 'z':
          handled();
          store.undo();
          return;
        case 'y':
          handled();
          store.redo();
          return;
        case 'd':
          handled();
          report(store.fillDown());
          return;
        case 'r':
          handled();
          report(store.fillRight());
          return;
        case ';':
          handled();
          startEdit(formatValue(store.wb.today, 'shortDate', lang), 'enter');
          return;
      }
      return;
    }
    if (key.length === 1 && (!e.altKey || isCtrl(e))) {
      handled();
      startEdit(key, 'enter');
    }
  };

  const onCopy = (e: ClipboardEvent) => {
    if (edit || !store.clipboard) return;
    e.preventDefault();
    e.clipboardData.setData('text/plain', store.clipboardText());
  };

  const onPaste = (e: ClipboardEvent) => {
    if (edit) return;
    e.preventDefault();
    if (store.clipboard) report(store.paste());
    else {
      const text = e.clipboardData.getData('text/plain');
      if (text) report(store.pasteText(text));
    }
  };

  // -------------------------------------------------------------------------------------------
  // Mouse

  const onCellMouseDown = (p: Pos, e: MouseEvent) => {
    if (e.button !== 0) return;
    if (edit) {
      const caret = edit.point ? edit.point.start : caretOf(edit);
      if (edit.point || canInsertReference(edit.text, caret, lang)) {
        e.preventDefault();
        const start = edit.point ? edit.point.start : caret;
        const end = edit.point ? edit.point.end : caret;
        setEdit(applyPoint(edit, { start, end, anchor: p, focus: p }));
        setDrag({ kind: 'point' });
        return;
      }
      if (!commitEdit({})) {
        e.preventDefault();
        return;
      }
    }
    gridFocus.current = true;
    releaseTab.current = false;
    store.selectCell(p, e.shiftKey);
    setDrag({ kind: 'select' });
  };

  const onCellMouseEnter = (p: Pos, e: MouseEvent) => {
    if (!drag || e.buttons !== 1) return;
    if (drag.kind === 'select') store.selectCell(p, true);
    else if (drag.kind === 'point' && edit?.point) setEdit(applyPoint(edit, { ...edit.point, focus: p }));
    else if (drag.kind === 'fill') setDrag({ ...drag, target: fillTarget(drag.source, p) });
  };

  const onHeaderMouseDown = (kind: 'row' | 'col', index: number, e: MouseEvent) => {
    if (e.button !== 0) return;
    e.preventDefault(); // the focus stays on the active cell
    if (edit && !commitEdit({})) return;
    gridFocus.current = true;
    const full: Area =
      kind === 'col'
        ? { top: 0, left: index, bottom: store.rows - 1, right: index }
        : { top: index, left: 0, bottom: index, right: store.cols - 1 };
    if (e.shiftKey) {
      const a = store.area();
      const merged: Area =
        kind === 'col'
          ? { top: 0, bottom: store.rows - 1, left: Math.min(a.left, index), right: Math.max(a.right, index) }
          : {
              left: 0,
              right: store.cols - 1,
              top: Math.min(a.top, index),
              bottom: Math.max(a.bottom, index),
            };
      store.selectArea(merged, store.selection.active);
    } else {
      store.selectArea(full);
    }
  };

  /** Right-click on a header: selects the row or column unless it is already selected, then the menu. */
  const onHeaderContextMenu = (kind: 'row' | 'col', index: number, e: MouseEvent) => {
    if (!f.insertDelete) return;
    e.preventDefault();
    if (edit && !commitEdit({})) return;
    const a = store.area();
    const inside =
      kind === 'col'
        ? a.top === 0 && a.bottom === store.rows - 1 && index >= a.left && index <= a.right
        : a.left === 0 && a.right === store.cols - 1 && index >= a.top && index <= a.bottom;
    if (!inside)
      store.selectArea(
        kind === 'col'
          ? { top: 0, left: index, bottom: store.rows - 1, right: index }
          : { top: index, left: 0, bottom: index, right: store.cols - 1 },
      );
    setMenu({ kind, x: e.clientX, y: e.clientY });
  };

  // -------------------------------------------------------------------------------------------
  // Toolbar actions

  const run = (fn: () => StoreResult | boolean | void) => {
    if (edit && !commitEdit({})) return;
    const r = fn();
    if (r && typeof r === 'object') report(r);
    backToGrid();
  };

  // -------------------------------------------------------------------------------------------
  // Render

  const refs = edit
    ? scanReferences(edit.text, lang).filter((r) => r.sheet === undefined || r.sheet === store.sheet)
    : [];
  const refAt = (p: Pos): number | undefined => {
    for (let i = refs.length - 1; i >= 0; i--) if (inArea(p, refs[i]!.area)) return refs[i]!.color;
    return undefined;
  };
  const activeInfo = store.cellInfo(active);
  const inputMessage = f.validation || store.validationEntries().length ? store.inputMessage() : undefined;
  const choices = store.listChoices();
  const activeTable = store.tableAtPos();
  const activePivot = store.pivotAtPos();
  const sheetTables = store.tablesOfSheet();
  const spill = store.spillArea(active);
  const clip = store.clipboard && store.clipboard.sheet === store.sheet ? store.clipboard : null;
  const fillPreview = drag?.kind === 'fill' ? drag.target : null;
  const showHandle = f.fillHandle && f.edit && !edit;
  const filter = store.filter;
  const bar = store.formulaBarText();
  const circular = store.wb
    .circularCells()
    .filter((id) => id.startsWith(`${store.sheet}!`))
    .map((id) => id.slice(store.sheet.length + 1));
  const descId = `${ids}-desc`;
  const acId = `${ids}-ac`;

  const markedSet = new Set(marked ?? []);
  const visibleRows: number[] = [];
  for (let r = 0; r < store.rows; r++) if (store.isRowVisible(r)) visibleRows.push(r);
  const visibleCols: number[] = [];
  for (let c = 0; c < store.cols; c++) if (!store.isColHidden(c)) visibleCols.push(c);
  const widthOf = (c: number) =>
    drag?.kind === 'resize' && drag.col === c ? drag.width : store.columnWidth(c);
  const style = { ...themeCssVariables(), '--xl-cols': store.cols } as CSSProperties;
  const gridStyle: CSSProperties = {
    gridTemplateColumns: `44px ${visibleCols.map((c) => `${widthOf(c)}px`).join(' ')}`,
  };

  /** The selection as a sheet reference with $ signs, for « Fait référence à ». */
  const selectionRef = () => {
    const abs = (r: number, c: number) => `$${colToLetters(c)}$${r + 1}`;
    const tl = abs(area.top, area.left);
    const ref =
      area.top === area.bottom && area.left === area.right ? tl : `${tl}:${abs(area.bottom, area.right)}`;
    return `${quoteSheet(store.sheet)}!${ref}`;
  };

  const closeMenu = () => {
    const fromToolbar = menu?.kind === 'toolbar' || menu?.kind === 'cf';
    const button = menu?.kind === 'cf' ? cfButtonRef : menuButtonRef;
    setMenu(null);
    if (fromToolbar) {
      gridFocus.current = false;
      button.current?.focus();
    } else backToGrid();
  };
  const pick = (fn: () => StoreResult) => {
    setMenu(null);
    run(fn);
  };
  const openWidth = () => {
    if (edit && !commitEdit({})) return;
    setMenu(null);
    setWidthOpen(true);
  };
  // Ribbon labels (Accueil > Insérer, Supprimer, Format) in the toolbar menu…
  const ribbonItems: MenuItem[] = [
    { label: 'Insérer des lignes dans la feuille', onSelect: () => pick(() => store.insertRows()) },
    { label: 'Insérer des colonnes dans la feuille', onSelect: () => pick(() => store.insertCols()) },
    { label: 'Supprimer des lignes dans la feuille', onSelect: () => pick(() => store.deleteRows()) },
    { label: 'Supprimer des colonnes dans la feuille', onSelect: () => pick(() => store.deleteCols()) },
    { label: 'Masquer les lignes', onSelect: () => pick(() => store.hideRows()) },
    { label: 'Masquer les colonnes', onSelect: () => pick(() => store.hideCols()) },
    { label: 'Afficher les lignes', onSelect: () => pick(() => store.unhideRows()) },
    { label: 'Afficher les colonnes', onSelect: () => pick(() => store.unhideCols()) },
    { label: 'Largeur de colonne…', onSelect: openWidth },
  ];
  // Accueil > Mise en forme conditionnelle
  const openCf = (kind: CfKind) => {
    if (edit && !commitEdit({})) return;
    setMenu(null);
    setCfDialog(kind);
  };
  const cfItems: MenuItem[] = [
    ...CF_KINDS.map((k) => ({
      label: k.kind === 'formula' ? 'Nouvelle règle : utiliser une formule…' : k.label,
      onSelect: () => openCf(k.kind),
    })),
    {
      label: 'Gérer les règles…',
      onSelect: () => {
        if (edit && !commitEdit({})) return;
        setMenu(null);
        setCfManager(true);
      },
    },
    {
      label: 'Effacer les règles de la feuille entière',
      onSelect: () => pick(() => store.clearConditionalRules()),
    },
  ];
  // …and the short labels of Excel's right-click menu on the headers
  const rowItems: MenuItem[] = [
    { label: 'Insérer', onSelect: () => pick(() => store.insertRows()) },
    { label: 'Supprimer', onSelect: () => pick(() => store.deleteRows()) },
    { label: 'Masquer', onSelect: () => pick(() => store.hideRows()) },
    { label: 'Afficher', onSelect: () => pick(() => store.unhideRows()) },
  ];
  const colItems: MenuItem[] = [
    { label: 'Insérer', onSelect: () => pick(() => store.insertCols()) },
    { label: 'Supprimer', onSelect: () => pick(() => store.deleteCols()) },
    { label: 'Masquer', onSelect: () => pick(() => store.hideCols()) },
    { label: 'Afficher', onSelect: () => pick(() => store.unhideCols()) },
    { label: 'Largeur de colonne…', onSelect: openWidth },
  ];
  const commitRename = (keepOnError: boolean) => {
    if (!renaming) return;
    const r = store.renameSheet(renaming.sheet, renaming.text);
    report(r);
    if (r.ok || !keepOnError) {
      setRenaming(null);
      backToGrid();
    }
  };

  const cell = (r: number, c: number) => {
    const p = { row: r, col: c };
    const isActive = r === active.row && c === active.col;
    const info = store.cellInfo(p);
    const selected = inArea(p, area);
    const ref = refAt(p);
    const parts = [info.address, info.display === '' ? 'vide' : info.display];
    if (info.formula) parts.push(`formule ${info.formula}`);
    if (info.error) parts.push(explainError(info.error, lang));
    const deco = store.decoration(p);
    if (deco?.note) parts.push(`note : ${deco.note}`);
    const cf = store.conditionalStyle(p);
    if (cf.fill || cf.color) parts.push(`mise en forme conditionnelle : ${styleText(cf)}`);
    const inTable = sheetTables.find(
      (t) => r >= t.area.top && r <= t.area.bottom && c >= t.area.left && c <= t.area.right,
    );
    if (inTable)
      parts.push(r === inTable.area.top ? `en-tête du tableau ${inTable.name}` : `tableau ${inTable.name}`);
    const pivotRole = store.pivotCellRole(p);
    if (store.hasPivot({ top: r, left: c, bottom: r, right: c })) parts.push('tableau croisé dynamique');
    const wrong = markedSet.has(info.address);
    if (wrong) parts.push('à corriger');
    const editingHere = isActive && edit && edit.origin === 'cell';
    const isFilterHeader = filter && r === filter.area.top && c >= filter.area.left && c <= filter.area.right;
    const nextEmpty = c + 1 >= store.cols || store.cellInfo({ row: r, col: c + 1 }).display === '';
    const classes = ['xl-cell', `xl-align-${info.align}`];
    if (isActive) classes.push('xl-active');
    if (editingHere) classes.push('xl-editing');
    if (selected) classes.push('xl-selected');
    if (typeof info.value === 'string' && nextEmpty && !inTable) classes.push('xl-overflow');
    if (inTable && r === inTable.area.top) classes.push('xl-table-header');
    else if (inTable && (r - inTable.area.top) % 2 === 1) classes.push('xl-table-band');
    if (pivotRole) classes.push(`xl-pivot-${pivotRole}`);
    if (deco?.bold) classes.push('xl-bold');
    if (deco?.note) classes.push('xl-note');
    if (wrong) classes.push('xl-wrong');
    // The open list of a validated cell spills below the cell
    if (isActive && !edit && listOpen && choices) classes.push('xl-list-open');
    const cellStyle: CSSProperties = {};
    if (ref !== undefined) cellStyle.outlineColor = THEME[REF_COLORS[ref % REF_COLORS.length]!];
    if (cf.fill) cellStyle.backgroundColor = cf.fill;
    // The selection stays visible over a conditional fill, as Excel shades it
    if (cf.fill && selected)
      cellStyle.backgroundImage = 'linear-gradient(rgba(0, 0, 0, 0.12), rgba(0, 0, 0, 0.12))';
    if (cf.color) cellStyle.color = cf.color;
    return (
      <div
        key={c}
        id={`${ids}-${info.address}`}
        role="gridcell"
        aria-colindex={c + 2}
        aria-selected={selected}
        aria-label={parts.join(', ')}
        aria-describedby={isActive && inputMessage ? `${ids}-input-message` : undefined}
        tabIndex={isActive ? 0 : -1}
        className={classes.join(' ')}
        style={cellStyle}
        title={deco?.note}
        data-ref={ref}
        data-spill={spill && inArea(p, spill) ? 'true' : undefined}
        data-clipboard={clip && inArea(p, clip.area) ? clip.mode : undefined}
        data-fill-preview={fillPreview && inArea(p, fillPreview) && !inArea(p, area) ? 'true' : undefined}
        onMouseDown={(e) => onCellMouseDown(p, e)}
        onMouseEnter={(e) => onCellMouseEnter(p, e)}
        onDoubleClick={() => {
          if (!edit) startEdit(store.editText(p), 'edit');
        }}
      >
        {editingHere ? (
          <>
            <input
              ref={editorRef}
              className="xl-cell-editor"
              aria-label={`Modifier la cellule ${info.address}`}
              aria-autocomplete={f.autocomplete ? 'list' : undefined}
              aria-controls={edit.ac ? acId : undefined}
              aria-activedescendant={edit.ac ? `${acId}-${edit.ac.index}` : undefined}
              value={edit.text}
              spellCheck={false}
              autoComplete="off"
              onChange={(e) =>
                onEditorChange(e.target.value, e.target.selectionStart ?? e.target.value.length)
              }
              onKeyDown={onEditorKeyDown}
            />
            {edit.ac && (
              <ul id={acId} role="listbox" aria-label="Fonctions" className="xl-autocomplete">
                {edit.ac.items.map((name, i) => (
                  <li
                    key={name}
                    id={`${acId}-${i}`}
                    role="option"
                    aria-selected={i === edit.ac!.index}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      acceptCompletion({ ...edit, ac: { ...edit.ac!, index: i } });
                    }}
                  >
                    {name}
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <span data-display className="xl-display">
            {isActive && edit ? edit.text : info.display}
          </span>
        )}
        {isActive && !edit && choices && (
          <button
            type="button"
            tabIndex={-1}
            className="xl-dv-button"
            aria-label={`Afficher la liste de ${info.address} (Alt+Bas)`}
            aria-haspopup="listbox"
            aria-expanded={listOpen}
            onMouseDown={(e) => {
              e.stopPropagation();
              // Keep the focus in the open list: its blur would close it, then the click reopen it
              e.preventDefault();
            }}
            onClick={() => setListOpen((o) => !o)}
          >
            ▾
          </button>
        )}
        {isActive && !edit && choices && listOpen && (
          <ListDropdown
            cell={info.address}
            items={choices}
            current={info.display}
            onPick={(item) => {
              setListOpen(false);
              const r = store.commit(item);
              report(r);
              backToGrid();
            }}
            onClose={() => {
              setListOpen(false);
              backToGrid();
            }}
          />
        )}
        {isFilterHeader && (
          <button
            type="button"
            tabIndex={-1}
            className="xl-filter-button"
            aria-label={`Filtrer la colonne ${colToLetters(c)}`}
            aria-haspopup="dialog"
            data-active={filter.columns.has(c - filter.area.left) ? 'true' : undefined}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => setFilterCol(c - filter.area.left)}
          >
            ▾
          </button>
        )}
        {showHandle && r === area.bottom && c === area.right && (
          <span
            role="button"
            tabIndex={-1}
            aria-label="Poignée de recopie"
            className="xl-fill-handle"
            onMouseDown={(e) => {
              if (e.button !== 0) return;
              e.preventDefault();
              e.stopPropagation();
              setDrag({ kind: 'fill', source: area, target: area });
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              report(store.fillDoubleClick());
              backToGrid();
            }}
          />
        )}
      </div>
    );
  };

  const formatValueOfActive = store.formatOfActive();
  const disabledTitle = (on: boolean) => (on ? undefined : DISABLED_MESSAGE);

  return (
    <div className="xl-spreadsheet" style={style}>
      <div role="toolbar" aria-label="Outils de la feuille" className="xl-toolbar">
        <button
          type="button"
          disabled={!store.canUndo() || edit !== null}
          onClick={() => run(() => store.undo())}
        >
          Annuler
        </button>
        <button
          type="button"
          disabled={!store.canRedo() || edit !== null}
          onClick={() => run(() => store.redo())}
        >
          Rétablir
        </button>
        <button
          type="button"
          disabled={!f.copyPaste || !f.edit}
          title={disabledTitle(f.copyPaste && f.edit)}
          onClick={() => run(() => store.cut())}
        >
          Couper
        </button>
        <button
          type="button"
          disabled={!f.copyPaste}
          title={disabledTitle(f.copyPaste)}
          onClick={() => run(() => store.copy())}
        >
          Copier
        </button>
        <button
          type="button"
          disabled={!f.copyPaste || !f.edit}
          title={disabledTitle(f.copyPaste && f.edit)}
          onClick={() => run(() => store.paste())}
        >
          Coller
        </button>
        <button
          type="button"
          aria-label="Somme automatique"
          disabled={!f.autosum || !f.edit || edit !== null}
          title={f.autosum && f.edit ? 'Somme automatique (Alt+=)' : DISABLED_MESSAGE}
          onClick={() => {
            const check = store.autosumCheck();
            if (!check.ok) {
              report(check);
              backToGrid();
              return;
            }
            const text = store.autosumText();
            const a = store.autosumArea();
            const open = text.indexOf('(') + 1;
            startEdit(
              text,
              'enter',
              a
                ? {
                    action: 'autosum',
                    point: {
                      start: open,
                      end: text.length - 1,
                      anchor: { row: a.top, col: a.left },
                      focus: { row: a.bottom, col: a.right },
                    },
                  }
                : { action: 'autosum' },
            );
            if (!a) pendingCaret.current = open;
          }}
        >
          Σ
        </button>
        <select
          aria-label="Format de nombre"
          disabled={!f.formats}
          title={disabledTitle(f.formats)}
          value={FORMAT_CHOICES.some((c) => c.id === formatValueOfActive) ? formatValueOfActive : ''}
          onChange={(e) => run(() => store.setFormat(e.target.value))}
        >
          {!FORMAT_CHOICES.some((c) => c.id === formatValueOfActive) && (
            <option value="">Personnalisé</option>
          )}
          {FORMAT_CHOICES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={!f.sort || !f.edit}
          title={disabledTitle(f.sort && f.edit)}
          onClick={() => {
            if (edit && !commitEdit({})) return;
            const r = store.sortArea();
            if (r.ok) setSortArea(r.area);
            else {
              report(r);
              backToGrid();
            }
          }}
        >
          Trier…
        </button>
        <button
          type="button"
          disabled={!f.filter}
          title={disabledTitle(f.filter)}
          aria-pressed={filter !== null}
          onClick={() => run(() => store.toggleFilter())}
        >
          Filtrer
        </button>
        <button
          ref={menuButtonRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded={menu?.kind === 'toolbar'}
          disabled={!f.insertDelete}
          title={disabledTitle(f.insertDelete)}
          onClick={() => {
            if (edit && !commitEdit({})) return;
            setMenu(menu?.kind === 'toolbar' ? null : { kind: 'toolbar' });
          }}
        >
          Lignes et colonnes ▾
        </button>
        <button
          type="button"
          aria-haspopup="dialog"
          disabled={!f.names}
          title={f.names ? 'Gestionnaire de noms (Ctrl+F3)' : DISABLED_MESSAGE}
          onClick={() => {
            if (edit && !commitEdit({})) return;
            setNamesOpen(true);
          }}
        >
          Noms…
        </button>
        <button
          ref={cfButtonRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded={menu?.kind === 'cf'}
          disabled={!f.conditional}
          title={disabledTitle(f.conditional)}
          onClick={() => {
            if (edit && !commitEdit({})) return;
            setMenu(menu?.kind === 'cf' ? null : { kind: 'cf' });
          }}
        >
          Mise en forme conditionnelle ▾
        </button>
        <button
          type="button"
          aria-haspopup="dialog"
          disabled={!f.validation}
          title={disabledTitle(f.validation)}
          onClick={() => {
            if (edit && !commitEdit({})) return;
            setDvOpen(true);
          }}
        >
          Validation des données…
        </button>
        <button
          type="button"
          aria-haspopup="dialog"
          disabled={!f.tables}
          title={disabledTitle(f.tables)}
          onClick={() => {
            if (edit && !commitEdit({})) return;
            setTableOpen(true);
          }}
        >
          Mettre sous forme de tableau…
        </button>
        <button
          type="button"
          aria-haspopup="dialog"
          disabled={!f.pivot}
          title={disabledTitle(f.pivot)}
          onClick={() => {
            if (edit && !commitEdit({})) return;
            setPivotOpen(activePivot ? 'edit' : 'new');
          }}
        >
          {activePivot ? 'Champs du tableau croisé…' : 'Tableau croisé dynamique…'}
        </button>
        {activePivot && (
          <button
            type="button"
            aria-haspopup="dialog"
            disabled={!f.pivot}
            onClick={() => {
              if (edit && !commitEdit({})) return;
              setPivotOpen('filter');
            }}
          >
            Filtres et tri du tableau croisé…
          </button>
        )}
        {activePivot && (
          <button
            type="button"
            disabled={!f.pivot}
            onClick={() => {
              report(store.refreshPivot());
              backToGrid();
            }}
          >
            Actualiser
          </button>
        )}
        {activeTable && (
          <label className="xl-table-name">
            Nom du tableau :{' '}
            <input
              value={tableName ?? activeTable.name}
              disabled={!f.tables}
              spellCheck={false}
              autoComplete="off"
              onFocus={(e) => {
                setTableName(activeTable.name);
                gridFocus.current = false;
                e.currentTarget.select();
              }}
              onChange={(e) => setTableName(e.target.value)}
              onBlur={() => {
                if (tableName !== null && tableName !== activeTable.name)
                  report(store.renameTable(tableName));
                setTableName(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  const r = store.renameTable(tableName ?? activeTable.name);
                  report(r);
                  if (r.ok) {
                    setTableName(null);
                    backToGrid();
                  }
                } else if (e.key === 'Escape') {
                  setTableName(null);
                  backToGrid();
                }
              }}
            />
          </label>
        )}
        {menu?.kind === 'cf' && (
          <CommandMenu
            label="Mise en forme conditionnelle"
            items={cfItems}
            onClose={closeMenu}
            anchor={cfButtonRef}
          />
        )}
        {menu?.kind === 'toolbar' && (
          <CommandMenu
            label="Lignes et colonnes"
            items={ribbonItems}
            onClose={closeMenu}
            anchor={menuButtonRef}
          />
        )}
      </div>

      <div className="xl-formula-row">
        <input
          aria-label="Zone Nom"
          className="xl-name-box"
          value={nameText ?? store.nameBoxText()}
          spellCheck={false}
          autoComplete="off"
          onFocus={(e) => {
            setNameText(store.nameBoxText());
            gridFocus.current = false;
            e.currentTarget.select();
          }}
          onChange={(e) => {
            setNameText(e.target.value);
            setNameError('');
          }}
          onBlur={() => setNameText(null)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              const r = store.nameBoxEnter(nameText ?? '');
              if (r.ok) {
                setNameText(null);
                setNameError('');
                backToGrid();
                gridRef.current?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')?.focus();
              } else {
                setNameError(r.message);
              }
            } else if (e.key === 'Escape') {
              setNameText(null);
              setNameError('');
            }
          }}
        />
        <span className="xl-fx" aria-hidden="true">
          fx
        </span>
        <input
          ref={barRef}
          aria-label="Barre de formule"
          className="xl-formula-bar"
          data-ghost={!edit && bar.ghost ? 'true' : undefined}
          readOnly={!edit && (bar.ghost || !f.edit)}
          value={edit ? edit.text : bar.text}
          spellCheck={false}
          autoComplete="off"
          onFocus={() => {
            gridFocus.current = false;
            if (bar.ghost || !f.edit) return;
            if (edit) {
              if (edit.origin !== 'bar')
                setEdit({ ...edit, origin: 'bar', mode: 'edit', point: null, ac: null });
            } else {
              setEdit({
                text: store.editText(),
                mode: 'edit',
                origin: 'bar',
                point: null,
                error: null,
                ac: null,
              });
            }
          }}
          onChange={(e) => onEditorChange(e.target.value, e.target.selectionStart ?? e.target.value.length)}
          onKeyDown={onEditorKeyDown}
        />
      </div>

      {edit?.error && (
        <div role="alert" className="xl-bubble">
          <p>
            <strong>
              {edit.text.startsWith('=')
                ? 'Il y a un problème avec cette formule.'
                : 'Cette saisie est refusée.'}
            </strong>
          </p>
          <p>{edit.error.message}</p>
          {edit.error.hint && <p>{edit.error.hint}</p>}
          <div className="xl-dialog-actions">
            {edit.error.fix && (
              <button
                type="button"
                onClick={() => {
                  pendingCaret.current = edit.error!.fix!.length;
                  setEdit({ ...edit, text: edit.error!.fix!, error: null, origin: 'cell' });
                }}
              >
                Corriger pour moi
              </button>
            )}
            <button type="button" onClick={() => setEdit({ ...edit, error: null })}>
              OK
            </button>
          </div>
        </div>
      )}
      {nameError && (
        <div role="alert" className="xl-bubble">
          {nameError}
        </div>
      )}
      {!edit && inputMessage && (
        <div id={`${ids}-input-message`} role="note" className="xl-input-message">
          {inputMessage.title && <strong>{inputMessage.title}</strong>}
          {inputMessage.text && <p>{inputMessage.text}</p>}
        </div>
      )}
      {!edit && activeInfo.error && (
        <div role="note" className="xl-error-note">
          ⚠ {explainError(activeInfo.error, lang)}
        </div>
      )}

      <p id={descId} className="xl-visually-hidden">
        Utilise les flèches pour te déplacer. Appuie sur Échap puis Tab pour quitter la feuille.
      </p>
      <div
        ref={gridRef}
        onCut={onCopy}
        role="grid"
        tabIndex={-1}
        aria-label={label}
        aria-describedby={descId}
        aria-rowcount={store.rows + 1}
        aria-colcount={store.cols + 1}
        aria-multiselectable="true"
        className="xl-grid"
        style={gridStyle}
        onKeyDown={onGridKeyDown}
        onCopy={onCopy}
        onPaste={onPaste}
        onFocus={() => {
          gridFocus.current = true;
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) gridFocus.current = false;
        }}
      >
        <div role="row" aria-rowindex={1} className="xl-row">
          <div
            role="columnheader"
            tabIndex={-1}
            aria-colindex={1}
            className="xl-corner"
            onMouseDown={(e) => {
              if (e.button !== 0) return;
              e.preventDefault();
              if (!edit || commitEdit({})) {
                backToGrid();
                store.selectArea({ top: 0, left: 0, bottom: store.rows - 1, right: store.cols - 1 });
              }
            }}
          >
            <span className="xl-visually-hidden">Tout sélectionner</span>
          </div>
          {visibleCols.map((c) => (
            <div
              key={c}
              role="columnheader"
              tabIndex={-1}
              aria-colindex={c + 2}
              className={`xl-col-header${c >= area.left && c <= area.right ? ' xl-header-selected' : ''}${c > 0 && store.isColHidden(c - 1) ? ' xl-hidden-before' : ''}`}
              onMouseDown={(e) => onHeaderMouseDown('col', c, e)}
              onContextMenu={(e) => onHeaderContextMenu('col', c, e)}
            >
              {colToLetters(c)}
              {f.insertDelete && (
                // Mouse only, hidden from assistive technologies: the keyboard alternative is
                // « Largeur de colonne… » in the menus
                <span
                  aria-hidden="true"
                  data-resize={colToLetters(c)}
                  className="xl-col-resize"
                  onMouseDown={(e) => {
                    if (e.button !== 0) return;
                    e.preventDefault();
                    e.stopPropagation();
                    if (edit && !commitEdit({})) return;
                    const w = store.columnWidth(c);
                    setDrag({ kind: 'resize', col: c, startX: e.clientX, startWidth: w, width: w });
                  }}
                />
              )}
            </div>
          ))}
        </div>
        {visibleRows.map((r) => (
          <div key={r} role="row" aria-rowindex={r + 2} className="xl-row">
            <div
              role="rowheader"
              tabIndex={-1}
              aria-colindex={1}
              className={`xl-row-header${r >= area.top && r <= area.bottom ? ' xl-header-selected' : ''}${r + 1 < store.rows && !store.isRowVisible(r + 1) ? ' xl-hidden-after' : ''}${r > 0 && !store.isRowVisible(r - 1) && visibleRows[0] === r ? ' xl-hidden-before' : ''}`}
              onMouseDown={(e) => onHeaderMouseDown('row', r, e)}
              onContextMenu={(e) => onHeaderContextMenu('row', r, e)}
            >
              {r + 1}
            </div>
            {visibleCols.map((c) => cell(r, c))}
          </div>
        ))}
      </div>

      {f.sheets && (
        <div className="xl-tabs">
          <div role="tablist" aria-label="Feuilles">
            {store.wb.sheetNames().map((name) =>
              renaming?.sheet === name ? (
                <input
                  key={name}
                  ref={renameRef}
                  aria-label={`Nouveau nom de la feuille ${name}`}
                  className="xl-tab-rename"
                  value={renaming.text}
                  maxLength={40}
                  onChange={(e) => setRenaming({ sheet: name, text: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitRename(true);
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      setRenaming(null);
                      backToGrid();
                    }
                  }}
                  onBlur={() => commitRename(false)}
                />
              ) : (
                <button
                  key={name}
                  type="button"
                  role="tab"
                  aria-selected={name === store.sheet}
                  draggable
                  onClick={() => run(() => store.setSheet(name))}
                  onDoubleClick={() => {
                    if (edit && !commitEdit({})) return;
                    setRenaming({ sheet: name, text: name });
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setMenu({ kind: 'tab', sheet: name, x: e.clientX, y: e.clientY });
                  }}
                  onKeyDown={(e) => {
                    // Maj+F10 or the menu key: the tab's menu, below the tab
                    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
                      e.preventDefault();
                      const r = e.currentTarget.getBoundingClientRect();
                      setMenu({ kind: 'tab', sheet: name, x: r.left, y: r.bottom });
                    }
                  }}
                  onDragStart={(e) => e.dataTransfer.setData('text/x-xl-sheet', name)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const moved = e.dataTransfer.getData('text/x-xl-sheet');
                    if (!moved || moved === name) return;
                    const others = store.wb.sheetNames().filter((n) => n !== moved);
                    run(() => store.moveSheet(moved, others.indexOf(name)));
                  }}
                >
                  {name}
                </button>
              ),
            )}
          </div>
          <button
            type="button"
            aria-label="Nouvelle feuille"
            onClick={() => run(() => store.addSheet())}
            // A tab dropped on « + » goes last
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const moved = e.dataTransfer.getData('text/x-xl-sheet');
              if (moved) run(() => store.moveSheet(moved, store.wb.sheetNames().length - 1));
            }}
          >
            +
          </button>
        </div>
      )}

      <div className="xl-statusbar">
        <div role="status" className="xl-status">
          {message}
        </div>
        {circular.length > 0 && <p className="xl-circular">Référence circulaire : {circular[0]}</p>}
      </div>

      {filterCol !== null && filter && (
        <FilterDialog
          column={colToLetters(filter.area.left + filterCol)}
          values={store.filterValues(filterCol)}
          sortEnabled={f.sort && f.edit}
          onSort={(order) => {
            report(store.sort([{ col: filterCol, order }], { area: filter.area, header: true }));
            setFilterCol(null);
            backToGrid();
          }}
          onApply={(allowed) => {
            report(store.setColumnFilter(filterCol, allowed));
            setFilterCol(null);
            backToGrid();
          }}
          onClose={() => {
            setFilterCol(null);
            backToGrid();
          }}
        />
      )}
      {(menu?.kind === 'row' || menu?.kind === 'col') && (
        <CommandMenu
          label={menu.kind === 'row' ? 'Lignes' : 'Colonnes'}
          items={menu.kind === 'row' ? rowItems : colItems}
          position={{ x: menu.x, y: menu.y }}
          onClose={closeMenu}
        />
      )}
      {menu?.kind === 'tab' && (
        <CommandMenu
          label={`Feuille ${menu.sheet}`}
          position={{ x: menu.x, y: menu.y }}
          onClose={closeMenu}
          items={[
            {
              label: 'Renommer',
              onSelect: () => {
                setMenu(null);
                setRenaming({ sheet: menu.sheet, text: menu.sheet });
              },
            },
            {
              label: 'Déplacer…',
              onSelect: () => {
                setMenu(null);
                setMoving(menu.sheet);
              },
            },
          ]}
        />
      )}
      {widthOpen && (
        <WidthDialog
          columns={
            area.left === area.right
              ? colToLetters(area.left)
              : `${colToLetters(area.left)}:${colToLetters(area.right)}`
          }
          width={store.columnWidth(area.left)}
          onApply={(px) => {
            setWidthOpen(false);
            // The dialog applies to every column of the selection, as in Excel
            run(() => store.setColumnWidths(area.left, area.right, px));
          }}
          onClose={() => {
            setWidthOpen(false);
            backToGrid();
          }}
        />
      )}
      {(pivotOpen === 'new' || pivotOpen === 'edit') && (
        <PivotDialog
          existing={pivotOpen === 'edit' && !!activePivot}
          initial={pivotDialogInitial(store, pivotOpen === 'edit' ? activePivot : undefined)}
          fieldsOf={(source) =>
            pivotOpen === 'edit' && activePivot
              ? store.pivotFieldsOf(activePivot)
              : store.pivotSourceFields(source)
          }
          onApply={(v) => {
            const editing = pivotOpen === 'edit' && activePivot;
            const fields = pivotFieldsFromDialog(v, editing ? activePivot.fields : undefined);
            if (typeof fields === 'string') return fields;
            const r = editing
              ? store.changePivot(fields)
              : store.createPivot({ source: v.source, dest: v.dest, fields });
            if (!r.ok) return r.message;
            setPivotOpen(null);
            backToGrid();
            return null;
          }}
          onClose={() => {
            setPivotOpen(null);
            backToGrid();
          }}
        />
      )}
      {pivotOpen === 'filter' && activePivot && (
        <PivotFilterDialog
          fields={pivotFilterFields(store, activePivot)}
          values={pivotValueCaptions(store, activePivot)}
          initial={pivotFilterInitial(store, activePivot)}
          onApply={(v) => {
            const fields = pivotFieldsFromFilter(store, activePivot, v);
            if (typeof fields === 'string') return fields;
            const r = store.changePivot(fields);
            if (!r.ok) return r.message;
            setPivotOpen(null);
            backToGrid();
            return null;
          }}
          onClose={() => {
            setPivotOpen(null);
            backToGrid();
          }}
        />
      )}
      {tableOpen && (
        <TableDialog
          range={store.tableDialogRange()}
          onApply={(range, headers) => {
            const r = store.createTable({ range, headers });
            if (!r.ok) return r.message;
            setTableOpen(false);
            backToGrid();
            return null;
          }}
          onClose={() => {
            setTableOpen(false);
            backToGrid();
          }}
        />
      )}
      {dvOpen && (
        <ValidationDialog
          range={store.rangeText()}
          initial={store.validationFields()}
          mix={store.validationMix()}
          onApply={(input) => {
            const r = store.setValidation(input);
            if (!r.ok) return r.message;
            setDvOpen(false);
            backToGrid();
            return null;
          }}
          onClear={() => {
            report(store.clearValidation());
            setDvOpen(false);
            backToGrid();
          }}
          onClose={() => {
            setDvOpen(false);
            backToGrid();
          }}
        />
      )}
      {cfDialog && (
        <ConditionalRuleDialog
          kind={cfDialog}
          range={store.rangeText()}
          onApply={(values, style) => {
            const r = store.addConditionalRule({ kind: cfDialog, values, style });
            if (!r.ok) return r.message;
            setCfDialog(null);
            backToGrid();
            return null;
          }}
          onClose={() => {
            setCfDialog(null);
            backToGrid();
          }}
        />
      )}
      {cfManager && (
        <ConditionalRulesDialog
          rules={store.describeConditionalRules()}
          onMove={(i, d) => report(store.moveConditionalRule(i, d))}
          onDelete={(i) => report(store.deleteConditionalRule(i))}
          onClose={() => {
            setCfManager(false);
            backToGrid();
          }}
        />
      )}
      {namesOpen && (
        <NameManagerDialog
          names={store.definedNames()}
          selection={`=${selectionRef()}`}
          onAdd={(name, refersTo) => {
            const r = store.defineName(name, refersTo);
            return r.ok ? null : r.message;
          }}
          onDelete={(name) => {
            const r = store.deleteName(name);
            return r.ok ? null : r.message;
          }}
          onClose={() => {
            setNamesOpen(false);
            backToGrid();
          }}
        />
      )}
      {moving && (
        <MoveSheetDialog
          sheet={moving}
          sheets={store.wb.sheetNames()}
          onMove={(index) => {
            setMoving(null);
            run(() => store.moveSheet(moving, index));
          }}
          onClose={() => {
            setMoving(null);
            backToGrid();
          }}
        />
      )}
      {sortArea && (
        <SortDialog
          area={sortArea}
          headerGuess={store.guessHeader(sortArea)}
          headerNames={Array.from(
            { length: sortArea.right - sortArea.left + 1 },
            (_, i) => store.cellInfo({ row: sortArea.top, col: sortArea.left + i }).display,
          )}
          onSort={(keys, header) => {
            report(store.sort(keys, { area: sortArea, header }));
            setSortArea(null);
            backToGrid();
          }}
          onClose={() => {
            setSortArea(null);
            backToGrid();
          }}
        />
      )}
    </div>
  );
}
