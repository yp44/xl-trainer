/**
 * Conditional formatting (docs/FONCTIONS.md §7.10). Every rule is a condition formula written,
 * as in Excel's dialogs, for the active cell of the selection (its anchor); its relative
 * references move with each cell of the range. "Cell value > 10" on B2:B9 is `=B2>(10)`; "text
 * that contains" is Excel's own `=NOT(ISERROR(SEARCH("x",B2)))`.
 */
import { formatAddress, type Area } from '../engine/address';
import { parseCanonicalTokens, parseFormula, printFormula } from '../engine/formula';
import { CONVENTIONS, type Locale } from '../engine/locale/locale';
import { parseNumericText } from '../engine/textNumber';
import type { Token } from '../engine/tokens';
import type { Scalar } from '../engine/values';
import { shiftTokens } from './refAdjust';
import type { Workbook } from './workbook';

export type CfStyleId = 'rougeClair' | 'jaune' | 'vert' | 'remplissageRouge' | 'texteRouge';

/** Preset formats of Excel's "Highlight Cells Rules" dialogs (fill and font colour only). */
export const CF_STYLES: Record<CfStyleId, { label: string; fill?: string; color?: string }> = {
  rougeClair: { label: 'Remplissage rouge clair avec texte rouge foncé', fill: '#FFC7CE', color: '#9C0006' },
  jaune: { label: 'Remplissage jaune avec texte jaune foncé', fill: '#FFEB9C', color: '#9C5700' },
  vert: { label: 'Remplissage vert avec texte vert foncé', fill: '#C6EFCE', color: '#006100' },
  remplissageRouge: { label: 'Remplissage rouge clair', fill: '#FFC7CE' },
  texteRouge: { label: 'Texte rouge', color: '#9C0006' },
};
export const CF_STYLE_IDS = Object.keys(CF_STYLES) as CfStyleId[];

const FILL_NAMES: Record<string, string> = {
  '#FFC7CE': 'remplissage rouge clair',
  '#FFEB9C': 'remplissage jaune',
  '#C6EFCE': 'remplissage vert',
};
const COLOR_NAMES: Record<string, string> = {
  '#9C0006': 'texte rouge foncé',
  '#9C5700': 'texte jaune foncé',
  '#006100': 'texte vert foncé',
};

/** The look of a highlighted cell in words, for screen readers: « remplissage vert, texte vert foncé ». */
export const styleText = (s: { fill?: string; color?: string }): string =>
  [s.fill && FILL_NAMES[s.fill], s.color && COLOR_NAMES[s.color]].filter(Boolean).join(', ');

export type CfKind = 'greaterThan' | 'lessThan' | 'between' | 'equal' | 'textContains' | 'formula';

export const CF_KINDS: { kind: CfKind; label: string; operands: number }[] = [
  { kind: 'greaterThan', label: 'Supérieur à…', operands: 1 },
  { kind: 'lessThan', label: 'Inférieur à…', operands: 1 },
  { kind: 'between', label: 'Entre…', operands: 2 },
  { kind: 'equal', label: 'Égal à…', operands: 1 },
  { kind: 'textContains', label: 'Texte qui contient…', operands: 1 },
  { kind: 'formula', label: 'Utiliser une formule…', operands: 1 },
];

export interface CfRule {
  kind: CfKind;
  /** Range the rule applies to. */
  area: Area;
  /** Cell the formulas are written for: the active cell when the rule was created. */
  anchor: { row: number; col: number };
  style: CfStyleId;
  /** Operands as canonical tokens, written for the anchor (a constant is `=10`). */
  operands: Token[][];
  /** Condition formula for the anchor, canonical. */
  condition: Token[];
  /** Position of the rule in the exercise's sheet spec, for rules given by the exercise. */
  origin?: number;
}

export type CfResult = { ok: true; rule: CfRule } | { ok: false; message: string };

export const CF_MSG = {
  structured:
    'Le simulateur n’accepte pas de référence de tableau (Tableau1[Colonne]) ici : écris la plage, par exemple $B$2:$B$9.',
  empty: 'Indique une valeur pour la règle.',
  formula: 'La formule de la règle doit commencer par = et être valide.',
  otherSheet:
    'Le simulateur n’accepte pas de nom de feuille dans une règle : écris la référence seule, par exemple $B$1, et place la valeur sur cette feuille.',
  between: 'La première valeur doit être inférieure ou égale à la seconde.',
  textFormula: 'Tape le texte cherché, sans = : le simulateur n’accepte pas de formule ici.',
} as const;

const hasOtherSheet = (tokens: Token[]): boolean =>
  tokens.some((t) => (t.t === 'ref' || t.t === 'err') && 'sheet' in t && t.sheet !== undefined);

/**
 * One operand as typed in the dialog: a formula (=$B$1), a number in the student's
 * conventions (9,5 in French) or text. References are relative to the active cell.
 */
function operand(
  raw: string,
  locale: Locale,
  today: number,
): { ok: true; tokens: Token[]; number?: number } | { ok: false; message: string } {
  const t = raw.trim();
  if (t === '') return { ok: false, message: CF_MSG.empty };
  if (t.startsWith('=')) {
    const r = parseFormula(t, locale);
    if (!r.ok) return { ok: false, message: CF_MSG.formula };
    if (hasOtherSheet(r.tokens)) return { ok: false, message: CF_MSG.otherSheet };
    if (r.tokens.some((t) => t.t === 'sref')) return { ok: false, message: CF_MSG.structured };
    return { ok: true, tokens: r.tokens };
  }
  // VRAI / FAUX (TRUE / FALSE in English) are logical values, as when typed in a cell
  const upper = t.toUpperCase();
  const conv = CONVENTIONS[locale];
  if (upper === conv.trueName || upper === conv.falseName) {
    const r = parseFormula(upper === conv.trueName ? '=TRUE' : '=FALSE', 'en');
    if (r.ok) return { ok: true, tokens: r.tokens };
  }
  const n = parseNumericText(t, locale, today);
  if (n && typeof n.value === 'number') {
    const r = parseFormula(`=${String(n.value)}`, 'en');
    if (r.ok) return { ok: true, tokens: r.tokens, number: n.value };
  }
  const r = parseFormula(`="${t.replace(/"/g, '""')}"`, 'en');
  if (!r.ok) return { ok: false, message: CF_MSG.formula };
  return { ok: true, tokens: r.tokens };
}

/** Canonical text of tokens, without the leading =. */
const body = (tokens: Token[]): string => printFormula(tokens, 'en').replace(/^=/, '');

/** Builds a rule from the dialog. Like Excel, references typed there are relative to the active cell. */
export function buildRule(
  input: { kind: CfKind; values: string[]; style: CfStyleId },
  area: Area,
  active: { row: number; col: number },
  locale: Locale,
  today: number,
): CfResult {
  const anchor = { row: active.row, col: active.col };
  const tl = formatAddress(anchor);
  if (input.kind === 'textContains') {
    const t = (input.values[0] ?? '').trim();
    if (t === '') return { ok: false, message: CF_MSG.empty };
    if (t.startsWith('=')) return { ok: false, message: CF_MSG.textFormula };
    const lit = `"${t.replace(/"/g, '""')}"`;
    const c = parseFormula(`=NOT(ISERROR(SEARCH(${lit},${tl})))`, 'en');
    const o = parseFormula(`=${lit}`, 'en');
    if (!c.ok || !o.ok) return { ok: false, message: CF_MSG.formula };
    return {
      ok: true,
      rule: {
        kind: 'textContains',
        area,
        anchor,
        style: input.style,
        operands: [o.tokens],
        condition: c.tokens,
      },
    };
  }
  const count = input.kind === 'between' ? 2 : 1;
  const ops: Token[][] = [];
  const numbers: (number | undefined)[] = [];
  for (let i = 0; i < count; i++) {
    const raw = input.values[i] ?? '';
    if (input.kind === 'formula' && !raw.trim().startsWith('='))
      return { ok: false, message: CF_MSG.formula };
    const o = operand(raw, locale, today);
    if (!o.ok) return o;
    const canonical = parseFormula(printFormula(o.tokens, 'en'), 'en');
    if (!canonical.ok) return { ok: false, message: CF_MSG.formula };
    ops.push(canonical.tokens);
    numbers.push(o.number);
  }
  if (count === 2 && numbers[0] !== undefined && numbers[1] !== undefined && numbers[0] > numbers[1])
    return { ok: false, message: CF_MSG.between };
  const [a, b] = ops.map(body) as [string, string | undefined];
  const text =
    input.kind === 'greaterThan'
      ? `=${tl}>(${a})`
      : input.kind === 'lessThan'
        ? `=${tl}<(${a})`
        : input.kind === 'equal'
          ? `=${tl}=(${a})`
          : input.kind === 'between'
            ? `=AND(${tl}>=(${a}),${tl}<=(${b}))`
            : `=${a}`;
  const c = parseFormula(text, 'en');
  if (!c.ok) return { ok: false, message: CF_MSG.formula };
  return {
    ok: true,
    rule: { kind: input.kind, area, anchor, style: input.style, operands: ops, condition: c.tokens },
  };
}

/** A condition is met when its formula returns TRUE or a number other than 0 (errors: no). */
export const conditionMet = (v: Scalar): boolean => v === true || (typeof v === 'number' && v !== 0);

/**
 * Condition tokens moved to the cell (row, col) of the rule's range. A reference moved above
 * row 1 or left of column A becomes #REF! (Excel wraps around to the end of the sheet: 🔎).
 */
export const conditionAt = (rule: CfRule, row: number, col: number): Token[] =>
  shiftTokens(rule.condition, row - rule.anchor.row, col - rule.anchor.col);

/**
 * Fill and font colour of a cell. Rules are tried by priority: the first rule met gives the
 * fill, the first rule met that has a font colour gives the font colour (Excel combines the
 * formats of several true rules when they do not conflict).
 */
export function cellStyle(
  wb: Workbook,
  sheet: string,
  rules: CfRule[],
  pos: { row: number; col: number },
): { fill?: string; color?: string } {
  const out: { fill?: string; color?: string } = {};
  for (const rule of rules) {
    const a = rule.area;
    if (pos.row < a.top || pos.row > a.bottom || pos.col < a.left || pos.col > a.right) continue;
    const st = CF_STYLES[rule.style];
    if ((out.fill || !st.fill) && (out.color || !st.color)) continue;
    if (!conditionMet(wb.evaluateAt(sheet, conditionAt(rule, pos.row, pos.col)))) continue;
    if (st.fill && !out.fill) out.fill = st.fill;
    if (st.color && !out.color) out.color = st.color;
    if (out.fill && out.color) break;
  }
  return out;
}

/** A rule from a draft can be printed and parsed (damaged tokens are dropped on restore). */
export function ruleIsReadable(rule: CfRule): boolean {
  try {
    describeRule(rule, 'fr');
    parseCanonicalTokens(rule.condition);
    return rule.operands.length > 0;
  } catch {
    return false;
  }
}

/** The rule as the rules manager lists it, in the student's conventions. */
export function describeRule(rule: CfRule, locale: Locale): string {
  const op = (i: number) => printFormula(rule.operands[i]!, locale);
  const plain = (i: number) => op(i).replace(/^=/, '');
  switch (rule.kind) {
    case 'greaterThan':
      return `Valeur de la cellule > ${plain(0)}`;
    case 'lessThan':
      return `Valeur de la cellule < ${plain(0)}`;
    case 'equal':
      return `Valeur de la cellule = ${plain(0)}`;
    case 'between':
      return `Valeur de la cellule entre ${plain(0)} et ${plain(1)}`;
    case 'textContains':
      return `Texte spécifique contenant ${plain(0)}`;
    case 'formula':
      return `Formule : ${op(0)}`;
  }
}

/** Rule ranges move with no structure change: rules are refused where cells would move. */
export const intersects = (a: Area, b: Area): boolean =>
  a.top <= b.bottom && a.bottom >= b.top && a.left <= b.right && a.right >= b.left;
