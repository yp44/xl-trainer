/**
 * WorkbookStore: everything the simulator needs beyond the workbook model. Selection and
 * keyboard navigation, typing, clipboard, fill handle, sort, filter, formats, undo/redo,
 * feature flags and the action log used by exercises. Pure TypeScript: the React components
 * only translate DOM events into calls to this store.
 */
import { formatValue, isDateFormat } from '../engine/numberFormat';
import {
  accepts,
  buildValidation,
  DV_DEFAULT_ERROR,
  listItems,
  listSourceCells,
  ruleFields,
  type DvInput,
  type DvMessage,
  type DvRule,
} from './validation';
import {
  buildRule,
  cellStyle,
  CF_STYLES,
  describeRule,
  intersects as cfIntersects,
  type CfKind,
  type CfRule,
  type CfStyleId,
} from './conditional';
import {
  formatAddress,
  formatArea,
  parseArea,
  quoteSheet,
  type Area,
  type CellAddress,
} from '../engine/address';
import { parseCanonicalTokens, parseFormula, printFormula, translateFormula } from '../engine/formula';
import { localizeFunction } from '../engine/locale/functions';
import type { Locale } from '../engine/locale/locale';
import type { Token } from '../engine/tokens';
import { EMPTY, ExcelError, isEmpty, type ErrorCode, type Scalar } from '../engine/values';
import { planFill } from './autofill';
import { compareSortValues } from './sortOrder';
import {
  buildPivot,
  normalizePivotFields,
  prunePivotItems,
  sameCache,
  sameItem,
  type PivotCache,
  type PivotFields,
  type PivotFieldsInput,
} from './pivot';
import { DISABLED_MESSAGE, resolveFeatures, type FeatureFlags, type ResolvedFeatures } from './features';
import { parseInput } from './input';
import { nameError, NAME_RULES } from './names';
import { adjustArea, adjustCoord, type StructureOp } from './structure';
import {
  shiftedData,
  Workbook,
  type CellData,
  type PivotDef,
  type TableDef,
  type WorkbookState,
} from './workbook';
import { shiftTokens } from './refAdjust';
import { structuredText } from '../engine/printer';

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
  | 'sheet'
  | 'insertDelete'
  | 'hide'
  | 'columnWidth'
  | 'name'
  | 'conditional'
  | 'validation'
  | 'table'
  | 'pivot';

export type StoreEvent =
  { type: 'selection'; range: string; active: string } | { type: 'action'; action: ActionName };

export type StoreResult =
  | { ok: true; note?: string }
  | { ok: false; message: string; hint?: string; position?: number; fix?: string };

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

/** Hidden rows and columns and column widths of a sheet (view state, undoable as in Excel). */
export interface ValidationEntry {
  area: Area;
  rule: DvRule | null;
}

export interface SheetLayout {
  hiddenRows: number[];
  hiddenCols: number[];
  /** Width in pixels of the columns that are not at the default width. */
  widths: [number, number][];
  /** Conditional formatting rules, highest priority first. */
  rules?: CfRule[];
  /** Data validation: the last entry that contains a cell gives its rule (null: none). */
  validation?: ValidationEntry[];
}

interface Snapshot {
  wb: WorkbookState;
  layouts: [string, SheetLayout][];
  locked: Area[];
  decorations: [string, CellDecoration][];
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

export { compareSortValues } from './sortOrder';

/** Characters the simulator accepts in a table header (no escaping needed in references). */
const HEADER_CHARS = /^[A-Za-z0-9_ À-ÖØ-öø-ɏ]+$/;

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
  conditional:
    'Cette action n’est pas disponible sur des cellules qui ont une mise en forme conditionnelle : Excel déplacerait aussi leurs règles, ce que le simulateur ne fait pas encore.',
  structConditional:
    'Supprime d’abord les règles de mise en forme conditionnelle de la feuille : le simulateur ne sait pas encore les déplacer avec les lignes et les colonnes.',
  validation:
    'Cette action n’est pas disponible sur des cellules qui ont une validation des données : Excel remplacerait ou déplacerait leur validation, ce que le simulateur ne fait pas encore.',
  tableRange: 'Indique une plage de cette feuille, comme =$A$1:$D$9.',
  tableHeaders:
    'Le simulateur crée seulement des tableaux dont la première ligne contient les en-têtes : coche « Mon tableau comporte des en-têtes ».',
  tableRows: 'Le tableau doit avoir une ligne d’en-têtes et au moins une ligne de données.',
  tableOverlap: 'Cette plage touche un tableau existant.',
  tableWithRules:
    'Le simulateur ne crée pas de tableau sur une feuille qui a une mise en forme conditionnelle ou une validation des données.',
  tableFilter: 'Retire le filtre avant de créer un tableau.',
  tableFormulas:
    'Le simulateur crée un tableau seulement sur des valeurs : ajoute les formules une fois le tableau créé.',
  tableName:
    'Ce nom n’est pas valide : il commence par une lettre ou _, sans espace, et ne ressemble pas à une référence de cellule.',
  noTable: 'Sélectionne une cellule du tableau.',
  headerEmpty: 'Un en-tête de tableau ne peut pas être vide.',
  headerText: 'Les en-têtes d’un tableau sont des textes.',
  headerFormula: 'Un en-tête de tableau ne peut pas contenir de formule.',
  headerChars:
    'Le simulateur accepte dans un en-tête les lettres, les chiffres, l’espace et _ (sans espace au début ni à la fin).',
  headerTaken: 'Chaque colonne du tableau doit avoir un en-tête différent.',
  calcException:
    'Cette colonne est une colonne calculée : modifie sa formule, elle s’applique à toute la colonne. Le simulateur ne gère pas les cellules qui font exception.',
  calcBelow:
    'Commence la nouvelle ligne dans une autre colonne : la formule de cette colonne calculée y sera recopiée.',
  tableAll:
    'Ctrl+Entrée n’est pas disponible sur les cellules d’un tableau, ni juste en dessous ou à sa droite, dans le simulateur.',
  ruleTable: 'Un nom de tableau n’est pas disponible dans une règle dans le simulateur.',
  tableAction: 'Cette action n’est pas disponible sur les cellules d’un tableau dans le simulateur.',
  pivotEdit:
    'Le simulateur ne permet pas de taper dans un tableau croisé dynamique : change ses champs, ou sa source puis Actualiser.',
  pivotAction:
    'Cette action n’est pas disponible sur les cellules d’un tableau croisé dynamique dans le simulateur.',
  pivotSheet:
    'Cette action n’est pas disponible sur une feuille qui contient un tableau croisé dynamique dans le simulateur.',
  pivotPoint:
    'Désigner une valeur d’un tableau croisé dynamique écrirait LIREDONNEESTABCROISDYNAMIQUE, qui n’est pas disponible dans le simulateur : tape l’adresse de la cellule.',
  pivotFilter: 'Retire le filtre avant de créer un tableau croisé dynamique.',
  pivotTableSource:
    'Le simulateur ne crée pas de tableau croisé dynamique à partir d’une plage qui touche un tableau.',
  pivotName: 'Un tableau croisé dynamique porte déjà ce nom.',
  tableGrowPivot:
    'Cette saisie agrandirait le tableau sur un tableau croisé dynamique : ce cas n’est pas disponible dans le simulateur.',
  pivotSourceGone: 'Le tableau source de ce tableau croisé dynamique n’existe plus.',
  tableOnPivot: 'Cette plage touche un tableau croisé dynamique.',
  pivotAutosum: 'La somme automatique n’est pas disponible dans un tableau croisé dynamique.',
  pivotSource:
    'Indique une plage de la feuille active, en-têtes compris, comme =$A$1:$C$9, ou le nom d’un de ses tableaux.',
  pivotDest: 'Indique une seule cellule de la feuille active comme emplacement, par exemple =$F$1.',
  pivotRoom:
    'Le tableau croisé dynamique n’a pas la place : les cellules où il s’afficherait doivent être vides, hors de la source et dans la grille.',
  pivotDate:
    'Un champ de dates en ligne ou en colonne serait regroupé par Excel : ce cas n’est pas disponible dans le simulateur.',
  noPivot: 'Sélectionne une cellule du tableau croisé dynamique.',
  tableEdge:
    'Cette action n’est pas disponible sur les cellules d’un tableau, ni juste en dessous ou à sa droite, dans le simulateur.',
  tableSheet: 'Cette action n’est pas disponible sur une feuille qui contient un tableau dans le simulateur.',
  srefFill:
    'Le simulateur ne recopie pas vers la droite ou la gauche une formule avec une référence structurée : Excel décalerait la colonne. Copie-la et colle-la.',
  srefTable: 'Il y a un problème avec cette formule : ce tableau n’existe pas.',
  srefColumn: 'Il y a un problème avec cette formule : cette colonne n’existe pas dans le tableau.',
  srefOutside:
    'Il y a un problème avec cette formule : en dehors d’un tableau, écris son nom avant la colonne, comme Tableau1[Montant].',
  srefOtherSheet: 'Le simulateur n’accepte [@Colonne] que sur la feuille du tableau.',
  structValidation:
    'Efface d’abord la validation des données de la feuille : le simulateur ne sait pas encore la déplacer avec les lignes et les colonnes.',
  cutValidation:
    'Couper et coller n’est pas disponible sur une feuille qui a une validation des données : Excel déplacerait la validation avec les cellules. Utilise Copier.',
  cutConditional:
    'Couper et coller n’est pas disponible sur une feuille qui a des règles de mise en forme conditionnelle : Excel mettrait à jour les références des règles, ce que le simulateur ne fait pas encore. Utilise Copier.',
  decorated:
    "Cette action n'est pas disponible sur des cellules mises en forme par l'exercice (gras, note) : le simulateur ne sait pas encore déplacer leur mise en forme.",
  hiddenManual:
    'Des lignes ou des colonnes masquées sont dans la sélection : cette opération n’est pas disponible dans le simulateur. Affiche-les d’abord.',
  structFilter: 'Retire le filtre avant d’insérer ou de supprimer des lignes ou des colonnes.',
  structGrid: "Plus de place : des cellules remplies sortiraient de la feuille de l'exercice.",
  structLocked: 'Ces lignes ou colonnes contiennent des cellules protégées pour cet exercice.',
  hideAll: 'Impossible de masquer toutes les lignes ou toutes les colonnes de la feuille.',
  sheetEmpty: 'Le nom de la feuille ne peut pas être vide.',
  sheetLong: 'Le nom de la feuille ne peut pas dépasser 31 caractères.',
  sheetChars: 'Le nom de la feuille ne peut contenir ni deux-points ni les caractères \\ / ? * [ ]',
  unknownSheet: 'Cette feuille n’existe pas.',
  nameInvalid: `Tape une référence (B1, A1:C5) ou un nom valide. ${NAME_RULES}`,
  nameTaken: 'Ce nom existe déjà (les majuscules ne comptent pas).',
  unknownRule: 'Cette règle n’existe pas.',
  refersTo:
    'La référence doit être une cellule ou une plage absolue, avec des $ : par exemple =Feuil1!$B$1 ou =$B$2:$B$9. Le simulateur ne propose pas les noms relatifs.',
  unknownName: 'Ce nom n’existe pas.',
  hideFiltered:
    'Un filtre est actif sur ces lignes : retire-le avant de masquer ou d’afficher des lignes à la main.',
  filterHidden:
    'Des lignes masquées à la main sont dans ce tableau : affiche-les avant de filtrer (le simulateur ne sait pas combiner les deux).',
  sheetQuote: 'Le nom de la feuille ne peut ni commencer ni finir par une apostrophe.',
  sheetTaken: 'Ce nom est déjà pris par une autre feuille (les majuscules ne comptent pas).',
  sheetReserved: '« Historique » est un nom réservé par Excel.',
};

/** Default column width of the simulator grid, in pixels. */
export const DEFAULT_COLUMN_WIDTH = 110;

const emptyLayout = (): SheetLayout => ({ hiddenRows: [], hiddenCols: [], widths: [] });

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
  private layouts = new Map<string, SheetLayout>();
  /** Position of each sheet of the exercise at creation, by current name (drafts match on it). */
  private origins = new Map<string, number>();
  private cfCache: {
    version: number;
    rules: CfRule[] | null;
    sheet: string;
    styles: Map<number, { fill?: string; color?: string }>;
  } = { version: -1, rules: null, sheet: '', styles: new Map() };
  /** Sheet names when the store was created, by origin index. */
  private originalNames: string[] = [];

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
    this.wb.sheetNames().forEach((n, i) => this.origins.set(n, i));
    this.originalNames = this.wb.sheetNames();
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

  /**
   * Called when what a draft saves changes: cells (workbook) or layout (hidden rows and columns,
   * widths). Selection changes are not included.
   */
  subscribeContent(fn: () => void): () => void {
    const off = this.wb.subscribe(fn);
    this.contentListeners.add(fn);
    return () => {
      off();
      this.contentListeners.delete(fn);
    };
  }

  private contentListeners = new Set<() => void>();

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

  /** A table of the sheet shown touches the area. */
  hasTable(area: Area): boolean {
    return this.wb.tables().some((t) => t.sheet === this.sheet && cfIntersects(t.area, area));
  }

  hasPivot(area: Area): boolean {
    return this.wb.pivots().some((p) => p.sheet === this.sheet && cfIntersects(p.area, area));
  }

  /** A table or a PivotTable touches the area: the action is not taken in charge. */
  private objectIssue(area: Area): string | null {
    if (this.hasTable(area)) return MSG.tableAction;
    if (this.hasPivot(area)) return MSG.pivotAction;
    return null;
  }

  /** The sheet has a table or a PivotTable. */
  private sheetObjectIssue(): string | null {
    if (this.sheetHasTable()) return MSG.tableSheet;
    if (this.wb.pivots().some((p) => p.sheet === this.sheet)) return MSG.pivotSheet;
    return null;
  }

  private sheetHasTable(): boolean {
    return this.wb.tables().some((t) => t.sheet === this.sheet);
  }

  hasConditional(area: Area): boolean {
    return this.conditionalRules().some((r) => cfIntersects(r.area, area));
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
    while (r >= 0 && r < this.rows && !this.isRowVisible(r)) r += d;
    return r < 0 || r >= this.rows ? row : r;
  }

  /** Column of the next visible column from `col` in direction `d` (hidden columns are skipped). */
  private stepCol(col: number, d: number): number {
    let c = col + d;
    while (c >= 0 && c < this.cols && this.isColHidden(c)) c += d;
    return c < 0 || c >= this.cols ? col : c;
  }

  private nonEmpty(p: Pos): boolean {
    return !isEmpty(this.valueAt(p));
  }

  private valueAt(p: Pos): Scalar {
    return this.wb.getValue(this.sheet, formatAddress(p));
  }

  private stepPos(p: Pos, dr: number, dc: number): Pos {
    let row = p.row;
    let col = p.col;
    for (let i = 0; i < Math.abs(dr); i++) row = this.stepRow(row, Math.sign(dr));
    for (let i = 0; i < Math.abs(dc); i++) col = this.stepCol(col, Math.sign(dc));
    return this.clamp({ row, col });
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
      if (this.isRowVisible(row) && !this.isColHidden(col)) break;
    }
    if (!this.isRowVisible(row) || this.isColHidden(col)) ({ row, col } = start);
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
    this.selectCell({ row: this.selection.active.row, col: this.isColHidden(0) ? this.stepCol(0, 1) : 0 });
  }

  ctrlHome(): void {
    this.selectCell({
      row: this.isRowVisible(0) ? 0 : this.stepRow(0, 1),
      col: this.isColHidden(0) ? this.stepCol(0, 1) : 0,
    });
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
    // Whole rows (4:6) or columns (C:D), as in Excel's Name Box: the rows or columns of the grid
    const whole = /^\$?(\d+):\$?(\d+)$/.exec(t) ?? /^\$?([A-Za-z]{1,3}):\$?([A-Za-z]{1,3})$/.exec(t);
    if (whole) {
      const isRows = /^\d/.test(whole[1]!.replace('$', ''));
      const a = isRows ? parseArea(`A${whole[1]}:A${whole[2]}`) : parseArea(`${whole[1]}1:${whole[2]}1`);
      if (a) {
        const full = isRows
          ? { top: a.top, bottom: a.bottom, left: 0, right: this.cols - 1 }
          : { top: 0, bottom: this.rows - 1, left: a.left, right: a.right };
        if (full.bottom >= this.rows || full.right >= this.cols) return fail(MSG.outsideGrid);
        this.selectArea(full);
        return ok;
      }
    }
    const area = parseArea(t.replace(/\$/g, ''));
    if (area) {
      if (area.bottom >= this.rows || area.right >= this.cols) return fail(MSG.outsideGrid);
      this.selectArea(area);
      return ok;
    }
    const table = this.wb.getTable(t);
    if (table && !this.wb.getName(t)) {
      // A table name selects its data rows, as in Excel's Name Box
      if (table.sheet !== this.sheet) this.setSheet(table.sheet);
      this.selectArea({ ...table.area, top: table.area.top + 1 });
      return ok;
    }
    const def = this.wb.getName(t);
    if (def) {
      if (def.area.bottom >= this.rows || def.area.right >= this.cols) return fail(MSG.outsideGrid);
      if (def.sheet !== this.sheet) this.setSheet(def.sheet);
      this.selectArea(def.area);
      return ok;
    }
    // A reference on a sheet, as in Excel's Name Box: Janvier!B5, 'Ventes 2026'!A1:C3
    const target = t.includes('!') ? parseRefersTo(t, this.sheet) : null;
    if (target) {
      const sheet = this.wb.sheetNames().find((n) => n.toLowerCase() === target.sheet.toLowerCase());
      if (!sheet) return fail(MSG.unknownSheet);
      const a = target.area;
      if (a.bottom >= this.rows || a.right >= this.cols) return fail(MSG.outsideGrid);
      if (sheet !== this.sheet) this.setSheet(sheet);
      this.selectArea(a);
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
      layouts: [...this.layouts],
      locked: this.locked,
      decorations: [...this.decorations],
      filters: [...this.filters].map(([k, f]) => [k, cloneFilter(f)]),
      sheet: this.sheet,
      selection: this.selection,
    };
  }

  private restore(s: Snapshot, rollback = false): void {
    this.filters = new Map(s.filters.map(([k, f]) => [k, cloneFilter(f)]));
    this.layouts = new Map(s.layouts);
    this.locked = s.locked;
    this.decorations = new Map(s.decorations);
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
  /**
   * Runs a change as one undoable action. `refuse`, called once the change is calculated, can
   * still cancel it without a trace (data validation's Stop alert).
   */
  private mutate(action: ActionName, fn: () => StoreResult, refuse?: () => string | null): StoreResult {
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
    if (result.ok && refuse) {
      const issue = refuse();
      if (issue) result = fail(issue);
    }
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
    for (const l of this.contentListeners) l();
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

  /**
   * Why an operation on `area` is refused because of hidden cells, or null. Rows hidden by hand
   * and hidden columns are refused for every operation on several cells: Excel then works on the
   * hidden cells too, unlike rows hidden by a filter, and this is not simulated.
   */
  private hiddenIssue(area: Area, filterToo = true): string | null {
    const single = area.top === area.bottom && area.left === area.right;
    if (!single) {
      const l = this.layout();
      if (l.hiddenRows.some((r) => r >= area.top && r <= area.bottom)) return MSG.hiddenManual;
      if (l.hiddenCols.some((c) => c >= area.left && c <= area.right)) return MSG.hiddenManual;
    }
    return filterToo && this.hasHiddenRows(area) ? MSG.hidden : null;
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
    const at = this.selection.active;
    const edited = opts.all ? this.area() : { top: at.row, left: at.col, bottom: at.row, right: at.col };
    if (this.hasPivot(edited)) return fail(MSG.pivotEdit);
    if (!this.wb.tables().length) {
      // Without any table, a structured reference cannot exist: Excel refuses the formula
      if (parseInput(raw, this.language, this.wb.today).kind === 'formula') {
        const issue = this.structuredIssue(raw, this.selection.active);
        if (issue) return fail(issue);
      }
      return this.commitCell(raw, opts);
    }
    return this.commitInTables(raw, opts);
  }

  private commitCell(raw: string, opts: { all?: boolean; action?: ActionName } = {}): StoreResult {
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
    const prev = this.wb.getCellAt(this.sheet, active.row, active.col);
    const wasEmpty = !prev || prev.input.kind === 'empty';
    const result = this.mutate(
      opts.action ?? 'edit',
      () => {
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
          if (this.hiddenIssue(area)) return fail(this.hiddenIssue(area)!);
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
      },
      // Like Excel's Stop alert, an entry that breaks the cell's validation is refused
      () => this.validationIssue(editArea),
    );
    if (result.ok) this.clipboard = null;
    if (result.ok && !opts.all && wasEmpty) {
      const note = this.autoExtendNote(active);
      if (note) return { ok: true, note };
    }
    return result;
  }

  /**
   * Excel can extend a formula's range to a number typed just after its end (option « Étendre
   * les formules et formats des plages de données », on by default). Its exact rules are not
   * documented, so the simulator does not do it: it says so instead of silently differing.
   */
  private autoExtendNote(p: Pos): string | null {
    if (typeof this.valueAt(p) !== 'number') return null;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const d = this.wb.getCellAt(this.sheet, r, c);
        if (d?.input.kind !== 'formula') continue;
        const tokens = d.input.tokens;
        for (let i = 0; i + 2 < tokens.length; i++) {
          const a = tokens[i]!;
          const colon = tokens[i + 1]!;
          const b = tokens[i + 2]!;
          if (a.t !== 'ref' || b.t !== 'ref' || a.ref.kind !== 'cell' || b.ref.kind !== 'cell') continue;
          if (colon.t !== 'op' || colon.v !== ':') continue;
          if (a.sheet !== undefined && a.sheet.toLowerCase() !== this.sheet.toLowerCase()) continue;
          const top = Math.min(a.ref.row, b.ref.row);
          const bottom = Math.max(a.ref.row, b.ref.row);
          const left = Math.min(a.ref.col, b.ref.col);
          const right = Math.max(a.ref.col, b.ref.col);
          const column = left === right && left === p.col && bottom === p.row - 1 && bottom - top >= 2;
          const row = top === bottom && top === p.row && right === p.col - 1 && right - left >= 2;
          if (column || row) {
            const range = formatArea({ top, left, bottom, right });
            return `Dans Excel, la formule de ${formatAddress({ row: r, col: c })} qui utilise ${range} pourrait s’étendre automatiquement à ${formatAddress(p)}. Le simulateur ne le fait pas : vérifie la plage de la formule.`;
          }
        }
      }
    }
    return null;
  }

  clearSelection(): StoreResult {
    if (!this.features.edit) return fail(DISABLED_MESSAGE);
    if (this.isLocked(this.area())) return fail(MSG.locked);
    const hidden = this.hiddenIssue(this.area(), false);
    if (hidden) return fail(hidden);
    const tableIssue = this.clearTableIssue(this.area());
    if (tableIssue) return fail(tableIssue);
    if (this.hasPivot(this.area())) return fail(MSG.pivotEdit);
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
    const hidden = this.hiddenIssue(area, mode === 'cut');
    if (hidden) return fail(hidden);
    if (mode === 'cut' && this.isLocked(area)) return fail(MSG.locked);
    if (this.hasDecoration(area)) return fail(MSG.decorated);
    if (this.hasConditional(area)) return fail(MSG.conditional);
    if (this.hasValidation(area)) return fail(MSG.validation);
    if (this.objectIssue(area)) return fail(this.objectIssue(area)!);
    // Excel adjusts the rules that read cells being moved; the simulator does not yet
    if (mode === 'cut' && this.conditionalRules().length) return fail(MSG.cutConditional);
    if (mode === 'cut' && this.validationEntries().length) return fail(MSG.cutValidation);
    if (mode === 'cut' && this.sheetObjectIssue()) return fail(this.sheetObjectIssue()!);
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
    if (c.mode === 'cut' && this.conditionalRules().length) return fail(MSG.cutConditional);
    if (c.mode === 'cut' && this.validationEntries().length) return fail(MSG.cutValidation);
    if (c.mode === 'cut' && this.sheetObjectIssue()) return fail(this.sheetObjectIssue()!);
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
    if (this.hiddenIssue(target)) return fail(this.hiddenIssue(target)!);
    if (this.isLocked(target)) return fail(MSG.locked);
    if (this.hasDecoration(target)) return fail(MSG.decorated);
    if (this.hasConditional(target)) return fail(MSG.conditional);
    if (this.hasValidation(target)) return fail(MSG.validation);
    if (this.touchesTable(target)) return fail(MSG.tableEdge);
    if (this.hasPivot(target)) return fail(MSG.pivotAction);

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
    if (this.hiddenIssue(target)) return fail(this.hiddenIssue(target)!);
    if (this.isLocked(target)) return fail(MSG.locked);
    if (this.hasDecoration(target)) return fail(MSG.decorated);
    if (this.hasValidation(target)) return fail(MSG.validation);
    if (this.touchesTable(target)) return fail(MSG.tableEdge);
    if (this.hasPivot(target)) return fail(MSG.pivotAction);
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
    if (this.hiddenIssue(target)) return fail(this.hiddenIssue(target)!);
    if (this.isLocked(target)) return fail(MSG.locked);
    if (this.hasDecoration(target)) return fail(MSG.decorated);
    if (this.hasConditional(target)) return fail(MSG.conditional);
    if (this.hasValidation(target)) return fail(MSG.validation);
    if (this.touchesTable(target)) return fail(MSG.tableEdge);
    if (this.hasPivot(target)) return fail(MSG.pivotAction);

    const vertical = dir === 'down' || dir === 'up';
    const backward = dir === 'up' || dir === 'left';
    // Excel shifts the column of a structured reference filled sideways (or with Ctrl)
    if ((!vertical || opts.ctrl) && this.hasStructured(s)) return fail(MSG.srefFill);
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
    const withSource =
      dir === 'down' ? { ...s, top: Math.max(0, s.top - 1) } : { ...s, left: Math.max(0, s.left - 1) };
    if (this.hiddenIssue(withSource, false)) return fail(this.hiddenIssue(withSource, false)!);
    if (this.hiddenIssue(s)) return fail(this.hiddenIssue(s)!);
    if (this.isLocked(s)) return fail(MSG.locked);
    if (this.hasDecoration(s)) return fail(MSG.decorated);
    if (this.hasConditional(s)) return fail(MSG.conditional);
    if (this.hasValidation(s)) return fail(MSG.validation);
    if (this.touchesTable(s)) return fail(MSG.tableEdge);
    if (this.hasPivot(s)) return fail(MSG.pivotAction);
    if (dir === 'right' && this.hasStructured(withSource)) return fail(MSG.srefFill);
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
    if (this.hasPivot(a)) return fail(MSG.pivotAutosum);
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
    const hidden = this.hiddenIssue(this.area(), false);
    if (hidden) return fail(hidden);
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
    if (this.hiddenIssue(area)) return fail(this.hiddenIssue(area)!);
    const top = opts.header ? area.top + 1 : area.top;
    // A locked or bold header row is not moved by the sort.
    if (this.isLocked({ ...area, top })) return fail(MSG.locked);
    if (this.hasDecoration({ ...area, top })) return fail(MSG.decorated);
    if (this.hasConditional({ ...area, top })) return fail(MSG.conditional);
    if (this.hasValidation({ ...area, top })) return fail(MSG.validation);
    if (this.objectIssue(area)) return fail(this.objectIssue(area)!);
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
    // Excel tables have their own filter buttons: not simulated
    if (this.objectIssue(area)) return fail(this.objectIssue(area)!);
    if (this.layout().hiddenRows.some((r) => r >= area.top && r <= area.bottom))
      return fail(MSG.filterHidden);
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
  // Defined names

  /** The first sheet of the exercise, where its targets and checks are. */
  get mainSheet(): string {
    for (const n of this.wb.sheetNames()) if (this.origins.get(n) === 0) return n;
    return this.wb.sheetNames()[0]!;
  }

  /** Name Box text: the name of the selection when it is exactly a defined name (Excel). */
  nameBoxText(): string {
    const a = this.area();
    for (const [n, d] of this.wb.exportNames())
      if (d.sheet.toLowerCase() === this.sheet.toLowerCase() && sameArea(d.area, a)) return n;
    return this.activeAddress();
  }

  /** Enter in the Name Box: goes to a reference or a name, or names the selection. */
  nameBoxEnter(text: string): StoreResult {
    const t = text.trim();
    const r = this.goTo(t);
    if (r.ok || !this.features.names) return r;
    // A reference that goTo refused (outside the grid, unknown sheet) keeps goTo's message
    const looksLikeRef =
      t.includes('!') ||
      !!parseArea(t.replace(/\$/g, '')) ||
      /^\$?(\d+):\$?(\d+)$/.test(t) ||
      /^\$?([A-Za-z]{1,3}):\$?([A-Za-z]{1,3})$/.test(t);
    if (looksLikeRef) return r;
    if (nameError(t)) return fail(MSG.nameInvalid);
    return this.defineName(t, `${quoteSheet(this.sheet)}!${absArea(this.area())}`);
  }

  /** Defined names: name, reference (=Feuil1!$B$1), sheet and area. */
  definedNames(): { name: string; refersTo: string; sheet: string; area: Area }[] {
    return this.wb
      .exportNames()
      .map(([name, d]) => ({
        name,
        sheet: d.sheet,
        area: d.area,
        refersTo: `=${quoteSheet(d.sheet)}!${absArea(d.area)}`,
      }))
      .sort((x, y) => x.name.localeCompare(y.name, 'fr'));
  }

  /**
   * Defines a workbook-level name (Name Box or Name Manager). `refersTo` is a cell or a range,
   * with or without the sheet: =Feuil1!$B$1, $B$2:$B$9. Like sheet operations, it is not
   * undoable and clears the undo history (docs/FONCTIONS.md §8, n° 57).
   */
  defineName(name: string, refersTo: string): StoreResult {
    if (!this.features.names) return fail(DISABLED_MESSAGE);
    if (nameError(name)) return fail(NAME_RULES);
    if (this.wb.getName(name) || this.wb.getTable(name)) return fail(MSG.nameTaken);
    const target = parseRefersTo(refersTo, this.sheet);
    if (!target || !target.absolute) return fail(MSG.refersTo);
    const sheet = this.wb.sheetNames().find((n) => n.toLowerCase() === target.sheet.toLowerCase());
    if (!sheet) return fail(MSG.unknownSheet);
    if (target.area.bottom >= this.rows || target.area.right >= this.cols) return fail(MSG.outsideGrid);
    this.wb.defineName(name, sheet, formatArea(target.area));
    this.afterNameChange();
    return ok;
  }

  deleteName(name: string): StoreResult {
    if (!this.features.names) return fail(DISABLED_MESSAGE);
    if (!this.wb.getName(name)) return fail(MSG.unknownName);
    this.wb.deleteName(name);
    this.afterNameChange();
    return ok;
  }

  private afterNameChange(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.clipboard = null;
    this.recordAction('name');
    this.bump();
  }

  // -------------------------------------------------------------------------------------------
  // Conditional formatting (docs/FONCTIONS.md §7.10)

  /** Rules of the sheet shown, highest priority first. */
  conditionalRules(sheet: string = this.sheet): CfRule[] {
    return this.layout(sheet).rules ?? [];
  }

  private setRules(rules: CfRule[]): void {
    this.layouts.set(this.sheet, { ...this.layout(), rules });
  }

  /**
   * New rule on the selection; like Excel, it takes the highest priority. Values are typed in
   * the student's conventions, or canonical (English, 9.5) with `canonical` (module solutions).
   */
  addConditionalRule(
    input: { kind: CfKind; values: string[]; style: CfStyleId },
    opts: { canonical?: boolean } = {},
  ): StoreResult {
    if (this.sheetObjectIssue()) return fail(this.sheetObjectIssue()!);
    if (!this.features.conditional) return fail(DISABLED_MESSAGE);
    const lang = opts.canonical ? 'en' : this.language;
    const r = buildRule(input, this.area(), this.selection.active, lang, this.wb.today);
    if (!r.ok) return fail(r.message);
    if (this.namesTable([...r.rule.operands, r.rule.condition])) return fail(MSG.ruleTable);
    return this.mutate('conditional', () => {
      this.setRules([r.rule, ...this.conditionalRules()]);
      return ok;
    });
  }

  deleteConditionalRule(index: number): StoreResult {
    if (!this.features.conditional) return fail(DISABLED_MESSAGE);
    const rules = this.conditionalRules();
    if (!rules[index]) return fail(MSG.unknownRule);
    return this.mutate('conditional', () => {
      this.setRules(rules.filter((_, i) => i !== index));
      return ok;
    });
  }

  /** Moves a rule up (-1, higher priority) or down (+1). */
  moveConditionalRule(index: number, delta: -1 | 1): StoreResult {
    if (!this.features.conditional) return fail(DISABLED_MESSAGE);
    const rules = [...this.conditionalRules()];
    const to = index + delta;
    if (!rules[index] || to < 0 || to >= rules.length) return fail(MSG.unknownRule);
    [rules[index], rules[to]] = [rules[to]!, rules[index]!];
    return this.mutate('conditional', () => {
      this.setRules(rules);
      return ok;
    });
  }

  /** "Clear Rules from Entire Sheet". */
  clearConditionalRules(): StoreResult {
    if (!this.features.conditional) return fail(DISABLED_MESSAGE);
    if (!this.conditionalRules().length) return ok;
    return this.mutate('conditional', () => {
      this.setRules([]);
      return ok;
    });
  }

  /** Fill and font colour given to a cell by the conditional formatting rules. */
  conditionalStyle(pos: Pos, sheet: string = this.sheet): { fill?: string; color?: string } {
    const rules = this.conditionalRules(sheet);
    if (!rules.length) return {};
    // Computed once per workbook version and rule list (every cell is drawn on each render)
    const version = this.wb.getVersion();
    if (this.cfCache.version !== version || this.cfCache.rules !== rules || this.cfCache.sheet !== sheet)
      this.cfCache = { version, rules, sheet, styles: new Map() };
    const key = pos.row * 100000 + pos.col;
    let s = this.cfCache.styles.get(key);
    if (!s) {
      s = cellStyle(this.wb, sheet, rules, pos);
      this.cfCache.styles.set(key, s);
    }
    return s;
  }

  /** Rules as the manager lists them. */
  describeConditionalRules(): { rule: string; format: string; appliesTo: string }[] {
    return this.conditionalRules().map((r) => ({
      rule: describeRule(r, this.language),
      format: CF_STYLES[r.style].label,
      appliesTo: `=${absArea(r.area)}`,
    }));
  }

  // -------------------------------------------------------------------------------------------
  // Tables (docs/FONCTIONS.md §7.12)

  /** Tables of the sheet shown. */
  tablesOfSheet(sheet: string = this.sheet): TableDef[] {
    return this.wb.tables().filter((t) => t.sheet === sheet);
  }

  tableAtPos(pos: Pos = this.selection.active): TableDef | undefined {
    return this.wb.tableAt(this.sheet, pos.row, pos.col);
  }

  /** Column names of a table. */
  tableColumns(t: TableDef): string[] {
    return this.wb.tableColumns(t);
  }

  /** Tableau1, Tableau2… (Table1 with English functions): the first free number. */
  defaultTableName(): string {
    const base = this.language === 'fr' ? 'Tableau' : 'Table';
    for (let n = 1; ; n++) {
      const name = `${base}${n}`;
      if (!this.wb.getTable(name) && !this.wb.getName(name)) return name;
    }
  }

  /** « Où se trouvent les données de votre tableau ? »: the selection, or its current region. */
  /** Tableau/Plage proposed by « Tableau croisé dynamique… »: the table of the active cell, if any. */
  pivotDialogSource(): string {
    const t = this.wb.tableAt(this.sheet, this.selection.active.row, this.selection.active.col);
    return t ? t.name : this.tableDialogRange();
  }

  tableDialogRange(): string {
    const a = this.area();
    const single = a.top === a.bottom && a.left === a.right;
    return `=${absArea(single ? this.currentRegion(this.selection.active) : a)}`;
  }

  /** Why a header text cannot be used, or null. `others`: the other headers of the table. */
  private headerIssue(text: string, others: string[]): string | null {
    if (text.trim() === '') return MSG.headerEmpty;
    if (
      parseInput(text, this.language, this.wb.today).kind !== 'constant' ||
      typeof this.parsedText(text) !== 'string'
    )
      return MSG.headerText;
    if (!HEADER_CHARS.test(text) || text !== text.trim()) return MSG.headerChars;
    if (others.some((o) => o.toUpperCase() === text.toUpperCase())) return MSG.headerTaken;
    return null;
  }

  private parsedText(text: string): Scalar | undefined {
    const p = parseInput(text, this.language, this.wb.today);
    return p.kind === 'constant' ? p.value : undefined;
  }

  /**
   * Mettre sous forme de tableau. Only a range of values whose first row holds the headers (text,
   * different, without special characters) is taken in charge.
   */
  createTable(
    input: { range: string; headers: boolean; name?: string },
    /** Tables of a module's sheet: no feature needed, not undoable. */
    opts: { preset?: boolean } = {},
  ): StoreResult {
    if (!this.features.tables && !opts.preset) return fail(DISABLED_MESSAGE);
    const text = input.range.trim().replace(/^=/, '');
    if (text.includes('!')) return fail(MSG.tableRange);
    const area = parseArea(text.replace(/\$/g, ''));
    if (!area) return fail(MSG.tableRange);
    if (area.bottom >= this.rows || area.right >= this.cols) return fail(MSG.outsideGrid);
    if (!input.headers) return fail(MSG.tableHeaders);
    if (area.bottom === area.top) return fail(MSG.tableRows);
    if (this.hasTable(area)) return fail(MSG.tableOverlap);
    if (this.hasPivot(area)) return fail(MSG.tableOnPivot);
    if (this.conditionalRules().length || this.validationEntries().length) return fail(MSG.tableWithRules);
    if (this.filter) return fail(MSG.tableFilter);
    if (this.hiddenIssue(area)) return fail(this.hiddenIssue(area)!);
    for (const p of this.cellsOf(area, false)) {
      const d = this.wb.getCellAt(this.sheet, p.row, p.col);
      if (d?.input.kind === 'formula' || this.wb.spillGhostAnchor(this.sheet, p.row, p.col))
        return fail(MSG.tableFormulas);
    }
    const headers: string[] = [];
    for (let c = area.left; c <= area.right; c++) {
      const v = this.valueAt({ row: area.top, col: c });
      const issue = typeof v === 'string' ? this.headerIssue(v, headers) : MSG.headerText;
      if (issue) return fail(`${formatAddress({ row: area.top, col: c })} : ${issue}`);
      headers.push(v as string);
    }
    const name = input.name ?? this.defaultTableName();
    if (input.name !== undefined) {
      const issue = this.tableNameIssue(name);
      if (issue) return fail(issue);
    }
    const sheet = this.sheet;
    if (opts.preset) {
      this.wb.setTable({ name, sheet, area, calc: [] });
      return ok;
    }
    return this.mutate('table', () => {
      this.wb.setTable({ name, sheet, area, calc: [] });
      return ok;
    });
  }

  private tableNameIssue(name: string, current?: string): string | null {
    if (nameError(name)) return MSG.tableName;
    const other = this.wb.getTable(name);
    if ((other && other.name !== current) || this.wb.getName(name)) return MSG.nameTaken;
    return null;
  }

  /** « Nom du tableau » of the table of the active cell. */
  renameTable(next: string): StoreResult {
    if (!this.features.tables) return fail(DISABLED_MESSAGE);
    const t = this.tableAtPos();
    if (!t) return fail(MSG.noTable);
    const name = next.trim();
    if (name === t.name) return ok;
    const issue = this.tableNameIssue(name, t.name);
    if (issue) return fail(issue);
    return this.mutate('table', () => {
      this.wb.renameTable(t.name, name);
      return ok;
    });
  }

  /** Structured references of a typed formula must exist, as Excel refuses the formula otherwise. */
  private structuredIssue(raw: string, pos: Pos, home?: TableDef): string | null {
    const r = parseFormula(raw, this.language);
    if (!r.ok) return null;
    for (const k of r.tokens) {
      if (k.t !== 'sref') continue;
      const t = k.table !== undefined ? this.wb.getTable(k.table) : (home ?? this.tableAtPos(pos));
      if (!t) return k.table !== undefined ? MSG.srefTable : MSG.srefOutside;
      if (this.wb.tableColumnIndex(t, k.col) < 0) return MSG.srefColumn;
      if (k.row && t.sheet !== this.sheet) return MSG.srefOtherSheet;
    }
    return null;
  }

  /** Entry on a sheet with tables: headers, calculated columns, automatic expansion. */
  private commitInTables(raw: string, opts: { all?: boolean; action?: ActionName }): StoreResult {
    const active = this.selection.active;
    const isFormula = parseInput(raw, this.language, this.wb.today).kind === 'formula';
    if (opts.all && this.touchesTable(this.area())) return fail(MSG.tableAll);
    const t = this.tableAtPos(active);
    // Typed just below or just to the right of a table: the table grows (AutoCorrect, on by default)
    const growth = t || opts.all || raw === '' ? null : this.growthAt(active);
    // Excel never lets a table overlap a PivotTable: the entry that would make it grow is refused
    if (growth && this.pivotsOfSheet().some((p) => cfIntersects(p.area, growth.area)))
      return fail(MSG.tableGrowPivot);
    if (isFormula) {
      const issue = this.structuredIssue(raw, active, growth?.table);
      if (issue) return fail(issue);
    }
    if (t && active.row === t.area.top) return this.editHeader(t, raw, isFormula);
    if (t) {
      const ci = active.col - t.area.left;
      const calc = t.calc.some(([i]) => i === ci);
      if (calc && !isFormula) return fail(MSG.calcException);
      const r = this.commitCell(raw, opts);
      if (!r.ok || !isFormula) return r;
      if (calc || this.columnEmptyBut(t, active)) this.fillCalculated(t.name, ci, active);
      return r;
    }
    if (!growth) return this.commitCell(raw, opts);
    const { table: grow, axis } = growth;
    if (axis === 'row' && grow.calc.some(([i]) => i === active.col - grow.area.left))
      return fail(MSG.calcBelow);
    if (axis === 'col' && active.row === grow.area.top) {
      const issue = isFormula ? MSG.headerFormula : this.headerIssue(raw, this.wb.tableColumns(grow));
      if (issue) return fail(issue);
    }
    const r = this.commitCell(raw, opts);
    if (!r.ok) return r;
    this.expandTable(grow.name, axis);
    // A formula in a new column, or in a column with no other data, becomes a calculated column
    const grown = this.wb.getTable(grow.name)!;
    if (isFormula && active.row > grown.area.top && this.columnEmptyBut(grown, active))
      this.fillCalculated(grown.name, active.col - grown.area.left, active);
    return r;
  }

  /** The table that a cell just below or just to its right would join when something is typed there. */
  private growthAt(pos: Pos): { table: TableDef; axis: 'row' | 'col'; area: Area } | null {
    const below = this.tablesOfSheet().find(
      (x) => pos.row === x.area.bottom + 1 && pos.col >= x.area.left && pos.col <= x.area.right,
    );
    const right = this.tablesOfSheet().find(
      (x) => pos.col === x.area.right + 1 && pos.row >= x.area.top && pos.row <= x.area.bottom,
    );
    const table = below ?? right;
    if (!table) return null;
    const area = below
      ? { ...table.area, bottom: table.area.bottom + 1 }
      : { ...table.area, right: table.area.right + 1 };
    if (area.bottom >= this.rows || area.right >= this.cols) return null;
    const others = this.wb.tables().filter((x) => x.name !== table.name && x.sheet === this.sheet);
    if (others.some((x) => cfIntersects(x.area, area))) return null;
    return { table, axis: below ? 'row' : 'col', area };
  }

  /** The data cells of the column of `pos` are empty, `pos` aside. */
  private columnEmptyBut(t: TableDef, pos: Pos): boolean {
    for (let row = t.area.top + 1; row <= t.area.bottom; row++) {
      if (row === pos.row) continue;
      const d = this.wb.getCellAt(this.sheet, row, pos.col);
      if (d && d.input.kind !== 'empty') return false;
    }
    return true;
  }

  /**
   * A table touches the area, or the row just below it or the column just to its right: an entry
   * there would make the table grow (pastes and Ctrl+Entrée are not taken in charge there).
   */
  private touchesTable(area: Area): boolean {
    return this.tablesOfSheet().some((t) =>
      cfIntersects({ ...t.area, bottom: t.area.bottom + 1, right: t.area.right + 1 }, area),
    );
  }

  private editHeader(t: TableDef, raw: string, isFormula: boolean): StoreResult {
    const pos = this.selection.active;
    if (this.isLocked({ top: pos.row, left: pos.col, bottom: pos.row, right: pos.col }))
      return fail(MSG.locked);
    const index = pos.col - t.area.left;
    const headers = this.wb.tableColumns(t);
    if (raw === headers[index]) return ok;
    const issue = isFormula
      ? MSG.headerFormula
      : this.headerIssue(
          raw,
          headers.filter((_, i) => i !== index),
        );
    if (issue) return fail(issue);
    return this.mutate('edit', () => {
      this.wb.renameTableColumn(t.name, index, raw);
      return ok;
    });
  }

  /** Formulas that use a table by its name (a rule would not follow a rename of the table). */
  private namesTable(formulas: Token[][]): boolean {
    return formulas.some((f) => f.some((k) => k.t === 'name' && this.wb.getTable(k.v) !== undefined));
  }

  /** A formula of the area uses a structured reference. */
  private hasStructured(area: Area): boolean {
    return this.cellsOf(area, false).some((p) => {
      const d = this.wb.getCellAt(this.sheet, p.row, p.col);
      return d?.input.kind === 'formula' && d.input.tokens.some((t) => t.t === 'sref');
    });
  }

  /** Clearing a header or part of a calculated column is not taken in charge. */
  private clearTableIssue(area: Area): string | null {
    for (const t of this.tablesOfSheet()) {
      if (!cfIntersects(t.area, area)) continue;
      if (area.top <= t.area.top && area.bottom >= t.area.top) return MSG.headerEmpty;
      for (const [i] of t.calc) {
        const c = t.area.left + i;
        if (c >= area.left && c <= area.right) return MSG.calcException;
      }
    }
    return null;
  }

  /** Fills a calculated column from the formula of `from` (its own undo step, as in Excel). */
  private fillCalculated(table: string, index: number, from: Pos): void {
    this.mutate('table', () => {
      const t = this.wb.getTable(table)!;
      const src = this.wb.getCellAt(this.sheet, from.row, from.col)!;
      if (src.input.kind !== 'formula') return ok;
      for (let row = t.area.top + 1; row <= t.area.bottom; row++) {
        if (row === from.row) continue;
        const d = this.wb.getCellAt(this.sheet, row, from.col);
        this.wb.setCellAt(this.sheet, row, from.col, {
          ...shiftedData(src, row - from.row, 0),
          format: d?.format ?? src.format,
        });
      }
      const tokens = shiftTokens(src.input.tokens, t.area.top + 1 - from.row, 0);
      this.wb.setTable({ ...t, calc: [...t.calc.filter(([i]) => i !== index), [index, tokens]] });
      return ok;
    });
  }

  /** Automatic expansion by one row or column (its own undo step, as in Excel). */
  private expandTable(table: string, axis: 'row' | 'col'): void {
    this.mutate('table', () => {
      const t = this.wb.getTable(table)!;
      {
        if (axis === 'row') {
          const row = t.area.bottom + 1;
          for (let c = t.area.left; c <= t.area.right; c++) {
            const above = this.wb.getCellAt(this.sheet, row - 1, c);
            const cell = this.wb.getCellAt(this.sheet, row, c);
            const calc = t.calc.find(([i]) => i === c - t.area.left);
            const format = cell && cell.format !== 'general' ? cell.format : (above?.format ?? 'general');
            if (calc) {
              const tokens = shiftTokens(calc[1], row - (t.area.top + 1), 0);
              this.wb.setCellAt(this.sheet, row, c, {
                input: { kind: 'formula', tokens, ast: parseCanonicalTokens(tokens) },
                format,
              });
            } else if (cell || format !== 'general') {
              this.wb.setCellAt(this.sheet, row, c, { input: cell?.input ?? { kind: 'empty' }, format });
            }
          }
          this.wb.setTable({ ...t, area: { ...t.area, bottom: row } });
        } else {
          const col = t.area.right + 1;
          const header = this.valueAt({ row: t.area.top, col });
          if (typeof header !== 'string' || this.headerIssue(header, this.wb.tableColumns(t))) {
            const base = this.language === 'fr' ? 'Colonne' : 'Column';
            const used = this.wb.tableColumns(t).map((c) => c.toUpperCase());
            let n = 1;
            while (used.includes(`${base}${n}`.toUpperCase())) n++;
            this.wb.setCellAt(this.sheet, t.area.top, col, {
              input: { kind: 'constant', value: `${base}${n}` },
              format: 'general',
            });
          }
          this.wb.setTable({ ...t, area: { ...t.area, right: col } });
        }
      }
      return ok;
    });
  }

  /**
   * Text a click inserts while a formula is typed in `edit` (Excel « Utiliser les noms de
   * tableaux dans les formules »): [@Colonne] for a cell of the same row of a table,
   * Tableau1[Colonne] for all the data of a column; null for an ordinary reference.
   */
  pointText(edit: Pos, area: Area): string | null {
    const t = this.wb.tableAt(this.sheet, area.top, area.left);
    if (!t || area.left !== area.right || area.top <= t.area.top) return null;
    const col = this.wb.tableColumns(t)[area.left - t.area.left]!;
    const inside = this.wb.tableAt(this.sheet, edit.row, edit.col)?.name === t.name;
    const table = inside ? undefined : t.name;
    if (area.top === area.bottom && area.top === edit.row) return structuredText(table, col, true);
    if (area.top === t.area.top + 1 && area.bottom === t.area.bottom)
      return structuredText(table, col, false);
    return null;
  }

  // -------------------------------------------------------------------------------------------
  // PivotTables (docs/FONCTIONS.md §7.13)

  pivotAtPos(pos: Pos = this.selection.active): PivotDef | undefined {
    return this.wb.pivotAt(this.sheet, pos.row, pos.col);
  }

  pivotsOfSheet(sheet: string = this.sheet): PivotDef[] {
    return this.wb.pivots().filter((p) => p.sheet === sheet);
  }

  defaultPivotName(): string {
    const base = this.language === 'fr' ? 'Tableau croisé dynamique' : 'PivotTable';
    for (let n = 1; ; n++) {
      const name = `${base}${n}`;
      if (!this.wb.pivots().some((p) => p.name.toUpperCase() === name.toUpperCase())) return name;
    }
  }

  /**
   * Display of a PivotTable cell: header rows, grand total and outer items in bold, inner items
   * indented, the report filter above.
   */
  pivotCellRole(pos: Pos): 'header' | 'total' | 'outer' | 'inner' | 'filter' | null {
    const p = this.pivotAtPos(pos);
    if (!p) return null;
    const k = p.kinds[pos.row - p.area.top];
    return k === 'header' || k === 'total' || k === 'outer' || k === 'inner' || k === 'filter' ? k : null;
  }

  /** Pointing a PivotTable cell while typing a formula would write GETPIVOTDATA: not simulated. */
  pivotPointIssue(area: Area): string | null {
    // Excel writes a plain reference for a range or a label cell: only a single value cell
    // (grand totals included) gives GETPIVOTDATA
    if (area.top !== area.bottom || area.left !== area.right) return null;
    const p = this.pivotAtPos({ row: area.top, col: area.left });
    if (!p) return null;
    const k = p.kinds[area.top - p.area.top];
    const values = k === 'item' || k === 'outer' || k === 'inner' || k === 'total';
    return values && area.left > p.area.left ? MSG.pivotPoint : null;
  }

  /** A range of the active sheet, or the name of one of its tables (read again at each refresh). */
  private parsePivotSource(text: string): { area: Area; table?: string } | null {
    const t = text.trim().replace(/^=/, '');
    if (t.includes('!')) return null;
    const table = this.wb.getTable(t);
    if (table) return table.sheet === this.sheet ? { area: { ...table.area }, table: table.name } : null;
    const a = parseArea(t.replace(/\$/g, ''));
    return a && a.bottom < this.rows && a.right < this.cols ? { area: a } : null;
  }

  /** The source as it is now: a table may have grown, or be gone (null). */
  private currentSource(p: Pick<PivotDef, 'source'>): { sheet: string; area: Area; table?: string } | null {
    if (p.source.table === undefined) return p.source;
    const t = this.wb.getTable(p.source.table);
    return t ? { sheet: t.sheet, area: { ...t.area }, table: t.name } : null;
  }

  /** The cells of the PivotTable differ from what its source gives now (it needs Actualiser). */
  pivotStale(p: PivotDef): boolean {
    const src = this.currentSource(p);
    if (!src || !sameCache(this.readPivotSource(src), p.cache)) return true;
    const data = this.pivotData(p.cache, p.fields);
    if (typeof data === 'string') return true;
    // Labels are written in the language of the moment the PivotTable was built: both are accepted
    return (['fr', 'en'] as const).every((lang) => {
      const built = buildPivot(data, p.fields, lang);
      if (!built.ok) return true;
      const g = built.grid;
      if (g.length !== p.area.bottom - p.area.top + 1 || g[0]!.length !== p.area.right - p.area.left + 1)
        return true;
      return g.some((row, i) =>
        row.some((v, j) => {
          const got = this.wb.getValue(p.sheet, formatAddress({ row: p.area.top + i, col: p.area.left + j }));
          return isEmpty(v) ? !isEmpty(got) : got !== v;
        }),
      );
    });
  }

  /** Headers of the source of a PivotTable. */
  pivotFieldsOf(p: PivotDef): string[] {
    const out: string[] = [];
    for (let c = p.source.area.left; c <= p.source.area.right; c++) {
      const v = this.wb.getValue(p.source.sheet, formatAddress({ row: p.source.area.top, col: c }));
      if (typeof v === 'string' && v.trim()) out.push(v.trim());
    }
    return out;
  }

  /** Items of a field in the cache of a PivotTable, in ascending order (filter check boxes). */
  pivotItemsOf(p: PivotDef, field: string): (string | number)[] {
    const head = p.cache.data[0] ?? [];
    const i = head.findIndex(
      (h) => typeof h === 'string' && h.trim().toUpperCase() === field.trim().toUpperCase(),
    );
    if (i < 0) return [];
    const items: (string | number)[] = [];
    for (const r of p.cache.data.slice(1)) {
      const v = r[i];
      if ((typeof v === 'string' && v !== '') || typeof v === 'number')
        if (!items.some((x) => sameItem(x, v))) items.push(v);
    }
    const collator = new Intl.Collator('fr', { sensitivity: 'accent' });
    return items.sort((a, b) => compareSortValues(a, b, false, collator));
  }

  /** Headers of a source range, for the field lists of the dialog (empty when the range is invalid). */
  pivotSourceFields(source: string): string[] {
    const a = this.parsePivotSource(source)?.area;
    if (!a) return [];
    const out: string[] = [];
    for (let c = a.left; c <= a.right; c++) {
      const v = this.valueAt({ row: a.top, col: c });
      if (typeof v === 'string' && v.trim()) out.push(v.trim());
    }
    return out;
  }

  /** Reads the source of a PivotTable (Excel's pivot cache). */
  private readPivotSource(source: { sheet: string; area: Area }): PivotCache {
    const a = source.area;
    const data: Scalar[][] = [];
    const dates: boolean[] = [];
    for (let r = a.top; r <= a.bottom; r++) {
      const row: Scalar[] = [];
      for (let c = a.left; c <= a.right; c++) {
        row.push(this.wb.getValue(source.sheet, formatAddress({ row: r, col: c })));
        if (r > a.top) {
          const d = this.wb.getCellAt(source.sheet, r, c);
          if (d && isDateFormat(d.format)) dates[c - a.left] = true;
        }
      }
      data.push(row);
    }
    return { data, dates: Array.from({ length: a.right - a.left + 1 }, (_, i) => dates[i] === true) };
  }

  /** Values of the cache, or why they cannot be used with these fields. */
  private pivotData(cache: PivotCache, fields: PivotFields): Scalar[][] | string {
    // Excel groups dates placed in rows or columns (by months, quarters…): not simulated
    const head = cache.data[0] ?? [];
    for (const name of [...fields.rows, ...fields.cols, ...(fields.filter ? [fields.filter.field] : [])]) {
      const i = head.findIndex(
        (h) => typeof h === 'string' && h.trim().toUpperCase() === name.trim().toUpperCase(),
      );
      if (i >= 0 && cache.dates[i]) return MSG.pivotDate;
    }
    return cache.data;
  }

  /**
   * Builds the PivotTable `def` at `anchor` and writes its cells, `old` being the cells it used
   * before (they may be reused). Must run inside `mutate`, or for a preset.
   */
  private placePivot(def: Omit<PivotDef, 'area' | 'kinds'>, anchor: Pos, before?: PivotDef): StoreResult {
    const old = before?.area;
    const data = this.pivotData(def.cache, def.fields);
    if (typeof data === 'string') return fail(data);
    const built = buildPivot(data, def.fields, this.language);
    if (!built.ok) return fail(built.message);
    const { grid, formats } = built;
    const area = {
      top: anchor.row,
      left: anchor.col,
      bottom: anchor.row + grid.length - 1,
      right: anchor.col + grid[0]!.length - 1,
    };
    if (area.bottom >= this.rows || area.right >= this.cols) return fail(MSG.pivotRoom);
    if (def.source.sheet === this.sheet && cfIntersects(def.source.area, area)) return fail(MSG.pivotRoom);
    const others = this.pivotsOfSheet().filter((p) => p.name.toUpperCase() !== def.name.toUpperCase());
    if (others.some((p) => cfIntersects(p.area, area)) || this.hasTable(area)) return fail(MSG.pivotRoom);
    if (this.isLocked(area)) return fail(MSG.locked);
    if (this.hasDecoration(area)) return fail(MSG.decorated);
    if (this.hasConditional(area)) return fail(MSG.conditional);
    if (this.hasValidation(area)) return fail(MSG.validation);
    const hidden = this.hiddenIssue(area, false);
    if (hidden) return fail(hidden);
    for (const p of this.cellsOf(area, false)) {
      if (old && p.row >= old.top && p.row <= old.bottom && p.col >= old.left && p.col <= old.right) continue;
      const d = this.wb.getCellAt(this.sheet, p.row, p.col);
      if ((d && d.input.kind !== 'empty') || this.wb.spillGhostAnchor(this.sheet, p.row, p.col))
        return fail(MSG.pivotRoom);
    }
    // Number formats written by the PivotTable before: a format the student chose is kept (Excel
    // keeps cell formatting on refresh), unless the PivotTable now writes another one (% du total)
    const wrote = new Map<string, string>();
    if (before) {
      const prev = buildPivot(before.cache.data, before.fields, this.language);
      if (prev.ok)
        prev.grid.forEach((row, i) =>
          row.forEach((_, j) =>
            wrote.set(`${before.area.top + i}:${before.area.left + j}`, prev.formats[i]?.[j] ?? 'general'),
          ),
        );
    }
    const inArea = (r: number, c: number) =>
      r >= area.top && r <= area.bottom && c >= area.left && c <= area.right;
    if (old) {
      for (const p of this.cellsOf(old, false)) {
        const d = this.wb.getCellAt(this.sheet, p.row, p.col);
        if (!d) continue;
        // A cell the PivotTable leaves gets back General only if it was the PivotTable's percent
        const format =
          !inArea(p.row, p.col) && d.format === 'percent2' && wrote.get(`${p.row}:${p.col}`) === 'percent2'
            ? 'general'
            : d.format;
        this.wb.setCellAt(this.sheet, p.row, p.col, { input: { kind: 'empty' }, format });
      }
    }
    grid.forEach((row, i) =>
      row.forEach((v, j) => {
        const r = area.top + i;
        const c = area.left + j;
        const desired = formats[i]?.[j] ?? 'general';
        const d = this.wb.getCellAt(this.sheet, r, c);
        const prev = wrote.get(`${r}:${c}`);
        const format = prev !== undefined && prev === desired ? (d?.format ?? desired) : desired;
        if (isEmpty(v)) {
          if (format !== (d?.format ?? 'general'))
            this.wb.setCellAt(this.sheet, r, c, { input: { kind: 'empty' }, format });
          return;
        }
        this.wb.setCellAt(this.sheet, r, c, { input: { kind: 'constant', value: v }, format });
      }),
    );
    this.wb.setPivot({ ...def, sheet: this.sheet, area, kinds: built.kinds });
    return ok;
  }

  /**
   * Insertion > Tableau croisé dynamique, on the active sheet: `source` with its headers, the
   * PivotTable starting at `dest` (an existing sheet; « Nouvelle feuille de calcul » is not offered).
   */
  createPivot(
    input: { source: string; dest: string; fields: PivotFieldsInput; name?: string },
    opts: { preset?: boolean } = {},
  ): StoreResult {
    if (!this.features.pivot && !opts.preset) return fail(DISABLED_MESSAGE);
    const src = this.parsePivotSource(input.source);
    if (!src || src.area.top === src.area.bottom) return fail(MSG.pivotSource);
    const d = parseArea(input.dest.trim().replace(/^=/, '').replace(/\$/g, ''));
    if (input.dest.includes('!') || !d || d.top !== d.bottom || d.left !== d.right)
      return fail(MSG.pivotDest);
    if (this.filter) return fail(MSG.pivotFilter);
    if (src.table === undefined && this.hasTable(src.area)) return fail(MSG.pivotTableSource);
    const name = input.name?.trim() || this.defaultPivotName();
    if (this.wb.pivots().some((p) => p.name.toUpperCase() === name.toUpperCase())) return fail(MSG.pivotName);
    const def = {
      name,
      sheet: this.sheet,
      source: { sheet: this.sheet, ...src },
      fields: normalizePivotFields(input.fields),
      cache: this.readPivotSource({ sheet: this.sheet, area: src.area }),
    };
    const anchor = { row: d.top, col: d.left };
    if (opts.preset) {
      let r: StoreResult = ok;
      this.wb.batch(() => (r = this.placePivot(def, anchor)));
      return r;
    }
    return this.mutate('pivot', () => this.placePivot(def, anchor));
  }

  /** Changes the fields of the PivotTable of the active cell (« Champs de tableau croisé dynamique »). */
  changePivot(fields: PivotFieldsInput): StoreResult {
    if (!this.features.pivot) return fail(DISABLED_MESSAGE);
    const p = this.pivotAtPos();
    if (!p) return fail(MSG.noPivot);
    return this.mutate('pivot', () =>
      this.placePivot(
        { ...p, fields: normalizePivotFields(fields) },
        { row: p.area.top, col: p.area.left },
        p,
      ),
    );
  }

  /** Actualiser: reads the source again. Like Excel, nothing changes until the student refreshes. */
  refreshPivot(): StoreResult {
    if (!this.features.pivot) return fail(DISABLED_MESSAGE);
    const p = this.pivotAtPos();
    if (!p) return fail(MSG.noPivot);
    // A table source is read with its current size; a table that is gone leaves nothing to read
    const src = this.currentSource(p);
    if (!src) return fail(MSG.pivotSourceGone);
    return this.mutate('pivot', () =>
      this.placePivot(
        // Items unchecked or kept by the filter that are no longer in the source are forgotten
        (() => {
          const cache = this.readPivotSource(src);
          return { ...p, source: src, cache, fields: prunePivotItems(p.fields, cache.data) };
        })(),
        { row: p.area.top, col: p.area.left },
        p,
      ),
    );
  }

  // -------------------------------------------------------------------------------------------
  // Data validation (docs/FONCTIONS.md §7.11)

  validationEntries(sheet: string = this.sheet): ValidationEntry[] {
    return this.layout(sheet).validation ?? [];
  }

  /** Rule of a cell, or undefined. */
  validationAt(pos: Pos, sheet: string = this.sheet): DvRule | undefined {
    const entries = this.validationEntries(sheet);
    for (let i = entries.length - 1; i >= 0; i--) {
      const a = entries[i]!.area;
      if (pos.row >= a.top && pos.row <= a.bottom && pos.col >= a.left && pos.col <= a.right)
        return entries[i]!.rule ?? undefined;
    }
    return undefined;
  }

  hasValidation(area: Area): boolean {
    if (!this.validationEntries().length) return false;
    // Rows hidden by a filter count too: their rules would move with the cells
    return this.cellsOf(area, false).some((p) => this.validationAt(p) !== undefined);
  }

  private setValidationEntry(area: Area, rule: DvRule | null): void {
    const inside = (a: Area) =>
      a.top >= area.top && a.bottom <= area.bottom && a.left >= area.left && a.right <= area.right;
    const next = [...this.validationEntries().filter((e) => !inside(e.area)), { area, rule }];
    // An entry that only says "none" is kept only while an earlier entry is left for it to hide
    const useful = next.filter(
      (e, i) => e.rule !== null || next.slice(0, i).some((x) => cfIntersects(x.area, e.area)),
    );
    this.layouts.set(this.sheet, { ...this.layout(), validation: useful });
  }

  /**
   * Data validation on the selection (Données > Validation des données). Values are typed in the
   * student's conventions, or canonical with `canonical` (module solutions).
   */
  setValidation(input: DvInput, opts: { canonical?: boolean } = {}): StoreResult {
    if (!this.features.validation) return fail(DISABLED_MESSAGE);
    if (this.sheetObjectIssue()) return fail(this.sheetObjectIssue()!);
    const lang = opts.canonical ? 'en' : this.language;
    const r = buildValidation(input, this.selection.active, lang, this.wb.today);
    if (!r.ok) return fail(r.message);
    const list = r.rule.list && 'tokens' in r.rule.list ? [r.rule.list.tokens] : [];
    if (this.namesTable([...r.rule.operands, ...list])) return fail(MSG.ruleTable);
    const area = this.area();
    return this.mutate('validation', () => {
      this.setValidationEntry(area, r.rule);
      return ok;
    });
  }

  /** « Effacer tout » in the dialog: the selection has no validation any more. */
  clearValidation(): StoreResult {
    if (!this.features.validation) return fail(DISABLED_MESSAGE);
    const area = this.area();
    return this.mutate('validation', () => {
      this.setValidationEntry(area, null);
      return ok;
    });
  }

  /** Whether the selected cells share one rule, some have none, or rules differ. */
  validationMix(): 'none' | 'same' | 'partial' | 'mixed' {
    const keys = new Set(
      this.cellsOf(this.area(), false).map((p) => {
        const r = this.validationAt(p);
        return r ? JSON.stringify(r) : '';
      }),
    );
    const rules = [...keys].filter((k) => k !== '').length;
    if (rules === 0) return 'none';
    if (rules > 1) return 'mixed';
    return keys.has('') ? 'partial' : 'same';
  }

  /** The dialog's fields for the active cell's rule (none when the selection mixes rules). */
  validationFields(): (DvInput & { values: string[]; source: string }) | undefined {
    if (this.validationMix() === 'mixed') return undefined;
    const rule =
      this.validationAt(this.selection.active) ??
      this.cellsOf(this.area(), false)
        .map((p) => this.validationAt(p))
        .find((r) => r);
    if (!rule) return undefined;
    return {
      kind: rule.kind,
      operator: rule.operator,
      dropdown: rule.dropdown,
      ...ruleFields(rule, this.language),
      ...(rule.input ? { input: rule.input } : {}),
      ...(rule.error ? { error: rule.error } : {}),
    };
  }

  /** Message shown when the cell is selected (« Message de saisie »). */
  inputMessage(pos: Pos = this.selection.active): DvMessage | undefined {
    return this.validationAt(pos)?.input;
  }

  /** Items of the in-cell dropdown of a list rule, as displayed. */
  listChoices(pos: Pos = this.selection.active): string[] | undefined {
    const rule = this.validationAt(pos);
    if (!rule || rule.kind !== 'list' || !rule.dropdown) return undefined;
    // A range source lists its cells as displayed, blank ones included, as Excel does
    const cells = listSourceCells(rule, pos);
    if (cells) return cells.map((p) => this.cellInfo(p).display);
    return listItems(this.wb, this.sheet, rule, pos).map((v) =>
      typeof v === 'string' ? v : formatValue(v, 'general', this.language),
    );
  }

  /** Why the values now in `area` break their validation, or null (checked after an entry). */
  private validationIssue(area: Area): string | null {
    if (!this.validationEntries().length) return null;
    for (const p of this.cellsOf(area)) {
      const rule = this.validationAt(p);
      if (!rule) continue;
      if (accepts(this.wb, this.sheet, rule, p, this.valueAt(p), this.language)) continue;
      const text = rule.error?.text.trim() || DV_DEFAULT_ERROR;
      const title = rule.error?.title.trim();
      return title ? `${title} : ${text}` : text;
    }
    return null;
  }

  // -------------------------------------------------------------------------------------------
  // Rows and columns: insert, delete, hide, width

  private layout(sheet: string = this.sheet): SheetLayout {
    return this.layouts.get(sheet) ?? emptyLayout();
  }

  /** Shown on screen: neither hidden by hand nor by a filter. */
  isRowVisible(row: number): boolean {
    return !this.isRowHidden(row) && !this.layout().hiddenRows.includes(row);
  }

  isColHidden(col: number): boolean {
    return this.layout().hiddenCols.includes(col);
  }

  /** Rows hidden by hand (not by a filter), 0-based and sorted. */
  hiddenRows(sheet: string = this.sheet): number[] {
    return [...this.layout(sheet).hiddenRows].sort((a, b) => a - b);
  }

  hiddenCols(sheet: string = this.sheet): number[] {
    return [...this.layout(sheet).hiddenCols].sort((a, b) => a - b);
  }

  columnWidth(col: number, sheet: string = this.sheet): number {
    return new Map(this.layout(sheet).widths).get(col) ?? DEFAULT_COLUMN_WIDTH;
  }

  /** Position at creation of a sheet of the exercise; undefined for a sheet the student added. */
  originOf(sheet: string): number | undefined {
    return this.origins.get(sheet);
  }

  /** Name each sheet had when the store was created, in that order. */
  originalSheetNames(): string[] {
    return [...this.originalNames];
  }

  /** Current name of the sheet created as `original` (renamed since, perhaps), or undefined. */
  currentSheetName(original: string): string | undefined {
    const i = this.originalNames.findIndex((n) => n.toLowerCase() === original.toLowerCase());
    if (i < 0) return undefined;
    for (const [n, o] of this.origins) if (o === i) return n;
    return undefined;
  }

  /** Layout of every sheet, for drafts. */
  exportLayouts(): {
    layouts: [string, SheetLayout][];
    locked: Area[];
    decorations: [string, CellDecoration][];
  } {
    return { layouts: [...this.layouts], locked: this.locked, decorations: [...this.decorations] };
  }

  importLayouts(l: ReturnType<WorkbookStore['exportLayouts']>): void {
    this.layouts = new Map(l.layouts);
    this.locked = l.locked;
    this.decorations = new Map(l.decorations);
    this.bump();
  }

  /** Accueil > Insérer > Insérer des lignes dans la feuille: as many rows as selected, above. */
  insertRows(): StoreResult {
    return this.structure('insert', 'row');
  }

  insertCols(): StoreResult {
    return this.structure('insert', 'col');
  }

  deleteRows(): StoreResult {
    return this.structure('delete', 'row');
  }

  deleteCols(): StoreResult {
    return this.structure('delete', 'col');
  }

  private structure(kind: 'insert' | 'delete', axis: 'row' | 'col'): StoreResult {
    if (!this.features.insertDelete || !this.features.edit) return fail(DISABLED_MESSAGE);
    if (this.filters.has(this.sheet)) return fail(MSG.structFilter);
    if (this.conditionalRules().length) return fail(MSG.structConditional);
    if (this.validationEntries().length) return fail(MSG.structValidation);
    if (this.sheetObjectIssue()) return fail(this.sheetObjectIssue()!);
    const a = this.area();
    const row = axis === 'row';
    const op: StructureOp = {
      kind,
      axis,
      at: row ? a.top : a.left,
      count: row ? a.bottom - a.top + 1 : a.right - a.left + 1,
    };
    const size = row ? this.rows : this.cols;
    const other = row ? this.cols : this.rows;
    if (kind === 'insert') {
      // Filled cells must stay inside the grid of the exercise
      for (let i = Math.max(op.at, size - op.count); i < size; i++) {
        for (let j = 0; j < other; j++) {
          const d = row ? this.wb.getCellAt(this.sheet, i, j) : this.wb.getCellAt(this.sheet, j, i);
          if (d && d.input.kind !== 'empty') return fail(MSG.structGrid);
        }
      }
    } else {
      const band: Area = row
        ? { top: op.at, bottom: op.at + op.count - 1, left: 0, right: Number.MAX_SAFE_INTEGER }
        : { left: op.at, right: op.at + op.count - 1, top: 0, bottom: Number.MAX_SAFE_INTEGER };
      if (this.isLocked(band)) return fail(MSG.structLocked);
    }
    return this.mutate('insertDelete', () => {
      const r = this.wb.changeStructure(this.sheet, op);
      if (!r.ok) return fail(r.message);
      this.layouts.set(this.sheet, shiftLayout(this.layout(), op));
      if (this.sheet === this.lockedSheet) {
        this.locked = shiftLocked(this.locked, op);
        this.decorations = shiftDecorations(this.decorations, op);
      }
      return ok;
    });
  }

  private fullColumns(a: Area): boolean {
    return a.top === 0 && a.bottom === this.rows - 1;
  }

  /** Accueil > Format > Masquer et afficher: hides the rows of the selection. */
  hideRows(): StoreResult {
    return this.setHidden('row', true);
  }

  unhideRows(): StoreResult {
    return this.setHidden('row', false);
  }

  hideCols(): StoreResult {
    return this.setHidden('col', true);
  }

  unhideCols(): StoreResult {
    return this.setHidden('col', false);
  }

  private setHidden(axis: 'row' | 'col', hide: boolean): StoreResult {
    if (!this.features.insertDelete) return fail(DISABLED_MESSAGE);
    const a = this.area();
    const f = this.filters.get(this.sheet);
    if (axis === 'row' && f && a.top <= f.area.bottom && a.bottom >= f.area.top)
      return fail(MSG.hideFiltered);
    const [lo, hi, size] = axis === 'row' ? [a.top, a.bottom, this.rows] : [a.left, a.right, this.cols];
    const l = this.layout();
    const cur = new Set(axis === 'row' ? l.hiddenRows : l.hiddenCols);
    let changed = false;
    for (let i = lo; i <= hi; i++) {
      if (cur.has(i) !== hide) changed = true;
      if (hide) cur.add(i);
      else cur.delete(i);
    }
    // Nothing to show or hide: nothing happens, as in Excel (no undo step)
    if (!changed) return ok;
    if (hide && cur.size >= size) return fail(MSG.hideAll);
    const next = [...cur].sort((x, y) => x - y);
    return this.mutate('hide', () => {
      this.layouts.set(this.sheet, axis === 'row' ? { ...l, hiddenRows: next } : { ...l, hiddenCols: next });
      return ok;
    });
  }

  /**
   * Width of a column dragged by its header border. When the column is part of a selection of
   * whole columns, every selected column takes the width (Excel). A width of 0 hides the column.
   */
  setColumnWidth(col: number, px: number): StoreResult {
    const a = this.area();
    return this.fullColumns(a) && col >= a.left && col <= a.right
      ? this.setColumnWidths(a.left, a.right, px)
      : this.setColumnWidths(col, col, px);
  }

  /** Accueil > Format > Largeur de colonne: every column from `first` to `last`. */
  setColumnWidths(first: number, last: number, px: number): StoreResult {
    if (!this.features.insertDelete) return fail(DISABLED_MESSAGE);
    const cols = Array.from({ length: last - first + 1 }, (_, i) => first + i);
    const width = Math.max(0, Math.min(1000, Math.round(px)));
    const l = this.layout();
    return this.mutate(width === 0 ? 'hide' : 'columnWidth', () => {
      if (width === 0) {
        const hidden = new Set([...l.hiddenCols, ...cols]);
        if (hidden.size >= this.cols) return fail(MSG.hideAll);
        this.layouts.set(this.sheet, { ...l, hiddenCols: [...hidden].sort((x, y) => x - y) });
      } else {
        const widths = new Map(l.widths);
        for (const c of cols) {
          if (width === DEFAULT_COLUMN_WIDTH) widths.delete(c);
          else widths.set(c, width);
        }
        this.layouts.set(this.sheet, {
          ...l,
          widths: [...widths],
          hiddenCols: l.hiddenCols.filter((c) => !cols.includes(c)),
        });
      }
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

  /** Excel's rules for a sheet name; null when `name` is valid for the sheet `current`. */
  sheetNameError(name: string, current?: string): string | null {
    if (name === '') return MSG.sheetEmpty;
    if (name.length > 31) return MSG.sheetLong;
    if (/[:\\/?*[\]]/.test(name)) return MSG.sheetChars;
    if (name.startsWith("'") || name.endsWith("'")) return MSG.sheetQuote;
    if (name.toLowerCase() === 'historique') return MSG.sheetReserved;
    const lower = name.toLowerCase();
    if (this.wb.sheetNames().some((n) => n !== current && n.toLowerCase() === lower)) return MSG.sheetTaken;
    return null;
  }

  /** Renames a sheet (double-click on its tab). Formulas that name it follow. */
  renameSheet(old: string, next: string): StoreResult {
    if (!this.features.sheets) return fail(DISABLED_MESSAGE);
    if (!this.wb.hasSheet(old)) return fail(MSG.unknownSheet);
    const error = this.sheetNameError(next, old);
    if (error) return fail(error);
    if (next === old) return ok;
    this.wb.renameSheet(old, next);
    this.followRename(old, next);
    this.afterSheetChange();
    return ok;
  }

  /** Moves a sheet so that it ends at position `index` among the tabs. */
  moveSheet(name: string, index: number): StoreResult {
    if (!this.features.sheets) return fail(DISABLED_MESSAGE);
    if (!this.wb.hasSheet(name)) return fail(MSG.unknownSheet);
    if (this.wb.sheetNames().indexOf(name) === index) return ok;
    this.wb.moveSheet(name, index);
    this.afterSheetChange();
    return ok;
  }

  /** Sheet operations are not undoable and clear the undo history (docs/FONCTIONS.md §8, n° 52). */
  private afterSheetChange(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.clipboard = null;
    this.recordAction('sheet');
    this.bump();
  }

  /** Follows a sheet renamed directly in the workbook (draft restore): no history, no action. */
  followRename(old: string, next: string): void {
    const move = <T>(m: Map<string, T>) => {
      const v = m.get(old);
      if (v === undefined) return;
      m.delete(old);
      m.set(next, v);
    };
    move(this.filters);
    move(this.layouts);
    move(this.selections);
    move(this.origins);
    if (this.lockedSheet === old) this.lockedSheet = next;
    if (this.sheet === old) this.sheet = next;
    this.bump();
  }

  setSheet(name: string): void {
    if (!this.wb.hasSheet(name) || name === this.sheet) return;
    this.selections.set(this.sheet, this.selection);
    this.sheet = name;
    const p = { row: 0, col: 0 };
    this.setSelection(this.selections.get(name) ?? { anchor: p, focus: p, active: p });
  }
}

function shiftLayout(l: SheetLayout, op: StructureOp): SheetLayout {
  const move = (list: number[]) =>
    list.map((i) => adjustCoord(i, op)).filter((i): i is number => i !== null && Number.isFinite(i));
  if (op.axis === 'row') return { ...l, hiddenRows: move(l.hiddenRows) };
  const widths = new Map<number, number>();
  for (const [c, w] of l.widths) {
    const n = adjustCoord(c, op);
    if (n !== null && Number.isFinite(n)) widths.set(n, w);
  }
  // An inserted column takes the width of the column on its left
  const left = op.kind === 'insert' ? new Map(l.widths).get(op.at > 0 ? op.at - 1 : op.at) : undefined;
  if (left !== undefined) for (let i = 0; i < op.count; i++) widths.set(op.at + i, left);
  return { ...l, hiddenCols: move(l.hiddenCols), widths: [...widths] };
}

/** Protected areas follow their cells: rows inserted inside one are not protected. */
function shiftLocked(locked: Area[], op: StructureOp): Area[] {
  const out: Area[] = [];
  for (const a of locked) {
    const [lo, hi] = op.axis === 'row' ? [a.top, a.bottom] : [a.left, a.right];
    if (op.kind === 'insert' && lo < op.at && op.at <= hi) {
      const before = op.axis === 'row' ? { ...a, bottom: op.at - 1 } : { ...a, right: op.at - 1 };
      const after =
        op.axis === 'row'
          ? { ...a, top: op.at + op.count, bottom: a.bottom + op.count }
          : { ...a, left: op.at + op.count, right: a.right + op.count };
      out.push(before, after);
      continue;
    }
    const n = adjustArea(a, op);
    if (n) out.push(n);
  }
  return out;
}

/** Bold and notes follow their cells; inserted cells take the bold of the cell above (left). */
function shiftDecorations(decos: Map<string, CellDecoration>, op: StructureOp): Map<string, CellDecoration> {
  const out = new Map<string, CellDecoration>();
  for (const [k, d] of decos) {
    const [r, c] = k.split(',').map(Number) as [number, number];
    const n = adjustCoord(op.axis === 'row' ? r : c, op);
    if (n === null || !Number.isFinite(n)) continue;
    out.set(op.axis === 'row' ? `${n},${c}` : `${r},${n}`, d);
  }
  if (op.kind === 'insert') {
    const from = op.at > 0 ? op.at - 1 : op.at;
    for (const [k, d] of decos) {
      const [r, c] = k.split(',').map(Number) as [number, number];
      if ((op.axis === 'row' ? r : c) !== from || !d.bold) continue;
      for (let i = 0; i < op.count; i++)
        out.set(op.axis === 'row' ? `${op.at + i},${c}` : `${r},${op.at + i}`, { bold: true });
    }
  }
  return out;
}

/** $B$1 or $B$2:$C$9. */
function absArea(a: Area): string {
  const cell = (row: number, col: number) =>
    formatAddress({ row, col }).replace(/^([A-Z]+)(\d+)$/, '$$$1$$$2');
  const tl = cell(a.top, a.left);
  return a.top === a.bottom && a.left === a.right ? tl : `${tl}:${cell(a.bottom, a.right)}`;
}

/** "=Feuil1!$B$1", "'Ventes 2026'!B2:B9" or "$B$1" (on `current`). */
function parseRefersTo(
  text: string,
  current: string,
): { sheet: string; area: Area; absolute: boolean } | null {
  const t = text.trim().replace(/^=/, '');
  const bang = t.lastIndexOf('!');
  const sheet =
    bang < 0
      ? current
      : t
          .slice(0, bang)
          .replace(/^'(.*)'$/, '$1')
          .replace(/''/g, "'");
  const ref = t.slice(bang + 1);
  const area = parseArea(ref.replace(/\$/g, ''));
  const absolute = /^\$[A-Za-z]{1,3}\$\d+(:\$[A-Za-z]{1,3}\$\d+)?$/.test(ref);
  return area ? { sheet, area, absolute } : null;
}
