/**
 * Fill handle series (docs/FONCTIONS.md §7.4).
 *
 * planFill works on one lane (a column when filling down, a row when filling right). It returns,
 * for each new cell going away from the source, either a copy of a source cell (the caller
 * shifts formula references) or a computed value. Cases where Excel's exact behaviour is not
 * documented are refused with a message instead of guessed.
 */
import { DAYS, DAYS_SHORT, MONTHS, MONTHS_SHORT, ymdFromSerial } from '../engine/dates';
import type { Locale } from '../engine/locale/locale';
import { isDateFormat } from '../engine/numberFormat';
import type { CellData } from './workbook';

export type FillItem =
  { kind: 'copy'; from: number } | { kind: 'value'; value: number | string; from: number };

export type FillPlan = { ok: true; items: FillItem[] } | { ok: false; message: string };

export interface FillOptions {
  /** Filling up or left: the series extends before the first source cell. */
  backward: boolean;
  /** Ctrl held while dragging: swaps copy and series for single values. */
  ctrl: boolean;
  locale: Locale;
}

const MSG = {
  trend:
    "Les valeurs n'ont pas un pas constant. Excel prolongerait une tendance : ce n'est pas disponible dans le simulateur.",
  months:
    'Ces dates tombent le même jour de mois différents : la série par mois n’est pas disponible dans le simulateur.',
  time: "La recopie en série d'une heure seule n'est pas disponible dans le simulateur.",
  digits: 'Ce texte contient des chiffres : cette série n’est pas disponible dans le simulateur.',
  mixed:
    'La sélection mélange plusieurs types de valeurs : cette série n’est pas disponible dans le simulateur.',
  negative: 'La série passerait sous zéro : ce cas n’est pas disponible dans le simulateur.',
  quarter:
    'Les séries de trimestres (Q1 à Q4) reviennent à 1 après 4 dans Excel : elles ne sont pas disponibles dans le simulateur.',
  textSteps:
    'Ces textes ne forment pas une série régulière : ce cas n’est pas disponible dans le simulateur.',
};

type Kind =
  | { kind: 'copy' }
  | { kind: 'unsupported'; message?: string }
  | { kind: 'num'; value: number }
  | { kind: 'date'; value: number }
  | { kind: 'time'; value: number }
  | { kind: 'textnum'; prefix: string; n: number; width: number }
  | { kind: 'list'; list: number; index: number; style: CaseStyle };

type CaseStyle = 'lower' | 'upper' | 'capital';

const isTimeFormat = (f: string): boolean => f === 'time' || f === 'timeHM';

function lists(locale: Locale): string[][] {
  // Full names before abbreviations: "mars" is in both month lists.
  const days = (l: string[]) => [...l.slice(1), l[0]!]; // Monday first
  return [MONTHS[locale], days(DAYS[locale]), MONTHS_SHORT[locale], days(DAYS_SHORT[locale])];
}

function caseStyle(s: string): CaseStyle {
  if (s === s.toUpperCase() && s !== s.toLowerCase()) return 'upper';
  if (s[0] !== undefined && s[0] === s[0].toUpperCase() && s[0] !== s[0].toLowerCase()) return 'capital';
  return 'lower';
}

function applyCase(s: string, style: CaseStyle): string {
  const lower = s.toLowerCase();
  if (style === 'upper') return s.toUpperCase();
  if (style === 'capital') return lower.charAt(0).toUpperCase() + lower.slice(1);
  return lower;
}

function classify(d: CellData | undefined, locale: Locale): Kind {
  if (!d || d.input.kind !== 'constant') return { kind: 'copy' };
  const v = d.input.value;
  if (typeof v === 'number') {
    if (isDateFormat(d.format)) return { kind: 'date', value: v };
    if (isTimeFormat(d.format)) return { kind: 'time', value: v };
    return { kind: 'num', value: v };
  }
  if (typeof v !== 'string') return { kind: 'copy' };
  const all = lists(locale);
  for (let list = 0; list < all.length; list++) {
    const index = all[list]!.findIndex((x) => x.toLowerCase() === v.toLowerCase());
    if (index >= 0) return { kind: 'list', list, index, style: caseStyle(v) };
  }
  if (/^(q|qtr|quarter|t|trim|trimestre)\s*\d+$/i.test(v.trim()))
    return { kind: 'unsupported', message: MSG.quarter };
  const m = /^(\D*?)(\d+)$/.exec(v);
  if (m) return { kind: 'textnum', prefix: m[1]!, n: Number(m[2]), width: m[2]!.length };
  if (/\d/.test(v)) return { kind: 'unsupported' };
  return { kind: 'copy' };
}

const mod = (a: number, n: number): number => ((a % n) + n) % n;
const round15 = (x: number): number => (x === 0 ? 0 : Number(x.toPrecision(15)));

/** Source index whose format (or content) the k-th new cell takes, by tiling the source. */
function tile(k: number, n: number, backward: boolean): number {
  return backward ? mod(-k, n) : mod(n - 1 + k, n);
}

function copies(n: number, count: number, backward: boolean): FillItem[] {
  return Array.from({ length: count }, (_, i) => ({ kind: 'copy' as const, from: tile(i + 1, n, backward) }));
}

/** Common step of a sequence, or undefined when it is not constant (15 significant digits). */
function constantStep(xs: number[]): number | undefined {
  const step = xs[1]! - xs[0]!;
  for (let i = 2; i < xs.length; i++) {
    if (round15(xs[i]! - xs[i - 1]!) !== round15(step)) return undefined;
  }
  return step;
}

function linear(xs: number[], step: number, count: number, backward: boolean): FillItem[] {
  const n = xs.length;
  return Array.from({ length: count }, (_, i) => {
    const k = i + 1;
    // Computed from the end point, not accumulated, so errors do not add up
    const value = backward ? round15(xs[0]! - step * k) : round15(xs[n - 1]! + step * k);
    return { kind: 'value' as const, value, from: tile(k, n, backward) };
  });
}

export function planFill(source: (CellData | undefined)[], count: number, opts: FillOptions): FillPlan {
  const n = source.length;
  const kinds = source.map((d) => classify(d, opts.locale));
  const unsupported = kinds.find((k) => k.kind === 'unsupported') as { message?: string } | undefined;
  if (unsupported) return { ok: false, message: unsupported.message ?? MSG.digits };
  if (kinds.every((k) => k.kind === 'copy')) return { ok: true, items: copies(n, count, opts.backward) };
  const first = kinds[0]!.kind;
  if (!kinds.every((k) => k.kind === first)) return { ok: false, message: MSG.mixed };

  const single = n === 1;
  switch (first) {
    case 'num': {
      const xs = kinds.map((k) => (k as { value: number }).value);
      if (single) {
        return opts.ctrl
          ? { ok: true, items: linear(xs, 1, count, opts.backward) }
          : { ok: true, items: copies(n, count, opts.backward) };
      }
      if (opts.ctrl) return { ok: true, items: copies(n, count, opts.backward) };
      const step = constantStep(xs);
      if (step === undefined) return { ok: false, message: MSG.trend };
      return { ok: true, items: linear(xs, step, count, opts.backward) };
    }
    case 'date': {
      const xs = kinds.map((k) => (k as { value: number }).value);
      if (opts.ctrl) return { ok: true, items: copies(n, count, opts.backward) };
      if (single) return { ok: true, items: linear(xs, 1, count, opts.backward) };
      const ymd = xs.map((x) => ymdFromSerial(Math.floor(x)));
      const sameDay = ymd.every((d) => d.day === ymd[0]!.day);
      const sameMonth = ymd.every((d) => d.month === ymd[0]!.month && d.year === ymd[0]!.year);
      if (sameDay && !sameMonth) return { ok: false, message: MSG.months };
      const step = constantStep(xs);
      if (step === undefined) return { ok: false, message: MSG.trend };
      return { ok: true, items: linear(xs, step, count, opts.backward) };
    }
    case 'time': {
      const xs = kinds.map((k) => (k as { value: number }).value);
      if (opts.ctrl) return { ok: true, items: copies(n, count, opts.backward) };
      if (single) return { ok: false, message: MSG.time };
      const step = constantStep(xs);
      if (step === undefined) return { ok: false, message: MSG.trend };
      return { ok: true, items: linear(xs, step, count, opts.backward) };
    }
    case 'textnum': {
      const ks = kinds as Extract<Kind, { kind: 'textnum' }>[];
      if (opts.ctrl) return { ok: true, items: copies(n, count, opts.backward) };
      if (!ks.every((k) => k.prefix === ks[0]!.prefix)) return { ok: false, message: MSG.textSteps };
      const xs = ks.map((k) => k.n);
      const step = single ? 1 : constantStep(xs);
      if (step === undefined) return { ok: false, message: MSG.textSteps };
      const width = ks[n - 1]!.width;
      const items: FillItem[] = [];
      for (let k = 1; k <= count; k++) {
        const value = opts.backward ? xs[0]! - step * k : xs[n - 1]! + step * k;
        if (value < 0) return { ok: false, message: MSG.negative };
        const digits = String(value).padStart(width, '0');
        items.push({ kind: 'value', value: ks[0]!.prefix + digits, from: tile(k, n, opts.backward) });
      }
      return { ok: true, items };
    }
    case 'list': {
      const ks = kinds as Extract<Kind, { kind: 'list' }>[];
      if (opts.ctrl) return { ok: true, items: copies(n, count, opts.backward) };
      if (!ks.every((k) => k.list === ks[0]!.list)) return { ok: false, message: MSG.textSteps };
      const list = lists(opts.locale)[ks[0]!.list]!;
      const len = list.length;
      let step = 1;
      if (!single) {
        step = mod(ks[1]!.index - ks[0]!.index, len);
        for (let i = 2; i < n; i++) {
          if (mod(ks[i]!.index - ks[i - 1]!.index, len) !== step)
            return { ok: false, message: MSG.textSteps };
        }
      }
      const style = ks[n - 1]!.style;
      return {
        ok: true,
        items: Array.from({ length: count }, (_, i) => {
          const k = i + 1;
          const index = opts.backward
            ? mod(ks[0]!.index - step * k, len)
            : mod(ks[n - 1]!.index + step * k, len);
          return {
            kind: 'value' as const,
            value: applyCase(list[index]!, style),
            from: tile(k, n, opts.backward),
          };
        }),
      };
    }
    default:
      return { ok: false, message: MSG.mixed };
  }
}
