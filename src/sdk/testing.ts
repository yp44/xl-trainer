/**
 * Test helpers for module authors (docs/MODULE_SDK.md §8). `testExercise` checks that the
 * official solution passes, that accepted answers pass and that classic mistakes fail with the
 * expected diagnostic. It throws an Error listing every problem, so it works with any runner.
 */
import { parseArea, type Area } from '../engine/address';
import type { Locale } from '../engine/locale/locale';
import type { ErrorCode, Scalar } from '../engine/values';
import { boolName, dateText, errName, fnName, formatFormula, numText } from './hooks';
import { parseRichText } from './richText';
import type { DiagnosticCode, Exercise, ValidationResult } from './exercises/types';
import {
  validateChallengeTask,
  validateFormula,
  validateManipulation,
  validateQuiz,
} from './exercises/validate';
import { applyCells, createSheetStore, specScalar, type SheetSpec } from './sheet';
import { applySolution } from './exercises/solution';
import type { WorkbookStore } from '../workbook/store';

/** The sheet store an action receives (selection, typing, autosum…). */
export type SheetStore = WorkbookStore;

/** An action on the sheet, as the student would do it (manipulation exercises and tasks). */
export type SheetAction = (store: WorkbookStore) => void;
/**
 * A formula exercise answer: text typed in the target (all of it, as with Ctrl+Enter). The
 * object form chooses the function language (default English); it also takes an action.
 */
export type TypedAnswer = string | { input: string | SheetAction; language?: Locale };
/** A quiz answer: the ids of the selected choices. Other types: a function that acts on the sheet. */
export type Answer = TypedAnswer | string[] | SheetAction;

/** An A1 range as the store's Area, for actions such as store.fill(area('A2:A13')). */
export function area(range: string): Area {
  const a = parseArea(range.replace(/\$/g, ''));
  if (!a) throw new Error(`Plage invalide : ${range}`);
  return a;
}

export interface Rejection {
  input: Answer;
  diagnostic?: DiagnosticCode;
  /** Part of the expected message. */
  message?: string | RegExp;
}

export interface ExerciseTestCases {
  accepts?: Answer[];
  rejects?: Rejection[];
  /** Challenge only: the task to check (default 0). */
  task?: number;
}

const describeAnswer = (a: Answer): string =>
  typeof a === 'function' || (typeof a === 'object' && !Array.isArray(a) && typeof a.input === 'function')
    ? '(action)'
    : Array.isArray(a)
      ? `[${a.join(', ')}]`
      : JSON.stringify(a);

function storeFor(ex: Exercise, language: Locale): WorkbookStore | null {
  if (ex.type === 'quiz') return ex.sheet ? createSheetStore(ex.sheet, { language }) : null;
  return createSheetStore(ex.sheet, { language, ...(ex.features ? { features: ex.features } : {}) });
}

function targetOf(ex: Exercise, task: number): string | undefined {
  if (ex.type === 'formula') return ex.target;
  if (ex.type === 'challenge') {
    const t = ex.tasks[task];
    if (t?.kind === 'formula') return t.target;
  }
  return undefined;
}

function run(ex: Exercise, answer: Answer | 'solution', task: number): ValidationResult | string {
  if (ex.type === 'quiz') {
    if (answer === 'solution') return validateQuiz(ex, ex.correct);
    if (!Array.isArray(answer)) return 'une réponse de QCM est une liste d’ids';
    return validateQuiz(ex, answer);
  }
  const language =
    typeof answer === 'object' && !Array.isArray(answer) && answer.language ? answer.language : 'en';
  const store = storeFor(ex, language)!;
  let text: string | undefined;
  // Challenge tasks build on each other: earlier work comes from the official solution. The
  // cells of the task under test and of later formula tasks are left empty. For a manipulation
  // task, solution cells outside every formula target are left out too: they are what the
  // manipulation itself should produce.
  if (ex.type === 'challenge' && answer !== 'solution') {
    const t = ex.tasks[task];
    const areaOf = (x: (typeof ex.tasks)[number] | undefined) =>
      x?.kind === 'formula' ? parseArea(x.target) : undefined;
    const overlaps = (p: NonNullable<ReturnType<typeof parseArea>>, area: typeof p) =>
      !(p.top > area.bottom || p.bottom < area.top || p.left > area.right || p.right < area.left);
    const earlier = ex.tasks
      .slice(0, task)
      .map(areaOf)
      .filter((a) => !!a);
    const notYet = ex.tasks
      .slice(task)
      .map(areaOf)
      .filter((a) => !!a);
    for (const a of ex.solution.apply ?? []) {
      if (!('set' in a)) continue;
      const keep = Object.entries(a.set).filter(([addr]) => {
        const p = parseArea(addr);
        if (!p) return true;
        if (notYet.some((area) => overlaps(p, area))) return false;
        if (t?.kind === 'manipulation') return earlier.some((area) => overlaps(p, area));
        return true;
      });
      // Before a manipulation task, earlier cells come without the solution's number formats:
      // formatting may be what the task asks for.
      const cells =
        t?.kind === 'manipulation'
          ? keep.map(([addr, spec]) => {
              if (typeof spec !== 'object') return [addr, spec] as const;
              // Dates and times become their serial number before the format is dropped.
              const { format: _format, ...rest } = spec;
              void _format;
              return [addr, { ...rest, v: specScalar(spec, store.language) }] as const;
            })
          : keep;
      applyCells(store.wb, store.sheet, Object.fromEntries(cells));
    }
  }
  if (answer === 'solution') {
    // The official solution stands for the actions the checks ask for (F4, autosum…).
    const checks =
      ex.type === 'manipulation'
        ? ex.checks
        : ex.type === 'challenge'
          ? ex.tasks.flatMap((t) => (t.kind === 'manipulation' ? t.checks : []))
          : [];
    for (const c of checks) if (c.kind === 'usedAction') store.recordAction(c.action);
    applySolution(store, ex.solution.apply);
    const t = ex.type === 'challenge' ? ex.tasks[task] : undefined;
    if (t?.kind === 'answer') text = String(t.answer);
  } else if (typeof answer === 'function') {
    answer(store);
  } else if (Array.isArray(answer)) {
    return 'une liste d’ids ne sert qu’aux QCM';
  } else {
    const input = typeof answer === 'string' ? answer : answer.input;
    if (typeof input === 'function') {
      input(store);
      if (ex.type === 'formula') return validateFormula(ex, store, { spec: ex.sheet });
      if (ex.type === 'manipulation') return validateManipulation(ex, store);
      return validateChallengeTask(ex, task, store, text);
    }
    const target = targetOf(ex, task);
    if (ex.type === 'challenge' && ex.tasks[task]?.kind === 'answer') {
      text = input;
    } else {
      if (!target) return 'pas de cellule cible pour une saisie';
      const area = parseArea(target)!;
      store.selectArea(area);
      const r = store.commit(input, { all: true });
      if (!r.ok) return `saisie refusée par le simulateur : ${r.message}`;
    }
  }
  if (ex.type === 'formula') return validateFormula(ex, store, { spec: ex.sheet });
  if (ex.type === 'manipulation') return validateManipulation(ex, store);
  return validateChallengeTask(ex, task, store, text);
}

/** Rich text as the student reads it with French functions: {err:REF} → #REF!, {fn:SUM} → SOMME… */
export function plainText(text: string, lang: Locale = 'fr'): string {
  return parseRichText(text)
    .map((p) => {
      switch (p.kind) {
        case 'f':
          return formatFormula(p.value, lang);
        case 'fn':
          return fnName(p.value, lang);
        case 'err':
          return errName(p.value.toUpperCase() as ErrorCode, lang);
        case 'bool':
          return boolName(p.value.toLowerCase() === 'true', lang);
        case 'num':
          return numText(Number(p.value), lang);
        case 'date':
          return dateText(p.value, lang);
        default:
          return p.value;
      }
    })
    .join('');
}

export function testExercise(ex: Exercise, cases: ExerciseTestCases = {}): void {
  const problems: string[] = [];
  const task = cases.task ?? 0;
  const official = run(ex, 'solution', task);
  const hasOfficial = ex.type === 'quiz' || (ex.solution.apply?.length ?? 0) > 0;
  if (hasOfficial && (typeof official === 'string' || !official.ok))
    problems.push(
      `la solution officielle échoue : ${typeof official === 'string' ? official : official.feedback.map((f) => f.message).join(' / ')}`,
    );
  for (const a of cases.accepts ?? []) {
    const r = run(ex, a, task);
    if (typeof r === 'string') problems.push(`${describeAnswer(a)} : ${r}`);
    else if (!r.ok)
      problems.push(`${describeAnswer(a)} devrait réussir : ${r.feedback.map((f) => f.message).join(' / ')}`);
  }
  for (const rej of cases.rejects ?? []) {
    const r = run(ex, rej.input, task);
    const label = describeAnswer(rej.input);
    if (typeof r === 'string') {
      if (rej.diagnostic || rej.message) problems.push(`${label} : ${r}`);
      continue;
    }
    if (r.ok) {
      problems.push(`${label} devrait échouer`);
      continue;
    }
    if (rej.diagnostic && !r.feedback.some((f) => f.code === rej.diagnostic))
      problems.push(
        `${label} : diagnostic ${rej.diagnostic} attendu, reçu ${r.feedback.map((f) => f.code ?? '(aucun)').join(', ')}`,
      );
    if (rej.message) {
      // Compared with the text the student reads (French functions), and with the raw text.
      const all = r.feedback.map((f) => `${plainText(f.message)} ${f.message}`).join(' / ');
      const ok = typeof rej.message === 'string' ? all.includes(rej.message) : rej.message.test(all);
      if (!ok) problems.push(`${label} : message attendu ${String(rej.message)}, reçu « ${all} »`);
    }
  }
  if (problems.length) throw new Error(`Exercice ${ex.id} :\n- ${problems.join('\n- ')}`);
}

/** Evaluates a canonical formula on a sheet (for module tests). */
export function evaluateFormula(spec: SheetSpec, formula: string): Scalar {
  const store = createSheetStore({ ...spec, rows: spec.rows + 1 }, { language: 'en' });
  const addr = `A${spec.rows + 1}`;
  applyCells(store.wb, store.sheet, { [addr]: formula });
  return store.wb.getValue(store.sheet, addr);
}
