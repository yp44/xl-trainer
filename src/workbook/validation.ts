/**
 * Data validation (docs/FONCTIONS.md §7.11): whole numbers, decimals, dates and lists. Bounds
 * are formulas written, as in Excel's dialog, for the active cell (the anchor); a constant is
 * stored as `=10`. Only the "Stop" error style exists: an invalid entry is refused.
 */
import type { Area } from '../engine/address';
import { lookupEquals, textEquals } from '../engine/compare';
import { parseCanonicalTokens, parseFormula, printFormula } from '../engine/formula';
import { CONVENTIONS, type Locale } from '../engine/locale/locale';
import { parseNumericText } from '../engine/textNumber';
import type { Token } from '../engine/tokens';
import { isEmpty, type Scalar } from '../engine/values';
import { shiftTokens } from './refAdjust';
import type { Workbook } from './workbook';

export type DvKind = 'whole' | 'decimal' | 'date' | 'list';
export type DvOperator =
  | 'between'
  | 'notBetween'
  | 'equal'
  | 'notEqual'
  | 'greaterThan'
  | 'lessThan'
  | 'greaterOrEqual'
  | 'lessOrEqual';

export const DV_KINDS: { kind: DvKind; label: string }[] = [
  { kind: 'whole', label: 'Nombre entier' },
  { kind: 'decimal', label: 'Décimal' },
  { kind: 'list', label: 'Liste' },
  { kind: 'date', label: 'Date' },
];

export const DV_OPERATORS: { op: DvOperator; label: string; operands: 1 | 2 }[] = [
  { op: 'between', label: 'comprise entre', operands: 2 },
  { op: 'notBetween', label: 'non comprise entre', operands: 2 },
  { op: 'equal', label: 'égale à', operands: 1 },
  { op: 'notEqual', label: 'différente de', operands: 1 },
  { op: 'greaterThan', label: 'supérieure à', operands: 1 },
  { op: 'lessThan', label: 'inférieure à', operands: 1 },
  { op: 'greaterOrEqual', label: 'supérieure ou égale à', operands: 1 },
  { op: 'lessOrEqual', label: 'inférieure ou égale à', operands: 1 },
];

/** Excel's default Stop message (French Excel 365). */
export const DV_DEFAULT_ERROR =
  'Cette valeur ne correspond pas aux restrictions de validation des données définies pour cette cellule.';

export interface DvMessage {
  title: string;
  text: string;
}

export interface DvRule {
  kind: DvKind;
  /** Number and date rules. */
  operator: DvOperator;
  /** Cell the formulas are written for: the active cell when the rule was created. */
  anchor: { row: number; col: number };
  /** Bounds as canonical tokens (`=10`, `=$B$1`): one or two, none for lists. */
  operands: Token[][];
  /**
   * Lists: the items typed in the source box (with the conventions they were typed in, to read
   * numbers), or a reference to one row or one column (canonical tokens).
   */
  list?: { items: string[]; locale?: Locale } | { tokens: Token[] };
  /** « Liste déroulante dans la cellule ». */
  dropdown: boolean;
  input?: DvMessage;
  error?: DvMessage;
}

export interface DvInput {
  kind: DvKind;
  operator?: DvOperator;
  /** Bounds as typed (student's conventions, or canonical with `canonical`). */
  values?: string[];
  /** List source as typed: « Oui;Non » (French) / « Oui,Non » (English), or =$E$2:$E$5. */
  source?: string;
  dropdown?: boolean;
  input?: DvMessage;
  error?: DvMessage;
}

export const DV_MSG = {
  structured:
    'Le simulateur n’accepte pas de référence de tableau (Tableau1[Colonne]) ici : écris la plage, par exemple $B$2:$B$9.',
  empty: 'Indique les valeurs de la règle.',
  formula:
    'Une valeur de la règle n’est pas valide : tape un nombre, une date ou une formule commençant par =.',
  source:
    'La source doit être une liste de valeurs séparées par « ; » (« , » en anglais) ou une plage comme =$E$2:$E$5.',
  sheet: 'Le simulateur n’accepte pas de nom de feuille dans une règle de validation : écris la plage seule.',
  order: 'Le maximum doit être supérieur ou égal au minimum.',
  shape: 'La source doit être une plage d’une seule ligne ou d’une seule colonne, comme =$E$2:$E$5.',
  integer: 'Pour « Nombre entier », les valeurs doivent être des nombres entiers.',
} as const;

const hasSheet = (tokens: Token[]): boolean =>
  tokens.some((t) => (t.t === 'ref' || t.t === 'err') && 'sheet' in t && t.sheet !== undefined);

/** One bound as typed: a formula, or a number or date in the given conventions. */
function bound(
  raw: string,
  locale: Locale,
  today: number,
): { ok: true; tokens: Token[]; value?: number } | { ok: false; message: string } {
  const t = raw.trim();
  if (t === '') return { ok: false, message: DV_MSG.empty };
  if (t.startsWith('=')) {
    const r = parseFormula(t, locale);
    if (!r.ok) return { ok: false, message: DV_MSG.formula };
    if (hasSheet(r.tokens)) return { ok: false, message: DV_MSG.sheet };
    if (r.tokens.some((t) => t.t === 'sref')) return { ok: false, message: DV_MSG.structured };
    const c = parseFormula(printFormula(r.tokens, 'en'), 'en');
    return c.ok ? { ok: true, tokens: c.tokens } : { ok: false, message: DV_MSG.formula };
  }
  const n = parseNumericText(t, locale, today);
  if (!n || typeof n.value !== 'number') return { ok: false, message: DV_MSG.formula };
  const r = parseFormula(`=${String(n.value)}`, 'en');
  return r.ok ? { ok: true, tokens: r.tokens, value: n.value } : { ok: false, message: DV_MSG.formula };
}

/** Builds a rule from the dialog (or from a module, `locale: 'en'`). */
export function buildValidation(
  input: DvInput,
  active: { row: number; col: number },
  locale: Locale,
  today: number,
): { ok: true; rule: DvRule } | { ok: false; message: string } {
  const base = {
    kind: input.kind,
    anchor: { row: active.row, col: active.col },
    dropdown: input.dropdown ?? true,
    ...(input.input && (input.input.title.trim() || input.input.text.trim()) ? { input: input.input } : {}),
    ...(input.error && (input.error.title.trim() || input.error.text.trim()) ? { error: input.error } : {}),
  };
  if (input.kind === 'list') {
    const src = (input.source ?? '').trim();
    if (src === '') return { ok: false, message: DV_MSG.source };
    if (src.startsWith('=')) {
      const r = parseFormula(src, locale);
      if (!r.ok) return { ok: false, message: DV_MSG.source };
      if (hasSheet(r.tokens)) return { ok: false, message: DV_MSG.sheet };
      if (r.tokens.some((t) => t.t === 'sref')) return { ok: false, message: DV_MSG.structured };
      const c = parseFormula(printFormula(r.tokens, 'en'), 'en');
      if (!c.ok) return { ok: false, message: DV_MSG.source };
      // Only a cell or a range of one row or one column (names and formulas are not simulated)
      const area = rangeOf(c.tokens);
      if (!area) return { ok: false, message: DV_MSG.source };
      if (area.top !== area.bottom && area.left !== area.right) return { ok: false, message: DV_MSG.shape };
      return { ok: true, rule: { ...base, operator: 'between', operands: [], list: { tokens: c.tokens } } };
    }
    const sep = CONVENTIONS[locale].argSeparator;
    const items = src
      .split(sep)
      .map((x) => x.trim())
      .filter((x) => x !== '');
    if (!items.length) return { ok: false, message: DV_MSG.source };
    return { ok: true, rule: { ...base, operator: 'between', operands: [], list: { items, locale } } };
  }
  const operator = input.operator ?? 'between';
  const count = DV_OPERATORS.find((o) => o.op === operator)!.operands;
  const operands: Token[][] = [];
  const values: (number | undefined)[] = [];
  for (let i = 0; i < count; i++) {
    const b = bound(input.values?.[i] ?? '', locale, today);
    if (!b.ok) return b;
    if (input.kind === 'whole' && b.value !== undefined && !Number.isInteger(b.value))
      return { ok: false, message: DV_MSG.integer };
    operands.push(b.tokens);
    values.push(b.value);
  }
  if (count === 2 && values[0] !== undefined && values[1] !== undefined && values[0] > values[1])
    return { ok: false, message: DV_MSG.order };
  return { ok: true, rule: { ...base, operator, operands } };
}

const at = (rule: DvRule, tokens: Token[], pos: { row: number; col: number }): Token[] =>
  shiftTokens(tokens, pos.row - rule.anchor.row, pos.col - rule.anchor.col);

/** Cells of a list rule's source range for the cell `pos` (in order), or undefined. */
export function listSourceCells(
  rule: DvRule,
  pos: { row: number; col: number },
): { row: number; col: number }[] | undefined {
  const l = rule.list;
  if (!l || 'items' in l) return undefined;
  const area = rangeOf(at(rule, l.tokens, pos));
  if (!area) return [];
  const out: { row: number; col: number }[] = [];
  for (let r = area.top; r <= area.bottom; r++)
    for (let c = area.left; c <= area.right; c++) out.push({ row: r, col: c });
  return out;
}

/** Items of a list rule for the cell `pos`, as values (a range gives its non-empty cells). */
export function listItems(
  wb: Workbook,
  sheet: string,
  rule: DvRule,
  pos: { row: number; col: number },
): Scalar[] {
  const l = rule.list;
  if (!l) return [];
  if ('items' in l) return l.items;
  return (listSourceCells(rule, pos) ?? [])
    .map((p) => wb.getCellValueAt(sheet, p.row, p.col))
    .filter((v) => !isEmpty(v) && v !== '');
}

/** The area a reference (a cell or a range, inside the sheet) points to, or undefined. */
function rangeOf(tokens: Token[]): Area | undefined {
  try {
    const ast = parseCanonicalTokens(tokens);
    if (ast.type === 'cell' && !ast.sheet)
      return { top: ast.row, left: ast.col, bottom: ast.row, right: ast.col };
    if (ast.type === 'area' && !ast.sheet)
      return { top: ast.top, left: ast.left, bottom: ast.bottom, right: ast.right };
  } catch {
    // damaged or shifted out of the sheet: no item
  }
  return undefined;
}

/**
 * A cell the rule refers to is blank: with « Ignorer si vide » (always on here), Excel then
 * accepts any entry (Microsoft documentation, which says « any referenced cell »: for a list,
 * one blank cell of the source range is enough; supposé, FONCTIONS.md n° 64).
 */
function refersToBlank(
  wb: Workbook,
  sheet: string,
  rule: DvRule,
  pos: { row: number; col: number },
): boolean {
  if (rule.kind === 'list') {
    const cells = listSourceCells(rule, pos);
    return !!cells && cells.some((p) => isEmpty(wb.getCellValueAt(sheet, p.row, p.col)));
  }
  return rule.operands.some((t) => {
    const ast = (() => {
      try {
        return parseCanonicalTokens(at(rule, t, pos));
      } catch {
        return undefined;
      }
    })();
    return (
      (ast?.type === 'cell' && !ast.sheet && isEmpty(wb.getCellValueAt(sheet, ast.row, ast.col))) ?? false
    );
  });
}

/**
 * Whether `value` may be entered in `pos`. Text never passes a number or date rule; a list
 * accepts an item without regard to case (a number matches an item written as that number).
 */
export function accepts(
  wb: Workbook,
  sheet: string,
  rule: DvRule,
  pos: { row: number; col: number },
  value: Scalar,
  locale: Locale,
): boolean {
  if (isEmpty(value)) return true;
  if (refersToBlank(wb, sheet, rule, pos)) return true;
  if (rule.kind === 'list') {
    // Typed items are read in the conventions they were typed in
    const itemLocale = rule.list && 'items' in rule.list ? (rule.list.locale ?? locale) : locale;
    return listItems(wb, sheet, rule, pos).some((item) => {
      if (typeof item === 'string' && typeof value === 'number') {
        const n = parseNumericText(item, itemLocale, wb.today);
        return !!n && n.value === value;
      }
      if (typeof item === 'string' && typeof value === 'string') return textEquals(item, value);
      if (typeof item === 'string' && typeof value === 'boolean')
        return textEquals(item, value ? CONVENTIONS[locale].trueName : CONVENTIONS[locale].falseName);
      return lookupEquals(item, value);
    });
  }
  if (typeof value !== 'number') return false;
  if (rule.kind === 'whole' && !Number.isInteger(value)) return false;
  const b = rule.operands.map((t) => wb.evaluateAt(sheet, at(rule, t, pos)));
  if (b.some((x) => typeof x !== 'number')) return false;
  const [lo, hi] = b as [number, number | undefined];
  switch (rule.operator) {
    case 'between':
      return value >= lo && value <= hi!;
    case 'notBetween':
      return value < lo || value > hi!;
    case 'equal':
      return value === lo;
    case 'notEqual':
      return value !== lo;
    case 'greaterThan':
      return value > lo;
    case 'lessThan':
      return value < lo;
    case 'greaterOrEqual':
      return value >= lo;
    case 'lessOrEqual':
      return value <= lo;
  }
}

/** Bounds and list source as the dialog shows them, in the student's conventions. */
export function ruleFields(rule: DvRule, locale: Locale): { values: string[]; source: string } {
  const plain = (t: Token[]) => {
    const f = printFormula(t, locale);
    return /^=-?[\d.,]+$/.test(f) ? f.slice(1) : f;
  };
  const l = rule.list;
  const source = !l
    ? ''
    : 'items' in l
      ? l.items.join(CONVENTIONS[locale].argSeparator)
      : printFormula(l.tokens, locale);
  return { values: rule.operands.map(plain), source };
}

/** A rule from a draft can be printed and evaluated (damaged tokens are dropped on restore). */
export function validationIsReadable(rule: DvRule): boolean {
  try {
    for (const t of rule.operands) parseCanonicalTokens(t);
    if (rule.list && 'tokens' in rule.list) parseCanonicalTokens(rule.list.tokens);
    ruleFields(rule, 'fr');
    return true;
  } catch {
    return false;
  }
}

/**
 * Entries to try when comparing two rules (SDK check): values around every bound of both rules,
 * the items of both lists and their upper-case form, text, a logical value and decimals.
 */
export function validationProbes(
  wb: Workbook,
  sheet: string,
  a: DvRule,
  b: DvRule,
  pos: { row: number; col: number },
  locale: Locale,
): Scalar[] {
  const out: Scalar[] = ['abc', true, 0, -1, 1, 0.5, 1e6, -1e6];
  for (const rule of [a, b]) {
    for (const t of rule.operands) {
      const v = wb.evaluateAt(sheet, at(rule, t, pos));
      if (typeof v === 'number')
        for (const d of [-1, -0.5, -0.01, 0, 0.01, 0.5, 1]) out.push(Math.round((v + d) * 100) / 100);
    }
    for (const item of listItems(wb, sheet, rule, pos)) {
      out.push(item);
      if (typeof item === 'string') {
        out.push(item.toUpperCase(), `${item}x`);
        const l = rule.list && 'items' in rule.list ? (rule.list.locale ?? locale) : locale;
        const n = parseNumericText(item, l, wb.today);
        if (n) out.push(n.value);
      }
    }
  }
  return out;
}
