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
  /** Insert/delete rows and columns: not available in the simulator yet. */
  insertDelete?: boolean;
  sheets?: boolean;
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
  autosum: true,
  autocomplete: true,
};

export const resolveFeatures = (f: FeatureFlags = {}): ResolvedFeatures => ({ ...DEFAULT_FEATURES, ...f });

export const DISABLED_MESSAGE = 'Désactivé pour cet exercice';
