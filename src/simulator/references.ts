/**
 * Formula text helpers for the editor: references with their positions and colours, F4
 * (reference type cycle), pointing mode (where a reference can be inserted) and function
 * name autocomplete.
 */
import { parseAddress, parseArea, type Area } from '../engine/address';
import { FUNCTIONS } from '../engine/locale/functions';
import { CONVENTIONS, type Locale } from '../engine/locale/locale';

export interface RefSpan {
  start: number;
  end: number;
  text: string;
  sheet?: string;
  area: Area;
  /** Same index for the same cells; the UI picks a colour from it. */
  color: number;
}

const WORD = /[A-Za-z0-9_.À-ÖØ-öø-ɏ]/;
const SHEET_RE = /(?:'((?:[^']|'')+)'|([A-Za-z_À-ÖØ-öø-ɏ][\w.À-ÖØ-öø-ɏ]*))!/y;
const CELL = String.raw`\$?[A-Za-z]{1,3}\$?\d+`;
const REF_RE = new RegExp(String.raw`(${CELL})(?::(${CELL}))?`, 'y');
const OPERATORS = '+-*/^&<>=:';

/** Positions inside a string literal ("..."), as a boolean per character index. */
function stringMask(text: string): boolean[] {
  const mask: boolean[] = new Array<boolean>(text.length + 1).fill(false);
  let inside = false;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '"') {
      if (inside && text[i + 1] === '"') {
        mask[i] = mask[i + 1] = true;
        i++;
        continue;
      }
      mask[i] = true;
      inside = !inside;
      continue;
    }
    mask[i] = inside;
  }
  mask[text.length] = inside;
  return mask;
}

const isInsideString = (text: string, caret: number): boolean => {
  let quotes = 0;
  for (let i = 0; i < caret; i++) if (text[i] === '"') quotes++;
  return quotes % 2 === 1;
};

function matchRef(text: string, i: number): Omit<RefSpan, 'color'> | null {
  let pos = i;
  let sheet: string | undefined;
  SHEET_RE.lastIndex = pos;
  const sm = SHEET_RE.exec(text);
  if (sm) {
    sheet = sm[1] !== undefined ? sm[1].replace(/''/g, "'") : sm[2];
    pos = SHEET_RE.lastIndex;
  }
  REF_RE.lastIndex = pos;
  const m = REF_RE.exec(text);
  if (!m) return null;
  const end = REF_RE.lastIndex;
  const next = text[end];
  if (next !== undefined && (WORD.test(next) || next === '(' || next === '!')) return null;
  const plain = (m[2] ? `${m[1]}:${m[2]}` : m[1]!).replace(/\$/g, '');
  if (!parseAddress(m[1]!) || (m[2] && !parseAddress(m[2]))) return null;
  const area = parseArea(plain)!;
  const span: Omit<RefSpan, 'color'> = { start: i, end, text: text.slice(i, end), area };
  if (sheet !== undefined) span.sheet = sheet;
  return span;
}

export function scanReferences(text: string, _locale: Locale): RefSpan[] {
  if (!text.startsWith('=')) return [];
  const mask = stringMask(text);
  const out: RefSpan[] = [];
  const colors = new Map<string, number>();
  let i = 1;
  while (i < text.length) {
    const ch = text[i]!;
    if (mask[i]) {
      i++;
      continue;
    }
    const prev = text[i - 1]!;
    const startsToken = !WORD.test(prev) && prev !== "'" && prev !== '!';
    if (startsToken && (WORD.test(ch) || ch === '$' || ch === "'")) {
      const r = matchRef(text, i);
      if (r) {
        const key = `${(r.sheet ?? '').toLowerCase()}|${r.area.top},${r.area.left},${r.area.bottom},${r.area.right}`;
        if (!colors.has(key)) colors.set(key, colors.size);
        out.push({ ...r, color: colors.get(key)! });
        i = r.end;
        continue;
      }
      if (ch === "'") {
        // Quoted sheet name without a valid reference: skip to the closing quote
        const close = text.indexOf("'", i + 1);
        i = close < 0 ? text.length : close + 1;
        continue;
      }
      while (i < text.length && (WORD.test(text[i]!) || text[i] === '$')) i++;
      continue;
    }
    i++;
  }
  return out;
}

type RefState = 0 | 1 | 2 | 3; // A1, $A$1, A$1, $A1

function stateOf(cell: string): RefState {
  const m = /^(\$?)[A-Za-z]+(\$?)\d+$/.exec(cell)!;
  const col = m[1] === '$';
  const row = m[2] === '$';
  return col && row ? 1 : row ? 2 : col ? 3 : 0;
}

function withState(cell: string, s: RefState): string {
  const m = /^\$?([A-Za-z]+)\$?(\d+)$/.exec(cell)!;
  const col = s === 1 || s === 3 ? '$' : '';
  const row = s === 1 || s === 2 ? '$' : '';
  return `${col}${m[1]}${row}${m[2]}`;
}

/** F4: next reference type for the reference at (or right before) the caret. */
export function toggleAbsolute(text: string, caret: number): { text: string; caret: number } | null {
  const span = scanReferences(text.startsWith('=') ? text : `=${text}`, 'en')
    .map((r) => (text.startsWith('=') ? r : { ...r, start: r.start - 1, end: r.end - 1 }))
    .find((r) => caret >= r.start && caret <= r.end);
  if (!span) return null;
  const raw = text.slice(span.start, span.end);
  const bang = raw.lastIndexOf('!');
  const prefix = bang >= 0 ? raw.slice(0, bang + 1) : '';
  const [a, b] = raw.slice(bang + 1).split(':');
  const next = ((stateOf(a!) + 1) % 4) as RefState;
  const ref = prefix + withState(a!, next) + (b ? `:${withState(b, next)}` : '');
  return { text: text.slice(0, span.start) + ref + text.slice(span.end), caret: span.start + ref.length };
}

/** Pointing mode: can a reference be inserted at the caret (after =, (, a separator or an operator)? */
export function canInsertReference(text: string, caret: number, locale: Locale): boolean {
  if (!text.startsWith('=') || caret < 1 || isInsideString(text, caret)) return false;
  const sep = CONVENTIONS[locale].argSeparator;
  let p = caret - 1;
  while (p > 0 && text[p] === ' ') p--;
  const prev = text[p]!;
  if (!(prev === '(' || prev === sep || OPERATORS.includes(prev))) return false;
  const next = text[caret];
  return next === undefined || next === ')' || next === sep || next === ' ' || OPERATORS.includes(next);
}

/** Function name being typed at the caret, for autocomplete. */
export function functionPrefixAt(
  text: string,
  caret: number,
  locale: Locale,
): { start: number; prefix: string } | null {
  if (!text.startsWith('=') || isInsideString(text, caret)) return null;
  const next = text[caret];
  if (next !== undefined && WORD.test(next)) return null;
  let start = caret;
  while (start > 1 && WORD.test(text[start - 1]!)) start--;
  if (start === caret || !/[A-Za-zÀ-ÖØ-öø-ɏ]/.test(text[start]!)) return null;
  const before = text[start - 1]!;
  const sep = CONVENTIONS[locale].argSeparator;
  if (!(start === 1 || before === '(' || before === sep || before === ' ' || OPERATORS.includes(before)))
    return null;
  return { start, prefix: text.slice(start, caret) };
}

/** Function names of the chosen language starting with a prefix, in alphabetical order. */
export function completions(prefix: string, locale: Locale): string[] {
  const p = prefix.toUpperCase();
  return FUNCTIONS.map((f) => f[locale])
    .filter((n) => n.startsWith(p))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}
