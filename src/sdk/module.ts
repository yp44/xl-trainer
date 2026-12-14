/** Module definition (docs/MODULE_SDK.md §3). A module is a linear list of steps. */
import type { ComponentType } from 'react';
import type { Exercise } from './exercises/types';
import type { SheetSpec } from './sheet';
import type { ChartSpec } from './charts';

export type StepDefinition =
  | {
      kind: 'explanation';
      id: string;
      title: string;
      Component: ComponentType;
      demo?: SheetSpec;
      /** Read-only chart previews shown beside the text (instead of, or under, the demo sheet). */
      charts?: ChartSpec[];
    }
  | { kind: 'exercise'; id: string; exercise: Exercise };

export interface ModuleDefinition {
  /** Must equal the manifest id. */
  id: string;
  steps: StepDefinition[];
  /** Data preloaded in the module's sandbox. */
  sandbox?: SheetSpec;
}

export const defineModule = <T extends ModuleDefinition>(d: T): T => d;
