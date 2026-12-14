/** Declarative exercises (docs/MODULE_SDK.md §6). Formulas are canonical (English syntax). */
import type { DvInput } from '../../workbook/validation';
import type { CfKind, CfStyleId } from '../../workbook/conditional';
import type { Scalar } from '../../engine/values';
import type { FeatureFlags } from '../../workbook/features';
import type { ActionName } from '../../workbook/store';
import type { CellSpec, NumberFormatSpec, SheetSpec } from '../sheet';
import type { ChartSpec } from '../charts';
import type { PivotAgg, PivotFields, PivotFieldsInput, PivotItem } from '../../workbook/pivot';

/** Text with light tags: {f:=SUM(A1:A3)} {fn:SUMIF} {err:VALUE} {bool:true} {kbd:F4} {cell:F2} {num:2.5}. */
export type RichText = string;

export type SolutionAction =
  | { set: Record<string, CellSpec> }
  /**
   * Typed in the cells, in order, as the student would (Entrée after each): { A8: 'Agenda', B8: '2' }.
   * Unlike `set`, the entry goes through the simulator (a table grows, a calculated column fills).
   * Write only text and whole numbers: decimals and formulas depend on the language.
   */
  | { type: Record<string, string> }
  | { select: string }
  /** Filters `range` (header row included) to the rows whose `column` shows one of `show`. */
  | { filter: { range: string; column: string; show: string[] } }
  /** Selects `range` then runs the command, e.g. { structure: 'insertRows', range: '4:4' }. */
  | {
      structure:
        | 'insertRows'
        | 'deleteRows'
        | 'insertCols'
        | 'deleteCols'
        | 'hideRows'
        | 'unhideRows'
        | 'hideCols'
        | 'unhideCols';
      range: string;
    }
  | { columnWidth: string; px: number }
  | { renameSheet: string; to: string }
  | { moveSheet: string; index: number }
  /** Defines a name: { defineName: 'TauxTVA', refersTo: 'Feuil1!$B$1' } (features: { names: true }). */
  | { defineName: string; refersTo: string }
  /**
   * Conditional formatting rule on `range` (active cell: its top-left cell), values canonical:
   * { conditional: { range: 'A2:C9', kind: 'formula', values: ['=$C2="En retard"'], style: 'rougeClair' } }
   * (features: { conditional: true }).
   */
  | { conditional: ConditionalSpec }
  /** Moves a conditional rule of the main sheet up (-1) or down (+1) in priority. */
  | { moveRule: number; delta: -1 | 1 }
  /** Data validation on `range` (active cell: its top-left cell), canonical values (features: { validation: true }). */
  | { validation: ValidationSpec }
  /** Mettre sous forme de tableau, headers in the first row (features: { tables: true }). */
  | { table: { range: string; name?: string } }
  /** Renames a table of the main sheet. */
  | { renameTable: string; to: string }
  /** Creates a PivotTable on the main sheet (features: { pivot: true }). */
  | { pivot: PivotSpec }
  /** Changes the fields of the PivotTable that contains the cell `at`. */
  | { changePivot: { at: string; fields: PivotFieldsInput } }
  /** Actualiser, on the PivotTable that contains the cell. */
  | { refreshPivot: string };

/** A PivotTable: canonical source and destination ('A1:C9', 'F1'), field headers. */
export type PivotSpec = PivotFieldsInput & {
  /** A range or the name of a table of the main sheet. */
  source: string;
  dest: string;
  name?: string;
};

/**
 * A data validation rule: { range: 'B2:B9', kind: 'decimal', operator: 'between', values: ['0', '20'] }
 * or { range: 'C2:C9', kind: 'list', source: 'Oui,Non' } (canonical: « , » between items) or source: '=$E$2:$E$5'.
 */
export type ValidationSpec = DvInput & { range: string };

export type ConditionalLike = Omit<ConditionalSpec, 'range' | 'style'> & { style?: CfStyleId };

export interface ConditionalSpec {
  range: string;
  kind: CfKind;
  /** Canonical values written for the top-left cell of the range: '10', '=$B$1', '=$C2="x"'. */
  values: string[];
  style: CfStyleId;
}

export interface ExerciseBase {
  /** Unique in the module and stable: it is the progress key. */
  id: string;
  title: string;
  instructions?: RichText;
  hints: RichText[];
  solution: { explanation: RichText; apply?: SolutionAction[] };
  points?: number;
}

export type ExpectedValues = { formula: string } | { values: Record<string, CellSpec> };

export interface Perturbation {
  set: Record<string, CellSpec>;
  /** Sheet where the cells are changed (default: the main sheet). */
  sheet?: string;
  label?: string;
}

export interface FormulaRules {
  requireFunctions?: string[];
  /** Defined names every target formula must use: ['TauxTVA']. */
  requireNames?: string[];
  /** Every target formula uses a structured reference (Tableau1[Montant], [@Prix]) or a table name. */
  requireStructured?: boolean;
  forbidFunctions?: string[];
  forbidHardcodedNumbers?: boolean | { allow: number[] };
  requireFormula?: boolean;
  requireAbsoluteRef?: string[];
  perturb?: Perturbation[];
  tolerance?: number;
}

export interface DiagnosticContext {
  /** Canonical formula of a cell, or undefined. */
  formula(address: string): string | undefined;
  value(address: string): Scalar;
  target: string;
}

export type DiagnosticRule =
  | { kind: 'ifFormulaEquivalentTo'; formula: string; message: RichText }
  | { kind: 'ifValueEquals'; value: CellSpec; message: RichText }
  | { kind: 'custom'; id: string; detect: (ctx: DiagnosticContext) => RichText | null };

export interface FormulaTask {
  target: string;
  expected: ExpectedValues;
  rules?: FormulaRules;
  diagnostics?: DiagnosticRule[];
}

export interface FormulaExercise extends ExerciseBase, FormulaTask {
  type: 'formula';
  sheet: SheetSpec;
  features?: FeatureFlags;
}

export interface SheetSnapshot {
  value(address: string): Scalar;
  formula(address: string): string | undefined;
  display(address: string): string;
  format(address: string): string;
  selection: string;
  /** Sheet names in tab order. */
  sheetNames: string[];
  /** Name of the main sheet of the exercise (the values above are read there). */
  sheet: string;
  /** Rows hidden by hand on the main sheet, 1-based. */
  hiddenRows: number[];
  /** Columns hidden on the main sheet, as letters. */
  hiddenCols: string[];
  /** Column width in pixels (110 by default). */
  columnWidth(col: string): number;
  /** Conditional formatting rules of the main sheet, as the rules manager lists them. */
  conditionalRules: string[];
  /** For each rule: its position in the spec's `conditional`, or undefined for a rule the student made. */
  conditionalRuleOrigins: (number | undefined)[];
  /** Tables of the main sheet: name and range (A1:D9, headers included). */
  tables: { name: string; range: string }[];
  /** PivotTables of the main sheet: name, cells and fields. */
  pivots: ({ name: string; range: string } & PivotFields)[];
}

export interface History {
  actions: ActionName[];
}

export interface CheckResult {
  ok: boolean;
  message?: RichText;
}

type WithMessage<T> = T & { message?: RichText };

export type SheetCheck = WithMessage<
  | { kind: 'selection'; range: string }
  | { kind: 'values'; cells: Record<string, CellSpec> }
  | { kind: 'formulaShape'; range: string; like: string }
  | { kind: 'format'; range: string; format: NumberFormatSpec }
  | { kind: 'sorted'; range: string; by: { col: string; order: 'asc' | 'desc' }[]; header?: boolean }
  | { kind: 'filtered'; range: string; visibleRows: number[] }
  /** Exactly these rows (1-based) and columns are hidden by hand on the sheet shown. */
  | { kind: 'hidden'; rows?: number[]; cols?: string[] }
  /** The sheets, in tab order. */
  | { kind: 'sheets'; names: string[] }
  /**
   * The cells of `range` on the main sheet look as `like` would make them, now and after each
   * perturbation: any rule (or set of rules) with the same effect passes. Without `like.style`,
   * only "highlighted or not" is compared.
   */
  | {
      kind: 'conditionalFormat';
      range: string;
      /** One rule, or several in priority order (first = highest). */
      like: ConditionalLike | ConditionalLike[];
      perturb?: Perturbation[];
    }
  /**
   * The cells of `range` accept and refuse the same entries as `like` would, now and after each
   * perturbation (entries tried around the bounds and the list items). Cells outside `range`
   * must have no validation from the student. Optionally require an input or error message.
   */
  | {
      kind: 'validation';
      range: string;
      like: DvInput;
      perturb?: Perturbation[];
      requireInputMessage?: boolean;
      requireErrorMessage?: boolean;
    }
  /** A table of the main sheet covers exactly `range` (headers included), with this name if given. */
  | { kind: 'table'; range: string; name?: string }
  /**
   * A PivotTable of the main sheet has these fields (headers and items without case) and shows
   * what its source gives now (refreshed). `rows`/`cols`: one field or the fields in order.
   * Values: `values` (all of them, in order; `field` may be left out for a count), or the short
   * form `value` + `agg`. `filter`: the report filter (null: none); when left out, no report filter
   * may hide items. `hidden`: unchecked items per row or column field (exact; when left out, none).
   * `sort`: order of a field (`by`: index of a value field). `at`: the cell it must start at;
   * `source`: its exact source range (headers included) or table name.
   */
  | {
      kind: 'pivot';
      rows: string | string[];
      cols?: string | string[];
      value?: string;
      agg?: PivotAgg;
      values?: { field?: string; agg: PivotAgg; show?: 'percentOfTotal' }[];
      filter?: { field: string; items?: PivotItem[] } | null;
      hidden?: Record<string, PivotItem[]>;
      sort?: Record<string, { order: 'asc' | 'desc'; by?: number }>;
      at?: string;
      source?: string;
    }
  /** A defined name refers to this range of the main sheet (or of `sheet`). */
  | { kind: 'definedName'; name: string; range: string; sheet?: string }
  | {
      kind: 'usedAction';
      action:
        | 'fillHandle'
        | 'f4'
        | 'copyPaste'
        | 'autosum'
        | 'sort'
        | 'filter'
        | 'format'
        | 'insertDelete'
        | 'hide'
        | 'columnWidth'
        | 'sheet'
        | 'name'
        | 'table'
        | 'pivot';
    }
  | { kind: 'custom'; id: string; check: (s: SheetSnapshot, h: History) => CheckResult }
>;

export interface ManipulationExercise extends ExerciseBase {
  type: 'manipulation';
  sheet: SheetSpec;
  features?: FeatureFlags;
  checks: SheetCheck[];
}

export type ChallengeTask =
  | ({ kind: 'formula'; instructions: RichText; hints: RichText[] } & FormulaTask)
  | { kind: 'manipulation'; instructions: RichText; hints: RichText[]; checks: SheetCheck[] }
  | { kind: 'answer'; question: RichText; answer: number | string; tolerance?: number; hints?: RichText[] };

export interface ChallengeExercise extends ExerciseBase {
  type: 'challenge';
  context: RichText;
  sheet: SheetSpec;
  features?: FeatureFlags;
  tasks: ChallengeTask[];
}

export interface QuizExercise extends ExerciseBase {
  type: 'quiz';
  question: RichText;
  sheet?: SheetSpec;
  /** A read-only chart preview shown under the question. */
  chart?: ChartSpec;
  choices: { id: string; label: RichText; feedback?: RichText }[];
  correct: string[];
  multiple?: boolean;
  shuffle?: boolean;
}

export type Exercise = FormulaExercise | ManipulationExercise | ChallengeExercise | QuizExercise;

export type DiagnosticCode =
  | 'missing-equals'
  | 'wrong-language'
  | 'relative-should-be-absolute'
  | 'shifted-range'
  | 'hardcoded-value'
  | 'function-missing'
  | 'constant-not-formula'
  | 'error-value'
  | 'rule'
  | 'custom';

export interface Feedback {
  kind: 'success' | 'error' | 'info';
  message: RichText;
  code?: DiagnosticCode;
}

export interface ValidationResult {
  ok: boolean;
  feedback: Feedback[];
  /** Cells to outline in the sheet. */
  wrongCells: string[];
}
