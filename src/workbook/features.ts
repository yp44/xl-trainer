/**
 * Simulator features enabled for an exercise (docs/MODULE_SDK.md §6.7). A disabled feature is
 * greyed out with the tooltip DISABLED_MESSAGE.
 */
export interface FeatureFlags {
  edit?: boolean;
  formulas?: boolean;
  fillHandle?: boolean;
  copyPaste?: boolean;
  sort?: boolean;
  filter?: boolean;
  formats?: boolean;
  /** Insert, delete and hide rows and columns, column widths. */
  insertDelete?: boolean;
  sheets?: boolean;
  /** Defined names: Name Box and Name Manager. */
  names?: boolean;
  /** Conditional formatting: highlight rules and the rules manager. */
  conditional?: boolean;
  /** Data validation: dialog, in-cell dropdowns, input messages. */
  validation?: boolean;
  /** Tables: create, rename, calculated columns, automatic expansion. */
  tables?: boolean;
  /** PivotTables: create, change the fields, refresh. */
  pivot?: boolean;
  autosum?: boolean;
  /** Function name autocomplete while typing a formula. */
  autocomplete?: boolean;
}

export type ResolvedFeatures = Required<FeatureFlags>;

export const DEFAULT_FEATURES: ResolvedFeatures = {
  edit: true,
  formulas: true,
  fillHandle: true,
  copyPaste: true,
  sort: false,
  filter: false,
  formats: false,
  insertDelete: false,
  sheets: false,
  names: false,
  conditional: false,
  validation: false,
  tables: false,
  pivot: false,
  autosum: true,
  autocomplete: true,
};

export const resolveFeatures = (f: FeatureFlags = {}): ResolvedFeatures => ({ ...DEFAULT_FEATURES, ...f });

export const DISABLED_MESSAGE = 'Désactivé pour cet exercice';
