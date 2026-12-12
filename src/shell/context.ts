/** What every screen of the shell needs. */
import { createContext, useContext } from 'react';
import type { Locale } from '../engine/locale/locale';
import type { ProgressStore } from '../persistence/progress';
import type { AppStorage } from '../persistence/storage';
import type { ModuleRegistry } from './registry/registry';

export interface Shell {
  registry: ModuleRegistry;
  storage: AppStorage;
  progress: ProgressStore;
  language: Locale;
  /** Fixed date (ISO) for sheets that do not set one; undefined means the real date. */
  today: string | undefined;
}

export const ShellContext = createContext<Shell | null>(null);

export function useShell(): Shell {
  const s = useContext(ShellContext);
  if (!s) throw new Error('ShellContext manquant');
  return s;
}
