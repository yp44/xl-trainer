/** User preferences. */
import { z } from 'zod';
import { KEYS, type AppStorage } from './storage';

export const PrefsSchema = z.object({ functionLanguage: z.enum(['fr', 'en']).default('fr') });
export type Prefs = z.infer<typeof PrefsSchema>;

export const DEFAULT_PREFS: Prefs = { functionLanguage: 'fr' };

export function loadPrefs(storage: AppStorage): Prefs {
  const r = PrefsSchema.safeParse(storage.get(KEYS.prefs) ?? {});
  return r.success ? r.data : { ...DEFAULT_PREFS };
}

export function savePrefs(storage: AppStorage, prefs: Prefs): void {
  storage.set(KEYS.prefs, prefs);
}
