/**
 * Exercise validation (docs/MODULE_SDK.md §6). Formula exercises compare calculated values,
 * never the text of the formula, so any equivalent formula is accepted. Perturbations re-check
 * the formula on a copy of the workbook with changed data; the student's sheet is never modified.
 */
import { valueCaptions } from '../../workbook/pivot';
import { buildRule, cellStyle, CF_STYLES, describeRule, intersects } from '../../workbook/conditional';
import { accepts as acceptsEntry, buildValidation, validationProbes } from '../../workbook/validation';
import { walk, type Ast } from '../../engine/ast';
import { ymdFromSerial } from '../../engine/dates';
import {
  colToLetters,
  formatAddress,
  formatArea,
  parseAddress,
  parseArea,
  type Area,
} from '../../engine/address';
import { parseFormula, printFormula } from '../../engine/formula';
import { CONVENTIONS, type Locale } from '../../engine/locale/locale';
import { parseNumericText } from '../../engine/textNumber';
import { ExcelError, isEmpty, type Scalar } from '../../engine/values';
import type { Token } from '../../engine/tokens';
import { compareSortValues, type WorkbookStore } from '../../workbook/store';
import { shiftedData, Workbook, type CellData } from '../../workbook/workbook';
import { explainError } from '../../simulator/errorHelp';
import {
  applyCells,
  createSheetStore,
  FORMAT_PRESETS,
  specScalar,
  type CellSpec,
  type SheetSpec,
} from '../sheet';
import type {
  ChallengeExercise,
  DiagnosticContext,
  Feedback,
  FormulaTask,
  ManipulationExercise,
  QuizExercise,
  SheetCheck,
  SheetSnapshot,
  ValidationResult,
} from './types';

const success = (message: string): ValidationResult => ({
  ok: true,
  feedback: [{ kind: 'success', message }],
  wrongCells: [],
});
const failure = (feedback: Feedback[], wrongCells: string[] = []): ValidationResult => ({
  ok: false,
  feedback,
  wrongCells,
});

function cellsOf(a: Area): string[] {
  const out: string[] = [];
  for (let r = a.top; r <= a.bottom; r++)
    for (let c = a.left; c <= a.right; c++) out.push(formatAddress({ row: r, col: c }));
  return out;
}

export function cloneWorkbook(wb: Workbook): Workbook {
  const copy = new Workbook({
    locale: wb.locale,
    today: wb.today,
    timeOfDay: wb.timeOfDay,
    sheets: wb.sheetNames(),
  });
  copy.importState(wb.exportState());
  return copy;
}

/**
 * The student's workbook with every sheet of the exercise under its original name: expected
 * formulas and perturbations name the sheets as the module wrote them, even after a rename.
 */
function withOriginalNames(store: WorkbookStore): { wb: Workbook; sheet: string } {
  const original = store.originalSheetNames();
  const current = store.wb.sheetNames();
  const same = current.every((n) => {
    const o = store.originOf(n);
    return o !== undefined && original[o] === n;
  });
  if (same) return { wb: store.wb, sheet: store.mainSheet };
  const wb = cloneWorkbook(store.wb);
  // Two passes through temporary names, so that no rename collides with another sheet
  current.forEach((n, i) => wb.renameSheet(n, `\u0000${i}`));
  current.forEach((n, i) => {
    const o = store.originOf(n);
    wb.renameSheet(`\u0000${i}`, o !== undefined ? original[o]! : `\u0001${n}`);
  });
  return { wb, sheet: original[0]! };
}

/** Values are equal on 15 significant digits (or within the tolerance); types must match. */
function sameValue(a: Scalar, b: Scalar, tolerance = 0): boolean {
  if (typeof a === 'number' && typeof b === 'number') {
    if (tolerance > 0) return Math.abs(a - b) <= tolerance;
    return Number(a.toPrecision(15)) === Number(b.toPrecision(15));
  }
  if (typeof a === 'string' && typeof b === 'string') return a === b;
  if (a instanceof ExcelError && b instanceof ExcelError) return a.code === b.code;
  if (isEmpty(a) && isEmpty(b)) return true;
  return a === b;
}

const specValue = (c: CellSpec): CellSpec => (typeof c === 'object' ? c.v : c);

/** Values of a spec's main sheet, computed in a fresh workbook. */
function startingSheet(spec: SheetSpec, store: WorkbookStore) {
  const fresh = createSheetStore(spec, { language: store.language });
  return { wb: fresh.wb, sheet: fresh.sheet };
}

/** Sets a canonical formula written for `origin` at `cell` (relative references shifted). */
function setShifted(wb: Workbook, sheet: string, formula: string, origin: string, cell: string): void {
  const r = parseFormula(formula, 'en');
  if (!r.ok) throw new Error(`Formule canonique invalide : ${formula}`);
  const o = parseAddress(origin)!;
  const c = parseAddress(cell)!;
  const data: CellData = { input: { kind: 'formula', tokens: r.tokens, ast: r.ast }, format: 'general' };
  const shifted = shiftedData(data, c.row - o.row, c.col - o.col);
  if (shifted.input.kind === 'formula')
    wb.setFormula(sheet, cell, printFormula(shifted.input.tokens, 'en'), 'en');
}

function formulaOf(wb: Workbook, sheet: string, cell: string): { ast: Ast; tokens: Token[] } | undefined {
  const d = wb.getData(sheet, cell);
  return d?.input.kind === 'formula' ? { ast: d.input.ast, tokens: d.input.tokens } : undefined;
}

function functionsIn(ast: Ast): Set<string> {
  const s = new Set<string>();
  walk(ast, (n) => {
    if (n.type === 'call') s.add(n.name.toUpperCase());
  });
  return s;
}

function numbersIn(ast: Ast): number[] {
  const out: number[] = [];
  walk(ast, (n) => {
    if (n.type === 'num') out.push(n.value);
  });
  return out;
}

function hasReferences(ast: Ast): boolean {
  let found = false;
  walk(ast, (n) => {
    if (n.type === 'cell' || n.type === 'area' || n.type === 'spill' || n.type === 'name') found = true;
  });
  return found;
}

/** Workbook where each target cell holds the expected formula or value. */
function referenceWorkbook(student: Workbook, sheet: string, task: FormulaTask, targets: string[]): Workbook {
  const ref = cloneWorkbook(student);
  ref.batch(() => {
    if ('formula' in task.expected) {
      for (const t of targets) setShifted(ref, sheet, task.expected.formula, targets[0]!, t);
    } else {
      for (const [addr, spec] of Object.entries(task.expected.values)) {
        const v = specValue(spec);
        if (typeof v === 'string' && v.startsWith('=')) setShifted(ref, sheet, v, addr, addr);
        else applyCells(ref, sheet, { [addr]: spec });
      }
    }
  });
  return ref;
}

function compareTargets(
  a: Workbook,
  b: Workbook,
  sheet: string,
  targets: string[],
  tolerance?: number,
): string[] {
  return targets.filter((t) => {
    if (!sameValue(a.getValue(sheet, t), b.getValue(sheet, t), tolerance)) return true;
    // A dynamic array result is compared on its whole spill range.
    const ra = a.spillRange(sheet, t);
    const rb = b.spillRange(sheet, t);
    if (ra !== rb) return true;
    if (!ra) return false;
    return cellsOf(parseArea(ra)!).some(
      (c) => !sameValue(a.getValue(sheet, c), b.getValue(sheet, c), tolerance),
    );
  });
}

/** Areas of two formulas with the same structure, paired; null when the structure differs. */
function pairAreas(a: Ast, b: Ast, out: [Area, Area][] = []): [Area, Area][] | null {
  if (a.type !== b.type) return null;
  switch (a.type) {
    case 'area': {
      const bb = b as typeof a;
      out.push([a, bb]);
      return out;
    }
    case 'unary':
    case 'percent':
      return pairAreas(a.arg, (b as typeof a).arg, out);
    case 'binary': {
      const bb = b as typeof a;
      if (a.op !== bb.op) return null;
      return pairAreas(a.left, bb.left, out) && pairAreas(a.right, bb.right, out);
    }
    case 'call': {
      const bb = b as typeof a;
      if (a.name !== bb.name || a.args.length !== bb.args.length) return null;
      for (let i = 0; i < a.args.length; i++) {
        const x = a.args[i];
        const y = bb.args[i];
        if (!x || !y) {
          if (x !== y) return null;
          continue;
        }
        if (!pairAreas(x, y, out)) return null;
      }
      return out;
    }
    default:
      return JSON.stringify(a) === JSON.stringify(b) ? out : null;
  }
}

const addr = (row: number, col: number) => formatAddress({ row, col });

function shiftedRangeMessage(student: Ast, reference: Ast): string | null {
  const pairs = pairAreas(student, reference);
  if (!pairs) return null;
  const diff = pairs.filter(
    ([s, r]) => s.top !== r.top || s.bottom !== r.bottom || s.left !== r.left || s.right !== r.right,
  );
  if (diff.length !== 1) return null;
  const [s, r] = diff[0]!;
  const sameCols = s.left === r.left && s.right === r.right;
  const sameRows = s.top === r.top && s.bottom === r.bottom;
  if (sameCols && s.bottom === r.bottom && s.top > r.top)
    return `Ta plage commence en {cell:${addr(s.top, s.left)}} : la première valeur ({cell:${addr(r.top, r.left)}}) est oubliée.`;
  if (sameCols && s.top === r.top && s.bottom < r.bottom)
    return `Ta plage s'arrête en {cell:${addr(s.bottom, s.left)}} : la dernière valeur ({cell:${addr(r.bottom, r.left)}}) est oubliée.`;
  if (sameRows && s.right === r.right && s.left > r.left)
    return `Ta plage commence en {cell:${addr(s.top, s.left)}} : la première valeur ({cell:${addr(r.top, r.left)}}) est oubliée.`;
  if (sameRows && s.left === r.left && s.right < r.right)
    return `Ta plage s'arrête en {cell:${addr(s.top, s.right)}} : la dernière valeur ({cell:${addr(r.top, r.right)}}) est oubliée.`;
  if (
    (sameCols && (s.top < r.top || s.bottom > r.bottom)) ||
    (sameRows && (s.left < r.left || s.right > r.right))
  )
    return `Ta plage {cell:${addr(s.top, s.left)}:${addr(s.bottom, s.right)}} contient des cellules en trop : il faut {cell:${addr(r.top, r.left)}:${addr(r.bottom, r.right)}}.`;
  return null;
}

/** First relative reference that, made absolute, fixes every target after the fill. */
function relativeShouldBeAbsolute(
  student: Workbook,
  ref: Workbook,
  sheet: string,
  targets: string[],
  tolerance?: number,
): string | null {
  const first = formulaOf(student, sheet, targets[0]!);
  if (!first) return null;
  const isRelCell = (t: Token | undefined) =>
    t?.t === 'ref' && t.ref.kind === 'cell' && !(t.ref.rowAbs && t.ref.colAbs);
  // A real range is `cell ':' cell` at positions i, i+1, i+2.
  const isRangeAt = (i: number) => {
    const op = first.tokens[i + 1];
    const end = first.tokens[i + 2];
    return (
      first.tokens[i]?.t === 'ref' &&
      op?.t === 'op' &&
      op.v === ':' &&
      end?.t === 'ref' &&
      end.ref.kind === 'cell'
    );
  };
  const rangeEnds = new Set<number>();
  first.tokens.forEach((_, i) => {
    if (isRangeAt(i)) {
      rangeEnds.add(i);
      rangeEnds.add(i + 2);
    }
  });
  // Candidates, most specific first: a whole range (A1:B5) made absolute, then a single cell
  // reference that is not the end of a range (locking one end would give an expanding range).
  const candidates: number[][] = [];
  first.tokens.forEach((t, i) => {
    if (isRangeAt(i) && (isRelCell(t) || isRelCell(first.tokens[i + 2]))) candidates.push([i, i + 2]);
  });
  first.tokens.forEach((t, i) => {
    if (isRelCell(t) && !rangeEnds.has(i)) candidates.push([i]);
  });
  // Or every reference outside the row (vertical recopie) or column (horizontal) of the first cell.
  const start = parseAddress(targets[0]!)!;
  const vertical = targets.some((t) => parseAddress(t)!.row !== start.row);
  const outside = first.tokens.flatMap((t, i) =>
    isRelCell(t) &&
    t.t === 'ref' &&
    t.ref.kind === 'cell' &&
    (vertical ? t.ref.row !== start.row : t.ref.col !== start.col)
      ? [i]
      : [],
  );
  if (outside.length > 1) candidates.push(outside);
  // Or every range at once (lookup tables, criteria ranges).
  const ranges = [...rangeEnds].sort((x, y) => x - y);
  if (ranges.length > 2) candidates.push(ranges);
  for (const set of candidates) {
    const tokens = first.tokens.map((x, j) =>
      set.includes(j) && x.t === 'ref' && x.ref.kind === 'cell'
        ? { ...x, ref: { ...x.ref, rowAbs: true, colAbs: true } }
        : x,
    );
    const fixed = printFormula(tokens, 'en');
    const copy = cloneWorkbook(student);
    copy.batch(() => {
      for (const target of targets) setShifted(copy, sheet, fixed, targets[0]!, target);
    });
    if (compareTargets(copy, ref, sheet, targets, tolerance).length === 0) {
      const parts: string[] = [];
      for (let k = 0; k < set.length; k++) {
        const t = first.tokens[set[k]!]!;
        if (t.t !== 'ref' || t.ref.kind !== 'cell') return null;
        const next = first.tokens[set[k + 1] ?? -1];
        if (
          set[k + 1] === set[k]! + 2 &&
          isRangeAt(set[k]!) &&
          next?.t === 'ref' &&
          next.ref.kind === 'cell'
        ) {
          parts.push(`${addr(t.ref.row, t.ref.col)}:${addr(next.ref.row, next.ref.col)}`);
          k++;
        } else parts.push(addr(t.ref.row, t.ref.col));
      }
      return parts.join(', ');
    }
  }
  return null;
}

function absoluteMessage(cells: string): string {
  const list = cells.split(', ');
  const refs = list.map((c) => `{cell:${c}}`).join(', ');
  return list.length > 1
    ? `La première cellule est juste, mais la recopie décale ${refs}. Bloque-les avec $ (touche {kbd:F4}).`
    : `La première cellule est juste, mais la recopie décale ${refs}. Bloque-la avec $ (touche {kbd:F4}).`;
}

function diagnosticContext(wb: Workbook, sheet: string, target: string): DiagnosticContext {
  return {
    target,
    formula: (a) => wb.getFormula(sheet, a, 'en'),
    value: (a) => wb.getValue(sheet, a),
  };
}

/**
 * `spec`, when given (formula exercises), is the starting sheet: changing its data is refused,
 * so a formula cannot be made right by editing the values it reads.
 */
export function validateFormula(
  task: FormulaTask,
  store: WorkbookStore,
  opts: { spec?: SheetSpec } = {},
): ValidationResult {
  // Targets are on the main sheet of the exercise, whatever sheet the student is looking at;
  // sheets renamed by the student are read under the names the module uses.
  const { wb, sheet } = withOriginalNames(store);
  const lang = store.language;
  const area = parseArea(task.target);
  if (!area) throw new Error(`Cible invalide : ${task.target}`);
  const targets = cellsOf(area);
  const rules = task.rules ?? {};
  const tolerance = rules.tolerance;

  // 1. Empty cells
  const empty = targets.filter((t) => !wb.getData(sheet, t) || wb.getData(sheet, t)!.input.kind === 'empty');
  if (empty.length)
    return failure(
      [{ kind: 'error', message: `La cellule {cell:${empty[0]}} est vide. Écris ta formule dedans.` }],
      empty,
    );

  // 2. Constants instead of formulas
  if (rules.requireFormula !== false) {
    const feedback: Feedback[] = [];
    const wrong: string[] = [];
    for (const t of targets) {
      const d = wb.getData(sheet, t)!;
      if (d.input.kind !== 'constant') continue;
      wrong.push(t);
      const v = d.input.value;
      if (feedback.length) continue;
      if (typeof v === 'string') {
        const other: Locale = lang === 'fr' ? 'en' : 'fr';
        const here = parseFormula(`=${v}`, lang);
        const there = parseFormula(`=${v}`, other);
        // A lone word ("Total") parses as a defined name: that is text, not a forgotten "=".
        if (here.ok && here.ast.type !== 'name') {
          feedback.push({
            kind: 'error',
            code: 'missing-equals',
            message: 'Une formule commence toujours par =. Sans lui, Excel prend ta saisie pour du texte.',
          });
          continue;
        }
        if (there.ok && there.ast.type !== 'name') {
          feedback.push({
            kind: 'error',
            code: 'wrong-language',
            message: `Une formule commence par =, et avec les fonctions en ${lang === 'fr' ? 'français' : 'anglais'} elle s'écrit {f:${printFormula(there.tokens, 'en')}} (séparateur ${CONVENTIONS[lang].argSeparator}).`,
          });
          continue;
        }
      }
      feedback.push({
        kind: 'error',
        code: 'constant-not-formula',
        message: 'Tu as saisi une valeur. Écris une formule qui la calcule.',
      });
    }
    if (feedback.length) return failure(feedback, wrong);
  }

  // 3. Starting data changed
  if (opts.spec) {
    const start = startingSheet(opts.spec, store);
    const changed = Object.keys(opts.spec.cells).filter(
      (a) => !targets.includes(a) && !sameValue(wb.getValue(sheet, a), start.wb.getValue(start.sheet, a)),
    );
    if (changed.length)
      return failure(
        [
          {
            kind: 'error',
            message: `Les données de départ ont changé (en {cell:${changed[0]}}). Remets-les ou clique sur « Recommencer l'exercice ».`,
          },
        ],
        changed,
      );
  }

  // 4. Error values (unless the expected result is that same error)
  const ref = referenceWorkbook(wb, sheet, task, targets);
  // Author diagnostics, checked against the targets that differ from the reference.
  const customDiagnostic = (): string | null => {
    const ctx = diagnosticContext(wb, sheet, task.target);
    for (const d of task.diagnostics ?? []) {
      let message: string | null = null;
      if (d.kind === 'ifFormulaEquivalentTo') {
        const alt = cloneWorkbook(wb);
        alt.batch(() => {
          for (const t of targets) setShifted(alt, sheet, d.formula, targets[0]!, t);
        });
        if (compareTargets(wb, alt, sheet, targets, tolerance).length === 0) message = d.message;
      } else if (d.kind === 'ifValueEquals') {
        if (sameValue(wb.getValue(sheet, targets[0]!), specScalar(d.value, store.language), tolerance))
          message = d.message;
      } else {
        message = d.detect(ctx);
      }
      if (message) return message;
    }
    return null;
  };
  const notYet = (cell: string): Feedback => ({
    kind: 'error',
    message: `Pas encore. Le résultat attendu en {cell:${cell}} est différent.`,
  });
  // A recopie that drifts off a fixed cell often ends on an error: say so first
  // (the author's own diagnostics still come before the generic one).
  let driftCell: string | null | undefined;
  if (
    targets.length > 1 &&
    sameValue(wb.getValue(sheet, targets[0]!), ref.getValue(sheet, targets[0]!), tolerance)
  ) {
    const drift = compareTargets(wb, ref, sheet, targets, tolerance);
    if (drift.length) {
      const custom = customDiagnostic();
      if (custom)
        return failure([{ kind: 'error', code: 'custom', message: custom }, notYet(drift[0]!)], drift);
      driftCell = relativeShouldBeAbsolute(wb, ref, sheet, targets, tolerance);
      if (driftCell)
        return failure(
          [
            {
              kind: 'error',
              code: 'relative-should-be-absolute',
              message: absoluteMessage(driftCell),
            },
          ],
          drift,
        );
    }
  }
  for (const t of targets) {
    const v = wb.getValue(sheet, t);
    const want = ref.getValue(sheet, t);
    if (v instanceof ExcelError && !(want instanceof ExcelError && want.code === v.code))
      return failure(
        [
          {
            kind: 'error',
            code: 'error-value',
            message: `En {cell:${t}}, ta formule donne une erreur. ${explainError(v.code, lang)}`,
          },
        ],
        [t],
      );
  }

  // 5. Values
  const wrong = compareTargets(wb, ref, sheet, targets, tolerance);
  const studentFirst = formulaOf(wb, sheet, targets[0]!);

  if (wrong.length) {
    const feedback: Feedback[] = [];
    const custom = customDiagnostic();
    if (custom) feedback.push({ kind: 'error', code: 'custom', message: custom });
    if (!feedback.length && 'formula' in task.expected && studentFirst) {
      const r = parseFormula(task.expected.formula, 'en');
      if (r.ok && wrong.includes(targets[0]!)) {
        const m = shiftedRangeMessage(studentFirst.ast, r.ast);
        if (m) feedback.push({ kind: 'error', code: 'shifted-range', message: m });
      }
    }
    if (!feedback.length && targets.length > 1 && !wrong.includes(targets[0]!)) {
      const cell =
        driftCell !== undefined ? driftCell : relativeShouldBeAbsolute(wb, ref, sheet, targets, tolerance);
      if (cell)
        feedback.push({
          kind: 'error',
          code: 'relative-should-be-absolute',
          message: absoluteMessage(cell),
        });
    }
    feedback.push(notYet(wrong[0]!));
    return failure(feedback, wrong);
  }

  // 6. Rules on the formulas themselves
  const formulas = targets.map((t) => formulaOf(wb, sheet, t)).filter((f): f is NonNullable<typeof f> => !!f);
  const ctxTables = new Set(wb.tables().map((t) => t.name.toUpperCase()));
  const expectedAst = 'formula' in task.expected ? parseFormula(task.expected.formula, 'en') : undefined;
  if (expectedAst?.ok && hasReferences(expectedAst.ast) && formulas.some((f) => !hasReferences(f.ast)))
    return failure(
      [
        {
          kind: 'error',
          code: 'hardcoded-value',
          message:
            'Le résultat est bon, mais tu as tapé le résultat. Utilise des références pour que le calcul se mette à jour.',
        },
      ],
      targets,
    );
  for (const fn of rules.requireFunctions ?? []) {
    if (!formulas.every((f) => functionsIn(f.ast).has(fn.toUpperCase())))
      return failure([
        {
          kind: 'error',
          code: 'function-missing',
          message: `Le résultat est bon. Utilise la fonction {fn:${fn}} pour cet exercice.`,
        },
      ]);
  }
  for (const name of rules.requireNames ?? []) {
    const upper = name.toUpperCase();
    const uses = (ast: Ast) => {
      let found = false;
      walk(ast, (n) => {
        if (n.type === 'name' && n.name.toUpperCase() === upper) found = true;
      });
      return found;
    };
    if (!formulas.every((f) => uses(f.ast)))
      return failure([
        {
          kind: 'error',
          code: 'rule',
          message: `Le résultat est bon. Utilise le nom ${name} dans la formule pour cet exercice.`,
        },
      ]);
  }
  if (rules.requireStructured) {
    const structured = (ast: Ast) => {
      let found = false;
      walk(ast, (n) => {
        if (n.type === 'sref' || (n.type === 'name' && ctxTables.has(n.name.toUpperCase()))) found = true;
      });
      return found;
    };
    if (!formulas.every((f) => structured(f.ast)))
      return failure([
        {
          kind: 'error',
          code: 'rule',
          message:
            'Le résultat est bon. Utilise une référence structurée, comme {f:=[@Prix]} ou {f:=SUM(Tableau1[Montant])}, pour cet exercice.',
        },
      ]);
  }
  for (const fn of rules.forbidFunctions ?? []) {
    if (formulas.some((f) => functionsIn(f.ast).has(fn.toUpperCase())))
      return failure([
        { kind: 'error', code: 'rule', message: `N'utilise pas la fonction {fn:${fn}} pour cet exercice.` },
      ]);
  }
  if (rules.forbidHardcodedNumbers) {
    const allow = typeof rules.forbidHardcodedNumbers === 'object' ? rules.forbidHardcodedNumbers.allow : [];
    if (formulas.some((f) => numbersIn(f.ast).some((n) => !allow.includes(n))))
      return failure([
        {
          kind: 'error',
          code: 'hardcoded-value',
          message:
            'Le résultat est bon, mais tu as tapé un nombre dans la formule. Utilise une référence vers la cellule qui le contient.',
        },
      ]);
  }
  for (const cell of rules.requireAbsoluteRef ?? []) {
    const p = parseAddress(cell)!;
    const ok = formulas.every((f) =>
      f.tokens.some(
        (t) =>
          t.t === 'ref' &&
          t.ref.kind === 'cell' &&
          t.ref.row === p.row &&
          t.ref.col === p.col &&
          t.ref.rowAbs &&
          t.ref.colAbs,
      ),
    );
    if (!ok)
      return failure([
        {
          kind: 'error',
          code: 'rule',
          message: `Bloque la référence {cell:${cell}} avec $ (touche {kbd:F4}) : écris {cell:$${cell.replace(/(\d)/, '$$$1')}}.`,
        },
      ]);
  }

  // 7. Perturbations
  for (const p of rules.perturb ?? []) {
    const s = cloneWorkbook(wb);
    const r = cloneWorkbook(ref);
    applyCells(s, p.sheet ?? sheet, p.set);
    applyCells(r, p.sheet ?? sheet, p.set);
    const bad = compareTargets(s, r, sheet, targets, tolerance);
    if (bad.length) {
      const label = p.label ?? 'quand les données changent';
      const feedback: Feedback[] = [];
      if (!studentFirst || !hasReferences(studentFirst.ast))
        feedback.push({
          kind: 'error',
          code: 'hardcoded-value',
          message:
            'Le résultat est bon, mais tu as tapé le nombre. Utilise des références pour que le calcul se mette à jour.',
        });
      feedback.push({ kind: 'error', message: `Ta formule ne donne plus le bon résultat ${label}.` });
      return failure(feedback, bad);
    }
  }

  return success(
    rules.perturb?.length
      ? 'Bravo ! Ta formule donne le bon résultat, même quand les données changent.'
      : 'Bravo ! Ta formule donne le bon résultat.',
  );
}

// ---------------------------------------------------------------------------------------------
// Manipulation

export function snapshotOf(store: WorkbookStore): SheetSnapshot {
  const { wb } = store;
  const sheet = store.mainSheet;
  return {
    value: (a) => wb.getValue(sheet, a),
    formula: (a) => wb.getFormula(sheet, a, 'en'),
    display: (a) => wb.getDisplay(sheet, a, store.language),
    format: (a) => wb.getFormat(sheet, a),
    selection: store.rangeText(),
    sheetNames: wb.sheetNames(),
    sheet,
    hiddenRows: store.hiddenRows(sheet).map((r) => r + 1),
    hiddenCols: store.hiddenCols(sheet).map(colToLetters),
    columnWidth: (c) => store.columnWidth(parseAddress(`${c}1`)!.col, sheet),
    conditionalRules: store.conditionalRules(sheet).map((r) => describeRule(r, store.language)),
    conditionalRuleOrigins: store.conditionalRules(sheet).map((r) => r.origin),
    tables: store.tablesOfSheet(sheet).map((t) => ({ name: t.name, range: formatArea(t.area) })),
    pivots: store.pivotsOfSheet(sheet).map((p) => ({ name: p.name, range: formatArea(p.area), ...p.fields })),
  };
}

/** Formula in relative R1C1-like form, to compare a fill of the same formula. */
function shape(tokens: Token[], row: number, col: number): string {
  return tokens
    .filter((t) => t.t !== 'ws')
    .map((t) => {
      if (t.t !== 'ref') return JSON.stringify(t);
      const r = t.ref;
      const sheet = t.sheet ?? '';
      if (r.kind === 'cell')
        return `${sheet}!R${r.rowAbs ? r.row : `[${r.row - row}]`}C${r.colAbs ? r.col : `[${r.col - col}]`}`;
      return JSON.stringify(t);
    })
    .join(' ');
}

function checkOne(
  c: SheetCheck,
  store: WorkbookStore,
  spec?: SheetSpec,
): { ok: boolean; message: string; cells: string[] } {
  const { wb } = store;
  const sheet = store.mainSheet;
  const fail = (message: string, cells: string[] = []) => ({
    ok: false,
    message: c.message ?? message,
    cells,
  });
  const pass = { ok: true, message: '', cells: [] };
  switch (c.kind) {
    case 'selection': {
      const want = parseArea(c.range.replace(/\$/g, ''))!;
      const got = store.area();
      const same =
        want.top === got.top &&
        want.left === got.left &&
        want.bottom === got.bottom &&
        want.right === got.right;
      return same
        ? pass
        : fail(`Sélectionne {cell:${c.range}} (ta sélection actuelle : {cell:${store.rangeText()}}).`);
    }
    case 'values': {
      const ref = cloneWorkbook(wb);
      const bad: string[] = [];
      for (const [a, spec] of Object.entries(c.cells)) {
        const v = specValue(spec);
        let expected: Scalar;
        if (typeof v === 'string' && v.startsWith('=')) {
          setShifted(ref, sheet, v, a, a);
          expected = ref.getValue(sheet, a);
        } else expected = specScalar(spec, store.language);
        if (!sameValue(wb.getValue(sheet, a), expected)) bad.push(a);
      }
      return bad.length ? fail(`La valeur de {cell:${bad[0]}} n'est pas celle attendue.`, bad) : pass;
    }
    case 'formulaShape': {
      const area = parseArea(c.range)!;
      const like = parseFormula(c.like, 'en');
      if (!like.ok) throw new Error(`Formule canonique invalide : ${c.like}`);
      const want = shape(like.tokens, area.top, area.left);
      const bad = cellsOf(area).filter((a) => {
        const f = formulaOf(wb, sheet, a);
        const p = parseAddress(a)!;
        return !f || shape(f.tokens, p.row, p.col) !== want;
      });
      return bad.length
        ? fail(
            `Les cellules {cell:${c.range}} doivent contenir la recopie de {f:${c.like}} : vérifie {cell:${bad[0]}}.`,
            bad,
          )
        : pass;
    }
    case 'format': {
      const want = FORMAT_PRESETS[c.format];
      const bad = cellsOf(parseArea(c.range)!).filter((a) => wb.getFormat(sheet, a) !== want);
      return bad.length ? fail(`Le format de {cell:${bad[0]}} n'est pas celui demandé.`, bad) : pass;
    }
    case 'sorted': {
      const area = parseArea(c.range)!;
      const top = c.header ? area.top + 1 : area.top;
      const collator = new Intl.Collator(store.language, { sensitivity: 'accent' });
      for (let r = top + 1; r <= area.bottom; r++) {
        for (const key of c.by) {
          const col = parseAddress(`${key.col}1`)!.col;
          const cmp = compareSortValues(
            wb.getValue(sheet, addr(r - 1, col)),
            wb.getValue(sheet, addr(r, col)),
            key.order === 'desc',
            collator,
          );
          if (cmp > 0) return fail(`La plage {cell:${c.range}} n'est pas triée comme demandé.`);
          if (cmp < 0) break;
        }
      }
      // A sort keeps rows together: the rows must be the starting rows, in any order.
      if (spec) {
        const start = startingSheet(spec, store);
        const rowsOf = (w: Workbook, sh: string) => {
          const out: string[] = [];
          for (let r = top; r <= area.bottom; r++) {
            const row: unknown[] = [];
            for (let col = area.left; col <= area.right; col++) {
              const v = w.getValue(sh, addr(r, col));
              row.push(v instanceof ExcelError ? `#${v.code}` : isEmpty(v) ? null : v);
            }
            out.push(JSON.stringify(row));
          }
          return out.sort();
        };
        const a = rowsOf(wb, sheet);
        const b = rowsOf(start.wb, start.sheet);
        if (a.some((x, i) => x !== b[i]))
          return fail(
            `Les lignes de {cell:${c.range}} ont été modifiées : un tri garde chaque ligne entière. Recommence et trie toute la plage.`,
          );
      }
      return pass;
    }
    case 'filtered': {
      const area = parseArea(c.range)!;
      const visible: number[] = [];
      for (let r = area.top + 1; r <= area.bottom; r++) if (!store.isRowHidden(r)) visible.push(r + 1);
      const same = visible.length === c.visibleRows.length && visible.every((v, i) => v === c.visibleRows[i]);
      return same ? pass : fail('Les lignes affichées ne sont pas celles attendues : vérifie ton filtre.');
    }
    case 'hidden': {
      const rows = store.hiddenRows(sheet).map((r) => r + 1);
      const cols = store.hiddenCols(sheet).map(colToLetters);
      const wantRows = [...(c.rows ?? [])].sort((x, y) => x - y);
      const wantCols = (c.cols ?? [])
        .map((l) => parseAddress(`${l}1`)!.col)
        .sort((x, y) => x - y)
        .map(colToLetters);
      const same = (x: unknown[], y: unknown[]) => x.length === y.length && x.every((v, i) => v === y[i]);
      if (!same(cols, wantCols))
        return fail(
          wantCols.length
            ? `Les colonnes masquées doivent être : ${wantCols.join(', ')}.`
            : 'Aucune colonne ne doit être masquée.',
        );
      if (!same(rows, wantRows))
        return fail(
          wantRows.length
            ? `Les lignes masquées doivent être : ${wantRows.join(', ')}.`
            : 'Aucune ligne ne doit être masquée.',
        );
      return pass;
    }
    case 'sheets': {
      const names = wb.sheetNames();
      const same = names.length === c.names.length && names.every((n, i) => n === c.names[i]);
      return same ? pass : fail(`Les onglets doivent être, dans l'ordre : ${c.names.join(', ')}.`);
    }
    case 'validation': {
      const area = parseArea(c.range.replace(/\$/g, ''));
      if (!area) throw new Error(`Plage invalide dans validation : ${c.range}`);
      const built = buildValidation(c.like, { row: area.top, col: area.left }, 'en', wb.today);
      if (!built.ok) throw new Error(`Validation invalide : ${built.message}`);
      const expected = built.rule;
      const entries = store.validationEntries(sheet);
      const ruleAt = (p: { row: number; col: number }) => store.validationAt(p, sheet);
      const inRange = (p: { row: number; col: number }) =>
        p.row >= area.top && p.row <= area.bottom && p.col >= area.left && p.col <= area.right;
      // Cells outside the range must stay free
      for (const e of entries)
        for (const a of cellsOf(e.area)) {
          const p = parseAddress(a)!;
          if (!inRange(p) && ruleAt(p))
            return fail(`Ta validation déborde : {cell:${a}} est en dehors de {cell:${c.range}}.`, [a]);
        }
      const missing = cellsOf(area).filter((a) => !ruleAt(parseAddress(a)!));
      if (missing.length) return fail(`Ajoute une validation des données à {cell:${missing[0]}}.`, missing);
      // A Décimal rule with the same serial numbers behaves the same, but the exercise asks for dates
      if (c.like.kind === 'date') {
        const notDate = cellsOf(area).filter((a) => ruleAt(parseAddress(a)!)!.kind !== 'date');
        if (notDate.length) return fail('Choisis Date dans « Autoriser ».', notDate);
      }
      const scenarios: { wb: Workbook; label?: string }[] = [{ wb }];
      for (const p of c.perturb ?? []) {
        const copy = cloneWorkbook(wb);
        applyCells(copy, p.sheet ?? sheet, p.set);
        scenarios.push({ wb: copy, ...(p.label !== undefined ? { label: p.label } : {}) });
      }
      const lang = store.language;
      for (const sc of scenarios) {
        for (const a of cellsOf(area)) {
          const pos = parseAddress(a)!;
          const mine = ruleAt(pos)!;
          for (const v of validationProbes(sc.wb, sheet, expected, mine, pos, lang)) {
            const want = acceptsEntry(sc.wb, sheet, expected, pos, v, lang);
            if (acceptsEntry(sc.wb, sheet, mine, pos, v, lang) === want) continue;
            const shown = probeText(v, c.like.kind);
            const when = sc.label ? ` ${sc.label}` : sc.wb === wb ? '' : ' quand les données changent';
            return fail(
              want
                ? `{cell:${a}} refuse ${shown}${when}, qui devrait être accepté.`
                : `{cell:${a}} accepte ${shown}${when}, qui devrait être refusé.`,
              [a],
            );
          }
        }
      }
      if (c.like.kind === 'list' && c.like.dropdown !== false) {
        const without = cellsOf(area).filter((a) => !ruleAt(parseAddress(a)!)!.dropdown);
        if (without.length) return fail('Coche « Liste déroulante dans la cellule ».', without);
      }
      if (c.requireInputMessage && !cellsOf(area).every((a) => ruleAt(parseAddress(a)!)?.input?.text.trim()))
        return fail('Ajoute un message de saisie, affiché quand la cellule est sélectionnée.');
      if (c.requireErrorMessage && !cellsOf(area).every((a) => ruleAt(parseAddress(a)!)?.error?.text.trim()))
        return fail('Rédige un message d’erreur dans l’onglet « Alerte d’erreur ».');
      return pass;
    }
    case 'conditionalFormat': {
      const area = parseArea(c.range.replace(/\$/g, ''));
      if (!area) throw new Error(`Plage invalide dans conditionalFormat : ${c.range}`);
      const likes = Array.isArray(c.like) ? c.like : [c.like];
      const withStyle = likes.every((l) => l.style !== undefined);
      const expected = likes.map((l) => {
        const b = buildRule(
          { ...l, style: l.style ?? 'rougeClair' },
          area,
          { row: area.top, col: area.left },
          'en',
          wb.today,
        );
        if (!b.ok) throw new Error(`Règle invalide dans conditionalFormat : ${b.message}`);
        return b.rule;
      });
      const mine = store.conditionalRules(sheet);
      if (!mine.length)
        return fail('Ajoute une règle de mise en forme conditionnelle sur {cell:' + c.range + '}.');
      const scenarios: { wb: Workbook; label?: string }[] = [{ wb }];
      for (const p of c.perturb ?? []) {
        const copy = cloneWorkbook(wb);
        applyCells(copy, p.sheet ?? sheet, p.set);
        scenarios.push({ wb: copy, ...(p.label !== undefined ? { label: p.label } : {}) });
      }
      // Cells the student's rules cover outside the range must not be highlighted
      const outside = new Set<string>();
      for (const r of mine)
        for (const a of cellsOf(r.area)) {
          const p = parseAddress(a)!;
          if (p.row < area.top || p.row > area.bottom || p.col < area.left || p.col > area.right)
            outside.add(a);
        }
      for (const sc of scenarios) {
        const over = [...outside].filter((a) => {
          const st = cellStyle(sc.wb, sheet, mine, parseAddress(a)!);
          return !!(st.fill || st.color);
        });
        if (over.length)
          return fail(
            `Ta règle déborde : {cell:${over[0]}} est mise en évidence alors qu'elle est en dehors de {cell:${c.range}}.`,
            over,
          );
        const wrong: string[] = [];
        let styleOnly = true;
        for (const a of cellsOf(area)) {
          const pos = parseAddress(a)!;
          const got = cellStyle(sc.wb, sheet, mine, pos);
          const want = cellStyle(sc.wb, sheet, expected, pos);
          const gotOn = !!(got.fill || got.color);
          const wantOn = !!(want.fill || want.color);
          if (gotOn !== wantOn) {
            wrong.push(a);
            styleOnly = false;
          } else if (withStyle && (got.fill !== want.fill || got.color !== want.color)) wrong.push(a);
        }
        if (!wrong.length) continue;
        if (styleOnly)
          return fail(
            likes.length === 1
              ? `Les bonnes cellules sont mises en évidence, mais pas avec la mise en forme demandée : « ${CF_STYLES[likes[0]!.style!].label} ».`
              : `Les bonnes cellules sont mises en évidence, mais la mise en forme de {cell:${wrong[0]}} n'est pas la bonne : vérifie l'ordre des règles.`,
            wrong,
          );
        const when = sc.label ? ` ${sc.label}` : sc.wb === wb ? '' : ' quand les données changent';
        return fail(`La mise en forme de {cell:${wrong[0]}} n'est pas la bonne${when}.`, wrong);
      }
      return pass;
    }
    case 'table': {
      const want = parseArea(c.range.replace(/\$/g, ''));
      if (!want) throw new Error(`Plage invalide dans table : ${c.range}`);
      const tables = store.tablesOfSheet(sheet);
      if (!tables.length) return fail(`Mets {cell:${c.range}} sous forme de tableau.`);
      const t = tables.find((x) => intersects(x.area, want));
      if (!t) return fail(`Mets {cell:${c.range}} sous forme de tableau.`);
      if (formatArea(t.area) !== formatArea(want))
        return fail(`Le tableau doit couvrir exactement {cell:${c.range}}, en-têtes compris.`, [
          formatArea(t.area),
        ]);
      if (c.name !== undefined && t.name.toUpperCase() !== c.name.toUpperCase())
        return fail(`Nomme le tableau ${c.name} (il s’appelle ${t.name}).`);
      return pass;
    }
    case 'pivot': {
      const pivots = store.pivotsOfSheet(sheet);
      if (!pivots.length) return fail('Crée un tableau croisé dynamique.');
      const up = (x?: string) => x?.trim().toUpperCase();
      const at = c.at ? parseAddress(c.at) : null;
      const p = at ? pivots.find((x) => x.area.top === at.row && x.area.left === at.col) : pivots[0];
      if (!p) return fail(`Le tableau croisé dynamique doit commencer en {cell:${c.at!}}.`);
      const f = p.fields;
      const where = `Le tableau croisé dynamique`;
      const list = (x: string | string[] | undefined) =>
        x === undefined ? [] : typeof x === 'string' ? [x] : x;
      const sameList = (a: string[], b: string[]) =>
        a.length === b.length && a.every((x, i) => up(x) === up(b[i]));
      const names = (xs: string[]) => xs.join(' puis ');
      const rows = list(c.rows);
      if (!sameList(f.rows, rows))
        return fail(
          rows.length > 1
            ? `${where} doit avoir en lignes les champs ${names(rows)}, dans cet ordre.`
            : `${where} doit avoir le champ ${rows[0]!} en lignes, et lui seul.`,
        );
      const cols = list(c.cols);
      if (!sameList(f.cols, cols))
        return fail(
          cols.length
            ? `${where} doit avoir le champ ${names(cols)} en colonnes.`
            : `${where} ne doit pas avoir de champ en colonnes.`,
        );
      const AGG = { sum: 'Somme', count: 'Nombre', average: 'Moyenne', max: 'Max', min: 'Min' } as const;
      const wanted = c.values ?? [{ ...(c.value !== undefined ? { field: c.value } : {}), agg: c.agg! }];
      if (f.values.length !== wanted.length)
        return fail(
          wanted.length > 1
            ? `${where} doit avoir ${wanted.length} champs en valeurs.`
            : `${where} doit avoir un seul champ en valeurs.`,
        );
      for (const [i, w] of wanted.entries()) {
        const got = f.values[i]!;
        const nth = wanted.length > 1 ? ` (valeur n° ${i + 1})` : '';
        if (w.field !== undefined && up(got.field) !== up(w.field))
          return fail(`${where} doit résumer le champ ${w.field}${nth}.`);
        if (got.agg !== w.agg)
          return fail(
            w.field !== undefined &&
              wanted.length === 1 &&
              c.values === undefined &&
              (w.agg === 'sum' || w.agg === 'count')
              ? `${where} doit calculer ${w.agg === 'sum' ? 'la somme' : 'le nombre'} de ${w.field}.`
              : `${where} doit résumer ${w.field ?? 'ses valeurs'}${nth} par ${AGG[w.agg]}.`,
          );
        if ((got.show ?? null) !== (w.show ?? null))
          return fail(
            w.show
              ? `${where} doit afficher ${w.field ?? 'les valeurs'}${nth} en % du total général.`
              : `${where} doit afficher ${w.field ?? 'les valeurs'}${nth} sans calcul (« Aucun calcul »).`,
          );
      }
      const itemSet = (xs: (string | number)[] | undefined) =>
        (xs ?? []).map((x) => (typeof x === 'string' ? x.trim().toUpperCase() : x));
      const sameSet = (a: (string | number)[] | undefined, b: (string | number)[] | undefined) => {
        const x = itemSet(a);
        const y = itemSet(b);
        return x.length === y.length && x.every((v) => y.includes(v));
      };
      if (c.filter) {
        if (!f.filter || up(f.filter.field) !== up(c.filter.field))
          return fail(`${where} doit avoir le champ ${c.filter.field} en filtre.`);
        if (
          c.filter.items === undefined
            ? f.filter.items !== undefined
            : !sameSet(f.filter.items, c.filter.items)
        )
          return fail(
            c.filter.items === undefined
              ? `Le filtre ${c.filter.field} doit garder tous les éléments (Tous).`
              : `Le filtre ${c.filter.field} doit garder exactement : ${c.filter.items.join(', ')}.`,
          );
      } else if (c.filter === null && f.filter) return fail(`${where} ne doit pas avoir de champ en filtre.`);
      else if (f.filter?.items) return fail(`Le filtre ${f.filter.field} ne doit masquer aucun élément.`);
      for (const field of [...f.rows, ...f.cols]) {
        const want = Object.entries(c.hidden ?? {}).find(([k]) => up(k) === up(field))?.[1];
        const got = f.hidden?.find((h) => up(h.field) === up(field))?.items;
        if (!sameSet(got, want))
          return fail(
            want?.length
              ? `Dans ${field}, seuls ces éléments doivent être décochés : ${want.join(', ')}.`
              : `Dans ${field}, aucun élément ne doit être décoché.`,
          );
      }
      for (const [field, want] of Object.entries(c.sort ?? {})) {
        const got = f.sort?.find((x) => up(x.field) === up(field));
        const order = got?.order ?? 'asc';
        if (order !== want.order || got?.by !== want.by)
          return fail(
            want.by !== undefined
              ? `Trie ${field} par ${want.order === 'asc' ? 'ordre croissant' : 'ordre décroissant'} de ${valueCaptions(f.values, 'fr')[want.by] ?? '?'}.`
              : `Trie ${field} par ordre ${want.order === 'asc' ? 'croissant (A à Z)' : 'décroissant (Z à A)'}.`,
          );
      }
      if (c.source !== undefined) {
        const table = wb.getTable(c.source);
        const src = parseArea(c.source.replace(/\$/g, ''));
        const a = p.source.area;
        const ok = table
          ? up(p.source.table) === up(table.name)
          : !!src &&
            p.source.table === undefined &&
            p.source.sheet === sheet &&
            src.top === a.top &&
            src.left === a.left &&
            src.bottom === a.bottom &&
            src.right === a.right;
        if (!ok)
          return fail(
            table
              ? `${where} doit avoir pour source le tableau ${table.name}.`
              : `${where} doit avoir pour source la plage ${c.source}, en-têtes compris.`,
          );
      }
      if (p.source.table !== undefined && !wb.getTable(p.source.table))
        return fail(`Le tableau ${p.source.table}, source du tableau croisé dynamique, n’existe plus.`);
      if (store.pivotStale(p))
        return fail(
          'Le tableau croisé dynamique ne montre pas les données actuelles de sa source : actualise-le.',
        );
      return pass;
    }
    case 'definedName': {
      const def = wb.getName(c.name);
      const want = parseArea(c.range.replace(/\$/g, ''));
      if (!want) throw new Error(`Plage invalide dans definedName : ${c.range}`);
      // The sheet as the module names it, renamed since perhaps
      const onSheet = ((c.sheet && store.currentSheetName(c.sheet)) ?? c.sheet ?? sheet).toLowerCase();
      const same =
        def !== undefined &&
        def.sheet.toLowerCase() === onSheet &&
        def.area.top === want.top &&
        def.area.left === want.left &&
        def.area.bottom === want.bottom &&
        def.area.right === want.right;
      if (!def) return fail(`Le nom ${c.name} n'existe pas encore.`);
      if (same) return pass;
      return fail(
        c.sheet
          ? `Le nom ${c.name} doit faire référence à ${c.range} de la feuille ${c.sheet}.`
          : `Le nom ${c.name} doit faire référence à {cell:${c.range}}.`,
      );
    }
    case 'usedAction': {
      const labels: Record<string, string> = {
        fillHandle: 'la poignée de recopie',
        f4: 'la touche {kbd:F4}',
        copyPaste: 'copier-coller',
        autosum: 'la somme automatique',
        sort: 'le tri',
        filter: 'le filtre',
        format: 'le menu des formats',
        insertDelete: "l'insertion ou la suppression de lignes ou de colonnes",
        hide: 'la commande Masquer',
        columnWidth: 'le redimensionnement des colonnes',
        sheet: 'les onglets des feuilles',
        name: 'la zone Nom ou le gestionnaire de noms',
        table: '« Mettre sous forme de tableau » ou le nom du tableau',
        pivot: 'un tableau croisé dynamique',
      };
      return store.usedActions().includes(c.action)
        ? pass
        : fail(`Utilise ${labels[c.action]} pour cet exercice.`);
    }
    case 'custom': {
      const r = c.check(snapshotOf(store), { actions: store.usedActions() });
      return r.ok ? pass : fail(r.message ?? "Ce n'est pas encore ça.");
    }
  }
}

function runChecks(
  checks: SheetCheck[],
  store: WorkbookStore,
  successMessage: string,
  spec?: SheetSpec,
): ValidationResult {
  for (const c of checks) {
    const r = checkOne(c, store, spec);
    if (!r.ok) return failure([{ kind: 'error', message: r.message }], r.cells);
  }
  return success(successMessage);
}

export function validateManipulation(ex: ManipulationExercise, store: WorkbookStore): ValidationResult {
  return runChecks(ex.checks, store, 'Bravo, c’est fait !', ex.sheet);
}

// ---------------------------------------------------------------------------------------------
// Challenge and quiz

export function validateChallengeTask(
  ex: ChallengeExercise,
  index: number,
  store: WorkbookStore,
  answer?: string,
): ValidationResult {
  const task = ex.tasks[index];
  if (!task) throw new Error(`Tâche ${index} inexistante`);
  if (task.kind === 'formula') return validateFormula(task, store);
  if (task.kind === 'manipulation') return runChecks(task.checks, store, 'Bravo, tâche réussie !', ex.sheet);
  const text = (answer ?? '').trim();
  if (!text) return failure([{ kind: 'error', message: 'Écris ta réponse avant de vérifier.' }]);
  if (typeof task.answer === 'number') {
    // The answer box is part of the French interface, whatever the function language:
    // read it as French ("4 795,50", "38,25" — so "1,234" is 1.234), or as English when it has
    // a decimal point and no comma ("38.25", which French input would read as a date). A currency symbol around the number is ignored.
    const bare = text
      .replace(/^[€£$]\s*/, '')
      .replace(/\s*[€£$]$/, '')
      .trim();
    const read = (locale: Locale) => {
      const p = parseNumericText(bare, locale, store.wb.today);
      return p && typeof p.value === 'number' ? p : undefined;
    };
    const n = /^[^,]*\.\d+$/.test(bare) ? (read('en') ?? read('fr')) : (read('fr') ?? read('en'));
    const value = n && typeof n.value === 'number' ? n.value : undefined;
    if (value !== undefined && sameValue(value, task.answer, task.tolerance))
      return success('Bravo, c’est la bonne réponse !');
    return failure([{ kind: 'error', message: "Pas encore. Vérifie ta réponse à l'aide de la feuille." }]);
  }
  const collator = new Intl.Collator('fr', { sensitivity: 'accent' });
  return collator.compare(text, task.answer.trim()) === 0
    ? success('Bravo, c’est la bonne réponse !')
    : failure([{ kind: 'error', message: "Pas encore. Vérifie ta réponse à l'aide de la feuille." }]);
}

export function validateQuiz(ex: QuizExercise, selected: string[]): ValidationResult {
  if (!selected.length) return failure([{ kind: 'info', message: 'Choisis une réponse avant de vérifier.' }]);
  const want = new Set(ex.correct);
  const got = new Set(selected);
  const same = want.size === got.size && [...want].every((c) => got.has(c));
  if (same) return success('Bravo, c’est la bonne réponse !');
  const feedback: Feedback[] = [];
  for (const id of selected) {
    const choice = ex.choices.find((c) => c.id === id);
    if (choice && !want.has(id) && choice.feedback)
      feedback.push({ kind: 'error', message: choice.feedback });
  }
  if (ex.multiple && [...want].some((c) => !got.has(c)))
    feedback.push({ kind: 'error', message: 'Il manque au moins une bonne réponse.' });
  feedback.push({ kind: 'error', message: 'Pas encore. Relis la question et réessaie.' });
  return failure(feedback);
}

/** A validation probe in feedback: text in quotes, VRAI/FAUX, a date for date rules, a number. */
function probeText(v: Scalar, kind: string): string {
  if (typeof v === 'string') return `« ${v} »`;
  if (typeof v === 'boolean') return `{bool:${String(v)}}`;
  if (typeof v === 'number' && kind === 'date' && Number.isInteger(v) && v > 60) {
    const d = ymdFromSerial(v);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `{date:${d.year}-${pad(d.month)}-${pad(d.day)}}`;
  }
  return `{num:${String(v)}}`;
}
